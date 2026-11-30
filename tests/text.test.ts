import { test } from "node:test";
import assert from "node:assert/strict";
import { VARIATION_DELIMITER, deriveTitle, monthGrid, monthKey, parseMonth, shareUrl, splitVariations } from "../src/lib/text.ts";

test("splitVariations drops empty parts and trims", () => {
  const raw = `First draft\n${VARIATION_DELIMITER}\n\n  Second draft  \n${VARIATION_DELIMITER}\n`;
  assert.deepEqual(splitVariations(raw), ["First draft", "Second draft"]);
});

test("splitVariations keeps a single draft with no delimiter", () => {
  assert.deepEqual(splitVariations("Only one"), ["Only one"]);
});

test("deriveTitle strips markdown, subject lines and thread numbering", () => {
  assert.equal(deriveTitle("\n# Why we killed our roadmap\n\nBody"), "Why we killed our roadmap");
  assert.equal(deriveTitle("Subject: Three hiring mistakes\nHi"), "Three hiring mistakes");
  assert.equal(deriveTitle("1/ Most founders hire too late."), "Most founders hire too late.");
  assert.equal(deriveTitle("x".repeat(100), 10), "xxxxxxxxx…");
  assert.equal(deriveTitle("   "), "Untitled");
});

test("shareUrl prefills LinkedIn and only the first post of an X thread", () => {
  assert.match(shareUrl("LinkedIn", "Hello world")!, /linkedin\.com\/feed\/\?shareActive=true&text=Hello%20world/);
  const x = shareUrl("X", "1/ First\n\n2/ Second")!;
  assert.ok(x.startsWith("https://x.com/intent/post?text="));
  assert.equal(decodeURIComponent(x.split("text=")[1]), "1/ First");
  assert.equal(shareUrl("Blog", "anything"), null);
});

test("monthGrid starts on Monday and covers the month", () => {
  const days = monthGrid(2026, 10); // November 2026 starts on a Sunday
  assert.equal(days.length, 42);
  assert.equal(days[0].date, "2026-10-26");
  assert.equal(days[6].date, "2026-11-01");
  assert.equal(days.filter((d) => d.inMonth).length, 30);
});

test("parseMonth validates and monthKey wraps years", () => {
  const fallback = new Date(2026, 4, 15);
  assert.deepEqual(parseMonth("2027-02", fallback), { year: 2027, month: 1 });
  assert.deepEqual(parseMonth("2027-13", fallback), { year: 2026, month: 4 });
  assert.deepEqual(parseMonth(undefined, fallback), { year: 2026, month: 4 });
  assert.equal(monthKey(2026, -1), "2025-12");
  assert.equal(monthKey(2026, 12), "2027-01");
});
