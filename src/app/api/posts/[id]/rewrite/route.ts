import { getBrand, getPost } from "@/lib/db";
import { ndjsonResponse, streamText } from "@/lib/ai";
import { generationSystemPrompt, rewritePrompt } from "@/lib/prompts";

// Streams a revised draft back to the editor. Nothing is saved until the user presses Save.
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const post = getPost(id);
  if (!post) return Response.json({ error: "Post not found" }, { status: 404 });

  const { instruction, draft } = (await request.json().catch(() => ({}))) as { instruction?: unknown; draft?: unknown };
  if (typeof instruction !== "string" || !instruction.trim()) {
    return Response.json({ error: "Say how to change the draft" }, { status: 400 });
  }
  const current = typeof draft === "string" && draft.trim() ? draft : post.body;

  const stream = streamText({
    system: generationSystemPrompt(getBrand()),
    messages: [{ role: "user", content: rewritePrompt({ format: post.format, draft: current, instruction: instruction.slice(0, 2000) }) }],
    effort: "medium",
  });
  return ndjsonResponse(stream, () => ({}));
}
