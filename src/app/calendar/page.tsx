import Link from "next/link";
import { listScheduledBetween } from "@/lib/db";
import { FORMATS } from "@/lib/formats";
import { monthGrid, monthKey, parseMonth } from "@/lib/text";
import { PageHeader } from "../page-header";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default async function CalendarPage({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  const { month: monthParam } = await searchParams;
  const now = new Date();
  const { year, month } = parseMonth(monthParam, now);
  const days = monthGrid(year, month);
  const posts = listScheduledBetween(days[0].date, days[days.length - 1].date);
  const today = now.toISOString().slice(0, 10);
  const label = new Date(Date.UTC(year, month, 1)).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });

  return (
    <>
      <PageHeader
        title="Calendar"
        description="Scheduled and published content by date. Give a draft a date from its page to place it here."
        action={
          <div className="flex items-center gap-2">
            <Link className="btn-ghost" href={`/calendar?month=${monthKey(year, month - 1)}`}>←</Link>
            <span className="w-36 text-center font-medium">{label}</span>
            <Link className="btn-ghost" href={`/calendar?month=${monthKey(year, month + 1)}`}>→</Link>
          </div>
        }
      />
      <div className="card overflow-x-auto p-0">
        <div className="grid min-w-[640px] grid-cols-7">
          {WEEKDAYS.map((d) => (
            <div key={d} className="border-b border-line px-2 py-2 text-xs font-medium text-muted">{d}</div>
          ))}
          {days.map((day) => {
            const dayPosts = posts.filter((p) => p.scheduled_for === day.date);
            return (
              <div key={day.date} className={`min-h-24 border-b border-r border-line p-1.5 ${day.inMonth ? "" : "bg-canvas/60"}`}>
                <div className={`mb-1 text-xs ${day.date === today ? "font-bold text-accent" : day.inMonth ? "text-ink" : "text-muted"}`}>
                  {Number(day.date.slice(8))}
                </div>
                <div className="space-y-1">
                  {dayPosts.map((post) => (
                    <Link
                      key={post.id}
                      href={`/posts/${post.id}`}
                      className={`block truncate rounded px-1.5 py-1 text-xs ${
                        post.status === "published" ? "bg-ok/15 text-ok" : "bg-accent-soft text-accent"
                      }`}
                      title={post.title}
                    >
                      {FORMATS[post.format].channel}: {post.title}
                    </Link>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}
