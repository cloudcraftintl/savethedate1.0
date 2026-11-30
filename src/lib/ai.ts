import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { INSIGHT_KINDS } from "./formats";

export const MODEL = process.env.GHOSTLINE_MODEL ?? "claude-opus-5-5";

const client = new Anthropic();

// Server-side refusal fallback: if the primary model declines, the API re-runs the
// request on a fallback model it picks by refusal category, inside the same call.
const FALLBACK = {
  betas: ["server-side-fallback-2026-07-01"] as Anthropic.Beta.AnthropicBeta[],
  fallbacks: "default" as const,
};

export class GenerationError extends Error {}

type Effort = "low" | "medium" | "high";

/**
 * Stream plain text from Claude. Yields text deltas; throws GenerationError on a refusal
 * or truncation so callers can surface it instead of saving a partial draft.
 */
export async function* streamText(params: {
  system: string;
  messages: Anthropic.Beta.BetaMessageParam[];
  effort: Effort;
}): AsyncGenerator<string> {
  const stream = client.beta.messages.stream({
    ...FALLBACK,
    model: MODEL,
    max_tokens: 64000,
    cache_control: { type: "ephemeral" },
    output_config: { effort: params.effort },
    system: params.system,
    messages: params.messages,
  });

  for await (const event of stream) {
    if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
      yield event.delta.text;
    }
  }

  const final = await stream.finalMessage();
  if (final.stop_reason === "refusal") {
    throw new GenerationError("The model declined this request. Try rephrasing the brief.");
  }
  if (final.stop_reason === "max_tokens") {
    throw new GenerationError("The response was cut off before it finished. Try asking for fewer variations.");
  }
}

const ExtractedInsights = z.object({
  insights: z.array(
    z.object({
      kind: z.enum(INSIGHT_KINDS as [string, ...string[]]),
      title: z.string(),
      content: z.string(),
    }),
  ),
});

export type ExtractedInsight = z.infer<typeof ExtractedInsights>["insights"][number];

export async function extractInsights(prompt: string): Promise<ExtractedInsight[]> {
  const response = await client.beta.messages.parse({
    ...FALLBACK,
    model: MODEL,
    max_tokens: 16000,
    output_config: { effort: "medium", format: betaZodOutputFormat(ExtractedInsights) },
    messages: [{ role: "user", content: prompt }],
  });
  if (response.stop_reason === "refusal") {
    throw new GenerationError("The model declined to extract insights from this interview.");
  }
  if (!response.parsed_output) {
    throw new GenerationError("Could not read the extracted insights. Try again.");
  }
  return response.parsed_output.insights;
}

/** Turn an SDK or generation error into a message that is safe to show in the UI. */
export function describeError(error: unknown): string {
  if (error instanceof GenerationError) return error.message;
  if (error instanceof Anthropic.AuthenticationError) {
    return "Claude API credentials are missing or invalid. Set ANTHROPIC_API_KEY in .env.local.";
  }
  if (error instanceof Anthropic.RateLimitError) return "Rate limited by the Claude API. Wait a moment and retry.";
  if (error instanceof Anthropic.BadRequestError) return `The Claude API rejected the request: ${error.message}`;
  if (error instanceof Anthropic.APIConnectionError) return "Could not reach the Claude API. Check the network and retry.";
  if (error instanceof Anthropic.APIError) return `Claude API error (${error.status}). Try again.`;
  if (error instanceof Anthropic.AnthropicError) {
    // Raised before any request is sent, most often because no credentials are configured.
    return "The Claude API client is not configured. Set ANTHROPIC_API_KEY in .env.local and restart.";
  }
  console.error(error);
  return "Something went wrong while generating. Check the server logs.";
}

/**
 * Wrap a text generator as an NDJSON response: {"type":"delta","text"} lines while streaming,
 * then whatever `onDone` returns as {"type":"done",...}, or {"type":"error","message"}.
 */
export function ndjsonResponse(
  source: AsyncGenerator<string>,
  onDone: (fullText: string) => Record<string, unknown> | Promise<Record<string, unknown>>,
): Response {
  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (obj: Record<string, unknown>) => controller.enqueue(encoder.encode(JSON.stringify(obj) + "\n"));
      let full = "";
      try {
        for await (const text of source) {
          full += text;
          send({ type: "delta", text });
        }
        send({ type: "done", ...(await onDone(full)) });
      } catch (error) {
        send({ type: "error", message: describeError(error) });
      } finally {
        controller.close();
      }
    },
  });
  return new Response(body, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" },
  });
}
