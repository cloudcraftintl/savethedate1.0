import Link from "next/link";
import { brandIsSetUp, getBrand, listScheduledBetween, stats } from "@/lib/db";
import { FORMATS } from "@/lib/formats";
import { PageHeader } from "./page-header";

export default function OverviewPage() {
  const brand = getBrand();
  const s = stats();
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = listScheduledBetween(today, "9999-12-31")
    .filter((p) => p.status === "scheduled")
    .slice(0, 5);

  const steps = [
    { done: brandIsSetUp(brand), label: "Describe your voice and audience", href: "/brand" },
    { done: s.interviews > 0, label: "Do a 10-minute interview", href: "/interviews" },
    { done: s.insights > 0, label: "Extract insights into your library", href: "/insights" },
    { done: s.drafts + s.scheduled + s.published > 0, label: "Generate your first drafts", href: "/create" },
    { done: s.scheduled + s.published > 0, label: "Schedule or publish a post", href: "/posts" },
  ];
  const nextStep = steps.find((step) => !step.done);

  return (
    <>
      <PageHeader
        title={brand.name ? `Welcome back, ${brand.name.split(" ")[0]}` : "Welcome to Ghostline"}
        description="Talk through what you know, and Ghostline turns it into posts, threads, articles and newsletters in your voice."
        action={nextStep ? <Link href={nextStep.href} className="btn">{nextStep.label}</Link> : <Link href="/create" className="btn">Create content</Link>}
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {[
          ["Interviews", s.interviews],
          ["Insights", s.insights],
          ["Drafts", s.drafts],
          ["Scheduled", s.scheduled],
          ["Published", s.published],
        ].map(([label, value]) => (
          <div key={label} className="card">
            <div className="text-2xl font-semibold">{value}</div>
            <div className="text-sm text-muted">{label}</div>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="card">
          <h2 className="mb-3 font-semibold">Getting set up</h2>
          <ol className="space-y-2">
            {steps.map((step, i) => (
              <li key={step.label} className="flex items-center gap-3 text-sm">
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                    step.done ? "bg-ok text-white" : "border border-line text-muted"
                  }`}
                >
                  {step.done ? "✓" : i + 1}
                </span>
                <Link href={step.href} className={step.done ? "text-muted line-through" : "hover:text-accent"}>
                  {step.label}
                </Link>
              </li>
            ))}
          </ol>
        </section>

        <section className="card">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold">Coming up</h2>
            <Link href="/calendar" className="text-sm text-accent">Calendar →</Link>
          </div>
          {upcoming.length === 0 ? (
            <p className="text-sm text-muted">Nothing scheduled. Open a draft and give it a date.</p>
          ) : (
            <ul className="divide-y divide-line">
              {upcoming.map((post) => (
                <li key={post.id} className="py-2">
                  <Link href={`/posts/${post.id}`} className="flex items-center justify-between gap-3 text-sm hover:text-accent">
                    <span className="truncate">{post.title}</span>
                    <span className="shrink-0 text-muted">
                      {FORMATS[post.format].channel} · {post.scheduled_for}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
