"use client";

import { useState } from "react";
import { postStream } from "@/lib/ndjson-client";
import { shareUrl } from "@/lib/text";
import { savePostAction } from "../../actions";

const QUICK_REWRITES = ["Make it shorter", "Stronger hook", "More personal", "Less formal", "Add a clear call to action"];

export function PostEditor({ id, initialBody, channel }: { id: string; initialBody: string; channel: string }) {
  const [body, setBody] = useState(initialBody);
  const [instruction, setInstruction] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const dirty = body !== initialBody;

  async function rewrite(text: string) {
    if (!text.trim() || busy) return;
    const before = body;
    setBusy(true);
    setError(null);
    setBody("");
    try {
      await postStream(`/api/posts/${id}/rewrite`, { instruction: text, draft: before }, (delta) => setBody((prev) => prev + delta));
      setInstruction("");
    } catch (e) {
      setError((e as Error).message);
      setBody(before);
    } finally {
      setBusy(false);
    }
  }

  async function copy() {
    await navigator.clipboard.writeText(body);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  const share = shareUrl(channel, body);

  return (
    <div className="space-y-4">
      <form action={savePostAction} className="card space-y-3">
        <input type="hidden" name="id" value={id} />
        <textarea name="body" className="input min-h-96 leading-relaxed" value={body} onChange={(e) => setBody(e.target.value)} disabled={busy} />
        <div className="flex flex-wrap items-center gap-2">
          <button className="btn" type="submit" disabled={!dirty || busy}>Save</button>
          {dirty && !busy && (
            <button type="button" className="btn-ghost" onClick={() => setBody(initialBody)}>Discard changes</button>
          )}
          <span className="hint ml-auto">{body.length} characters</span>
          <button type="button" className="btn-ghost" onClick={copy} disabled={busy}>{copied ? "Copied" : "Copy"}</button>
          {share && (
            <a className="btn-ghost" href={share} target="_blank" rel="noreferrer">Open in {channel}</a>
          )}
        </div>
      </form>

      <div className="card space-y-3">
        <h2 className="font-semibold">Rewrite with AI</h2>
        <div className="flex flex-wrap gap-2">
          {QUICK_REWRITES.map((q) => (
            <button key={q} type="button" className="btn-ghost" onClick={() => void rewrite(q)} disabled={busy}>{q}</button>
          ))}
        </div>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void rewrite(instruction);
          }}
        >
          <input className="input" value={instruction} onChange={(e) => setInstruction(e.target.value)} placeholder="Or say exactly what to change…" disabled={busy} />
          <button className="btn shrink-0" type="submit" disabled={busy || !instruction.trim()}>{busy ? "Rewriting…" : "Rewrite"}</button>
        </form>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <p className="hint">Rewrites land in the editor above. Nothing is saved until you press Save.</p>
      </div>
    </div>
  );
}
