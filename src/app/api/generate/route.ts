import { createPost, getBrand, getInsightsByIds } from "@/lib/db";
import { ndjsonResponse, streamText } from "@/lib/ai";
import { generationSystemPrompt, generationUserPrompt } from "@/lib/prompts";
import { isFormatId } from "@/lib/formats";
import { deriveTitle, splitVariations } from "@/lib/text";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    format?: unknown;
    brief?: unknown;
    insightIds?: unknown;
    count?: unknown;
  } | null;
  if (!body || !isFormatId(body.format)) {
    return Response.json({ error: "Choose a valid format" }, { status: 400 });
  }
  const format = body.format;
  const brief = typeof body.brief === "string" ? body.brief.slice(0, 4000) : "";
  const insightIds = Array.isArray(body.insightIds)
    ? body.insightIds.filter((v): v is string => typeof v === "string").slice(0, 20)
    : [];
  const count = Math.min(Math.max(Number(body.count) || 1, 1), 3);
  const insights = getInsightsByIds(insightIds);
  if (!brief.trim() && insights.length === 0) {
    return Response.json({ error: "Write a brief or pick at least one insight" }, { status: 400 });
  }

  const stream = streamText({
    system: generationSystemPrompt(getBrand()),
    messages: [{ role: "user", content: generationUserPrompt({ format, brief, insights, count }) }],
    effort: "high",
  });
  return ndjsonResponse(stream, (full) => {
    const ids = splitVariations(full).map((draft) =>
      createPost({ format, title: deriveTitle(draft), body: draft, brief }),
    );
    return { ids };
  });
}
