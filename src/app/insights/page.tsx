import Link from "next/link";
import { listInsights } from "@/lib/db";
import { INSIGHT_KINDS } from "@/lib/formats";
import { addInsightAction, deleteInsightAction } from "../actions";
import { PageHeader } from "../page-header";

export default async function InsightsPage({ searchParams }: { searchParams: Promise<{ kind?: string }> }) {
  const { kind } = await searchParams;
  const all = listInsights();
  const insights = kind ? all.filter((i) => i.kind === kind) : all;
  return (
    <>
      <PageHeader
        title="Insights"
        description="Your knowledge library: the stories, opinions and frameworks drafts are built from. Most come from interviews; add your own anytime."
        action={<Link href="/create" className="btn">Create from insights</Link>}
      />

      <details className="card mb-6">
        <summary className="cursor-pointer font-medium">Add an insight by hand</summary>
        <form action={addInsightAction} className="mt-4 space-y-3">
          <div className="grid gap-3 sm:grid-cols-[160px_1fr]">
            <select name="kind" className="input" defaultValue="story">
              {INSIGHT_KINDS.map((k) => <option key={k} value={k}>{k}</option>)}
            </select>
            <input name="title" required maxLength={200} className="input" placeholder="Short title" />
          </div>
          <textarea name="content" required rows={3} className="input" placeholder="The story, opinion or lesson, with the specifics." />
          <button className="btn" type="submit">Add insight</button>
        </form>
      </details>

      <div className="mb-4 flex flex-wrap gap-2 text-sm">
        <Link href="/insights" className={!kind ? "pill" : "px-2 py-0.5 text-muted"}>All ({all.length})</Link>
        {INSIGHT_KINDS.map((k) => (
          <Link key={k} href={`/insights?kind=${k}`} className={kind === k ? "pill" : "px-2 py-0.5 text-muted"}>
            {k} ({all.filter((i) => i.kind === k).length})
          </Link>
        ))}
      </div>

      {insights.length === 0 ? (
        <p className="text-sm text-muted">
          Nothing here yet. <Link href="/interviews" className="text-accent">Run an interview</Link> and extract insights from it.
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {insights.map((insight) => (
            <article key={insight.id} className="card flex flex-col gap-2">
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-medium">{insight.title}</h3>
                <span className="pill shrink-0">{insight.kind}</span>
              </div>
              <p className="flex-1 text-sm text-muted">{insight.content}</p>
              <div className="flex items-center justify-between pt-1">
                <Link href={`/create?insight=${insight.id}`} className="text-sm font-medium text-accent">Write from this →</Link>
                <form action={deleteInsightAction}>
                  <input type="hidden" name="id" value={insight.id} />
                  <button className="text-xs text-muted hover:text-red-600" type="submit">Delete</button>
                </form>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
