"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { FORMATS, FORMAT_IDS, type FormatId } from "@/lib/formats";
import { postStream } from "@/lib/ndjson-client";
import { VARIATION_DELIMITER } from "@/lib/text";

interface InsightOption {
  id: string;
  kind: string;
  title: string;
  content: string;
}

export function CreateForm({ insights, preselected }: { insights: InsightOption[]; preselected: string[] }) {
  const router = useRouter();
  const [format, setFormat] = useState<FormatId>("linkedin_post");
  const [brief, setBrief] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set(preselected));
  const [count, setCount] = useState(2);
  const [output, setOutput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedIds, setSavedIds] = useState<string[]>([]);

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function generate(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setOutput("");
    setSavedIds([]);
    try {
      const done = await postStream("/api/generate", { format, brief, insightIds: [...selected], count }, (text) =>
        setOutput((prev) => prev + text),
      );
      setSavedIds((done.ids as string[]) ?? []);
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const drafts = output.split(VARIATION_DELIMITER).map((d) => d.trim()).filter(Boolean);
  const canGenerate = !busy && (brief.trim() !== "" || selected.size > 0);

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,380px)_1fr]">
      <form onSubmit={generate} className="card h-fit space-y-4">
        <div>
          <span className="label">Format</span>
          <div className="grid grid-cols-2 gap-2">
            {FORMAT_IDS.map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => setFormat(id)}
                className={`rounded-lg border px-3 py-2 text-left text-sm ${
                  format === id ? "border-accent bg-accent-soft text-accent" : "border-line hover:bg-canvas"
                }`}
              >
                <div className="font-medium">{FORMATS[id].label}</div>
                <div className="text-xs opacity-70">{FORMATS[id].channel}</div>
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="label" htmlFor="brief">Brief</label>
          <textarea
            id="brief"
            rows={4}
            className="input"
            value={brief}
            onChange={(e) => setBrief(e.target.value)}
            placeholder="What's the point you want to make? Any angle, call to action or event to tie it to?"
          />
        </div>

        <div>
          <span className="label">Build on these insights ({selected.size})</span>
          {insights.length === 0 ? (
            <p className="hint">
              No insights yet. <Link href="/interviews" className="text-accent">Run an interview</Link> first, or generate from the brief alone.
            </p>
          ) : (
            <div className="max-h-64 space-y-1 overflow-y-auto rounded-lg border border-line p-2">
              {insights.map((insight) => (
                <label key={insight.id} className="flex cursor-pointer gap-2 rounded-md p-2 text-sm hover:bg-canvas">
                  <input type="checkbox" checked={selected.has(insight.id)} onChange={() => toggle(insight.id)} className="mt-0.5" />
                  <span>
                    <span className="font-medium">{insight.title}</span>
                    <span className="ml-1 text-xs text-muted">· {insight.kind}</span>
                  </span>
                </label>
              ))}
            </div>
          )}
        </div>

        <div>
          <label className="label" htmlFor="count">Variations</label>
          <select id="count" className="input" value={count} onChange={(e) => setCount(Number(e.target.value))}>
            {[1, 2, 3].map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </div>

        <button className="btn w-full" type="submit" disabled={!canGenerate}>
          {busy ? "Writing…" : "Generate drafts"}
        </button>
      </form>

      <section className="space-y-4">
        {error && <p className="rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">{error}</p>}
        {drafts.length === 0 && !busy && (
          <div className="card text-sm text-muted">Drafts appear here as they are written.</div>
        )}
        {busy && drafts.length === 0 && <div className="card animate-pulse text-sm text-muted">Writing…</div>}
        {drafts.map((draft, i) => (
          <article key={i} className="card">
            <div className="mb-3 flex items-center justify-between">
              <span className="pill">Variation {i + 1}</span>
              {savedIds[i] && (
                <Link href={`/posts/${savedIds[i]}`} className="text-sm font-medium text-accent">Edit & schedule →</Link>
              )}
            </div>
            <div className="whitespace-pre-wrap text-sm leading-relaxed">{draft}</div>
          </article>
        ))}
      </section>
    </div>
  );
}
