"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { postStream } from "@/lib/ndjson-client";
import { useDictation } from "./use-dictation";

interface Message {
  role: "user" | "assistant";
  content: string;
}

export function InterviewChat({
  interviewId,
  initialMessages,
  alreadyExtracted,
}: {
  interviewId: string;
  initialMessages: Message[];
  alreadyExtracted: boolean;
}) {
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [answer, setAnswer] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [extractState, setExtractState] = useState<{ busy: boolean; result?: string }>({
    busy: false,
    result: alreadyExtracted ? "Insights already extracted from this interview." : undefined,
  });
  const started = useRef(false);
  const bottom = useRef<HTMLDivElement>(null);
  const dictation = useDictation((text) => setAnswer((prev) => (prev ? `${prev} ${text}` : text)));

  const ask = useCallback(
    async (reply?: string) => {
      setBusy(true);
      setError(null);
      setMessages((prev) => [...prev, ...(reply ? [{ role: "user" as const, content: reply }] : []), { role: "assistant", content: "" }]);
      try {
        await postStream(`/api/interviews/${interviewId}/turn`, { answer: reply }, (text) =>
          setMessages((prev) => {
            const next = [...prev];
            const last = next[next.length - 1];
            next[next.length - 1] = { ...last, content: last.content + text };
            return next;
          }),
        );
      } catch (e) {
        setError((e as Error).message);
        // Drop the empty or partial question; the user's answer is already saved on the server.
        setMessages((prev) => prev.slice(0, -1));
      } finally {
        setBusy(false);
      }
    },
    [interviewId],
  );

  useEffect(() => {
    if (!started.current && initialMessages.length === 0) {
      started.current = true;
      void ask();
    }
  }, [ask, initialMessages.length]);

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const reply = answer.trim();
    if (!reply || busy) return;
    dictation.stop();
    setAnswer("");
    await ask(reply);
  }

  async function extract() {
    setExtractState({ busy: true });
    try {
      const res = await fetch(`/api/interviews/${interviewId}/extract`, { method: "POST" });
      const data = (await res.json()) as { count?: number; error?: string };
      if (!res.ok) throw new Error(data.error ?? "Extraction failed");
      setExtractState({ busy: false, result: `Added ${data.count} insights to your library.` });
    } catch (e) {
      setExtractState({ busy: false, result: (e as Error).message });
    }
  }

  const answers = messages.filter((m) => m.role === "user").length;
  const lastIsQuestion = messages.at(-1)?.role === "assistant" && !busy;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_260px]">
      <div className="card flex flex-col gap-4">
        <div className="space-y-4">
          {messages.map((m, i) => (
            <div key={i} className={m.role === "assistant" ? "max-w-[85%]" : "ml-auto max-w-[85%]"}>
              <div
                className={`whitespace-pre-wrap rounded-xl px-4 py-3 text-sm leading-relaxed ${
                  m.role === "assistant" ? "bg-canvas" : "bg-accent text-white"
                }`}
              >
                {m.content || <span className="animate-pulse text-muted">Thinking of a question…</span>}
              </div>
            </div>
          ))}
          <div ref={bottom} />
        </div>
        {error && (
          <div className="flex items-center justify-between gap-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
            <span>{error}</span>
            {!lastIsQuestion && (
              <button className="btn-ghost" onClick={() => void ask()}>
                Retry
              </button>
            )}
          </div>
        )}
        <form onSubmit={submit} className="space-y-2">
          <textarea
            className="input min-h-28"
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) void submit(e);
            }}
            placeholder={dictation.listening ? "Listening… speak naturally." : "Your answer (Ctrl/⌘ + Enter to send)"}
            disabled={busy}
          />
          <div className="flex items-center justify-between gap-2">
            {dictation.supported ? (
              <button
                type="button"
                className={dictation.listening ? "btn" : "btn-ghost"}
                onClick={dictation.listening ? dictation.stop : dictation.start}
                disabled={busy}
              >
                {dictation.listening ? "● Stop dictation" : "🎙 Dictate"}
              </button>
            ) : (
              <span className="hint">Voice dictation needs Chrome, Edge or Safari.</span>
            )}
            <button className="btn" type="submit" disabled={busy || !answer.trim()}>
              {busy ? "…" : "Send answer"}
            </button>
          </div>
        </form>
      </div>

      <aside className="card h-fit space-y-3">
        <h2 className="font-semibold">Turn this into content</h2>
        <p className="text-sm text-muted">
          {answers} {answers === 1 ? "answer" : "answers"} so far. After 5-8 answers, extract the stories and opinions into your insight library.
        </p>
        <button className="btn w-full" onClick={extract} disabled={extractState.busy || answers === 0}>
          {extractState.busy ? "Extracting…" : "Extract insights"}
        </button>
        {extractState.result && (
          <p className="text-sm">
            {extractState.result}{" "}
            <Link href="/insights" className="text-accent">View insights →</Link>
          </p>
        )}
      </aside>
    </div>
  );
}
