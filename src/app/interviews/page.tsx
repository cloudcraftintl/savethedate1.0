import Link from "next/link";
import { listInterviews } from "@/lib/db";
import { startInterviewAction } from "../actions";
import { PageHeader } from "../page-header";

const SUGGESTIONS = [
  "The biggest mistake I made in my first year",
  "What most people get wrong about my industry",
  "How we landed our first 10 customers",
  "A decision I'd make differently today",
];

export default function InterviewsPage() {
  const interviews = listInterviews();
  return (
    <>
      <PageHeader
        title="Interviews"
        description="Pick a topic and Ghostline interviews you one question at a time. Type, or press the mic and just talk. Your answers become the raw material for everything you publish."
      />
      <form action={startInterviewAction} className="card mb-6">
        <label className="label" htmlFor="topic">What do you want to talk about?</label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input id="topic" name="topic" required maxLength={300} className="input" placeholder="e.g. Why we stopped doing annual planning" list="topic-suggestions" />
          <datalist id="topic-suggestions">
            {SUGGESTIONS.map((s) => <option key={s} value={s} />)}
          </datalist>
          <button className="btn shrink-0" type="submit">Start interview</button>
        </div>
        <p className="hint mt-2">Ideas: {SUGGESTIONS.join(" · ")}</p>
      </form>

      {interviews.length === 0 ? (
        <p className="text-sm text-muted">No interviews yet.</p>
      ) : (
        <ul className="card divide-y divide-line p-0">
          {interviews.map((i) => (
            <li key={i.id}>
              <Link href={`/interviews/${i.id}`} className="flex items-center justify-between gap-4 px-5 py-3 hover:bg-canvas">
                <span className="truncate font-medium">{i.topic}</span>
                <span className="flex shrink-0 items-center gap-2 text-sm text-muted">
                  {i.extracted_at && <span className="pill">Insights extracted</span>}
                  {Math.floor((i.message_count ?? 0) / 2)} answers
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
