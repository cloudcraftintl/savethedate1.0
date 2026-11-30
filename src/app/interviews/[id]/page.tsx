import { notFound } from "next/navigation";
import { getInterview, getInterviewMessages } from "@/lib/db";
import { deleteInterviewAction } from "../../actions";
import { PageHeader } from "../../page-header";
import { InterviewChat } from "./interview-chat";

export default async function InterviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const interview = getInterview(id);
  if (!interview) notFound();
  const messages = getInterviewMessages(id);
  return (
    <>
      <PageHeader
        title={interview.topic}
        description="Answer as you would over coffee. Specific stories and numbers make the best posts."
        action={
          <form action={deleteInterviewAction}>
            <input type="hidden" name="id" value={id} />
            <button className="btn-ghost" type="submit">Delete</button>
          </form>
        }
      />
      <InterviewChat
        interviewId={id}
        initialMessages={messages.map((m) => ({ role: m.role, content: m.content }))}
        alreadyExtracted={Boolean(interview.extracted_at)}
      />
    </>
  );
}
