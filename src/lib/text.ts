// Pure text helpers shared by the server and tests. No imports, so `node --test` can load it directly.

export const VARIATION_DELIMITER = "<<<NEXT_VARIATION>>>";

/** Split a multi-variation model response into trimmed, non-empty drafts. */
export function splitVariations(raw: string): string[] {
  return raw
    .split(VARIATION_DELIMITER)
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
}

/** First meaningful line of a draft, stripped of Markdown heading/subject markers, for list titles. */
export function deriveTitle(body: string, max = 80): string {
  const line =
    body
      .split("\n")
      .map((l) => l.trim())
      .find((l) => l.length > 0) ?? "Untitled";
  const cleaned = line.replace(/^#+\s*/, "").replace(/^subject:\s*/i, "").replace(/^1\/\s*/, "");
  return cleaned.length > max ? `${cleaned.slice(0, max - 1).trimEnd()}…` : cleaned;
}

/** Build the share URL that opens the channel's composer with the text prefilled, or null if none exists. */
export function shareUrl(channel: string, body: string): string | null {
  const text = encodeURIComponent(body);
  if (channel === "LinkedIn") return `https://www.linkedin.com/feed/?shareActive=true&text=${text}`;
  if (channel === "X") {
    // The intent URL takes one post; a thread is posted starting from its first post.
    const first = body.split(/\n\s*\n/)[0] ?? body;
    return `https://x.com/intent/post?text=${encodeURIComponent(first)}`;
  }
  return null;
}

export interface CalendarDay {
  date: string; // YYYY-MM-DD
  inMonth: boolean;
}

/** 6x7 grid of days (Monday-first) covering the given month, in UTC-free local date strings. */
export function monthGrid(year: number, month: number): CalendarDay[] {
  const first = new Date(Date.UTC(year, month, 1));
  const offset = (first.getUTCDay() + 6) % 7; // Monday = 0
  const start = Date.UTC(year, month, 1 - offset);
  const days: CalendarDay[] = [];
  for (let i = 0; i < 42; i++) {
    const d = new Date(start + i * 86_400_000);
    days.push({ date: d.toISOString().slice(0, 10), inMonth: d.getUTCMonth() === month });
  }
  return days;
}

/** Parse "YYYY-MM" into a {year, month} pair (month 0-based), falling back to the given date. */
export function parseMonth(value: string | undefined, fallback: Date): { year: number; month: number } {
  const m = value?.match(/^(\d{4})-(\d{2})$/);
  if (m) {
    const month = Number(m[2]) - 1;
    if (month >= 0 && month < 12) return { year: Number(m[1]), month };
  }
  return { year: fallback.getFullYear(), month: fallback.getMonth() };
}

export function monthKey(year: number, month: number): string {
  const d = new Date(Date.UTC(year, month, 1));
  return d.toISOString().slice(0, 7);
}
