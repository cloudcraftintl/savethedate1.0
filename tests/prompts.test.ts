import { test } from "node:test";
import assert from "node:assert/strict";
import type { Brand } from "../src/lib/db.ts";
import {
  INTERVIEW_KICKOFF,
  extractionPrompt,
  generationUserPrompt,
  interviewHistory,
  voiceProfile,
} from "../src/lib/prompts.ts";
import { VARIATION_DELIMITER } from "../src/lib/text.ts";

const emptyBrand: Brand = {
  name: "", role: "", company: "", audience: "", goals: "", tone: "", topics: "", avoid: "", samples: "", updated_at: "",
};

test("voiceProfile includes only filled fields and wraps samples", () => {
  assert.equal(voiceProfile(emptyBrand), "No profile has been filled in yet.");
  const profile = voiceProfile({ ...emptyBrand, name: "Jordan", tone: "dry", samples: "My post" });
  assert.match(profile, /Author: Jordan/);
  assert.match(profile, /Voice and tone: dry/);
  assert.doesNotMatch(profile, /Company:/);
  assert.match(profile, /<writing_samples>[\s\S]*My post[\s\S]*<\/writing_samples>/);
});

test("interviewHistory starts with a user kickoff so the interviewer can speak first", () => {
  const history = interviewHistory([
    { id: 1, role: "assistant", content: "Q1" },
    { id: 2, role: "user", content: "A1" },
  ]);
  assert.deepEqual(history.map((m) => m.role), ["user", "assistant", "user"]);
  assert.equal(history[0].content, INTERVIEW_KICKOFF);
});

test("generationUserPrompt asks for delimited variations only when count > 1", () => {
  const insights = [{ kind: "story" as const, title: "Lost a deal", content: "They lost a $40k deal by replying late." }];
  const multi = generationUserPrompt({ format: "linkedin_post", brief: "Speed wins", insights, count: 3 });
  assert.match(multi, /Write 3 distinct variations/);
  assert.ok(multi.includes(VARIATION_DELIMITER));
  assert.match(multi, /\[story\] Lost a deal: They lost a \$40k deal/);
  const single = generationUserPrompt({ format: "article", brief: "", insights: [], count: 1 });
  assert.ok(!single.includes(VARIATION_DELIMITER));
  assert.match(single, /none selected/);
});

test("extractionPrompt labels speakers", () => {
  const prompt = extractionPrompt("Hiring", [
    { id: 1, role: "assistant", content: "Why?" },
    { id: 2, role: "user", content: "Because." },
  ]);
  assert.match(prompt, /Interviewer: Why\?\n\nAuthor: Because\./);
});
