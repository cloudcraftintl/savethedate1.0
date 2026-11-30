import { addInsight, getInterview, getInterviewMessages, markInterviewExtracted } from "@/lib/db";
import { describeError, extractInsights } from "@/lib/ai";
import { extractionPrompt } from "@/lib/prompts";
import type { InsightKind } from "@/lib/formats";

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const interview = getInterview(id);
  if (!interview) return Response.json({ error: "Interview not found" }, { status: 404 });

  const messages = getInterviewMessages(id);
  if (!messages.some((m) => m.role === "user")) {
    return Response.json({ error: "Answer at least one question before extracting insights." }, { status: 400 });
  }

  try {
    const insights = await extractInsights(extractionPrompt(interview.topic, messages));
    for (const insight of insights) {
      addInsight({ kind: insight.kind as InsightKind, title: insight.title, content: insight.content, interviewId: id });
    }
    markInterviewExtracted(id);
    return Response.json({ count: insights.length });
  } catch (error) {
    return Response.json({ error: describeError(error) }, { status: 502 });
  }
}
