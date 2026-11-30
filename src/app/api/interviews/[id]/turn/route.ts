import { addInterviewMessage, getBrand, getInterview, getInterviewMessages } from "@/lib/db";
import { ndjsonResponse, streamText } from "@/lib/ai";
import { interviewHistory, interviewSystemPrompt } from "@/lib/prompts";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const interview = getInterview(id);
  if (!interview) return Response.json({ error: "Interview not found" }, { status: 404 });

  const { answer } = (await request.json().catch(() => ({}))) as { answer?: unknown };
  const existing = getInterviewMessages(id);
  if (typeof answer === "string" && answer.trim()) {
    addInterviewMessage(id, "user", answer.trim());
  } else if (existing.length > 0 && existing[existing.length - 1].role === "assistant") {
    // Without an answer this only retries a question that failed to generate.
    return Response.json({ error: "An answer is required" }, { status: 400 });
  }

  const stream = streamText({
    system: interviewSystemPrompt(getBrand(), interview.topic),
    messages: interviewHistory(getInterviewMessages(id)),
    effort: "medium",
  });
  return ndjsonResponse(stream, (question) => {
    addInterviewMessage(id, "assistant", question.trim());
    return {};
  });
}
