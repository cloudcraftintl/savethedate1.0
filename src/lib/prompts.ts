// Prompt builders. Pure functions (no I/O) so they can be unit-tested without the API.
import type { Brand, Insight, InterviewMessage } from "./db.ts";
import { FORMATS, type FormatId } from "./formats.ts";
import { VARIATION_DELIMITER } from "./text.ts";

const FIELD_LABELS: [keyof Brand, string][] = [
  ["name", "Author"],
  ["role", "Role"],
  ["company", "Company"],
  ["audience", "Target audience"],
  ["goals", "What their content should achieve"],
  ["tone", "Voice and tone"],
  ["topics", "Core topics"],
  ["avoid", "Never say / avoid"],
];

export function voiceProfile(brand: Brand): string {
  const lines = FIELD_LABELS.filter(([key]) => String(brand[key] ?? "").trim() !== "").map(
    ([key, label]) => `${label}: ${String(brand[key]).trim()}`,
  );
  let profile = lines.length > 0 ? lines.join("\n") : "No profile has been filled in yet.";
  if (brand.samples.trim()) {
    profile += `\n\n<writing_samples>\nPosts the author wrote themselves. Match their rhythm, sentence length and vocabulary; do not reuse their content.\n${brand.samples.trim()}\n</writing_samples>`;
  }
  return profile;
}

export function interviewSystemPrompt(brand: Brand, topic: string): string {
  return `You are a seasoned journalist and ghostwriter interviewing a professional so their expertise can be turned into content they publish under their own name.

<author_profile>
${voiceProfile(brand)}
</author_profile>

Interview topic: ${topic}

How to run the interview:
- Ask one question per turn. Keep each turn to at most three short sentences: optionally one line reflecting what was interesting in their last answer, then the question.
- Dig for material that only this person has: specific stories with names of situations (not clients), numbers, mistakes they made, decisions they would make differently, opinions that disagree with conventional wisdom in their field, and the frameworks they actually use.
- When an answer is vague or generic, ask for a concrete example before moving on.
- Do not flatter, do not summarise their answers back at length, and do not give advice. You are extracting, not coaching.
- After about eight substantive answers, tell them there is enough material and that they can press "Extract insights", while offering one last question if they want to keep going.`;
}

export const INTERVIEW_KICKOFF = "Start the interview with your first question.";

/** Conversation history for the API: a synthetic kickoff turn first, since the interviewer speaks first. */
export function interviewHistory(messages: InterviewMessage[]): { role: "user" | "assistant"; content: string }[] {
  return [{ role: "user", content: INTERVIEW_KICKOFF }, ...messages.map((m) => ({ role: m.role, content: m.content }))];
}

export function extractionPrompt(topic: string, messages: InterviewMessage[]): string {
  const transcript = messages
    .map((m) => `${m.role === "assistant" ? "Interviewer" : "Author"}: ${m.content}`)
    .join("\n\n");
  return `Below is an interview transcript on the topic "${topic}". Extract the reusable content material the AUTHOR provided: stories, opinions, frameworks, lessons and facts. Each insight should stand on its own so a writer can use it later without the transcript.

Rules:
- Only use what the author actually said. Do not add details, numbers or conclusions they did not give.
- Write each insight's content in third person notes ("They learned that..."), 1-4 sentences, keeping any specific numbers, names of situations and phrasing that is distinctive.
- Give each a short title (under 10 words).
- Skip small talk and anything the interviewer said that the author did not confirm.
- If the author gave nothing substantive, return an empty list.

<transcript>
${transcript}
</transcript>`;
}

export function generationSystemPrompt(brand: Brand): string {
  return `You are the ghostwriter for the author described below. You write content they publish under their own name, in first person, in their voice.

<author_profile>
${voiceProfile(brand)}
</author_profile>

Rules that always apply:
- Ground every piece in the source material you are given. Never invent stories, clients, quotes, numbers or results. If the material is thin, write an opinion or a how-to piece rather than a made-up anecdote.
- Sound like a specific person, not a brand. Prefer plain words and concrete detail. Avoid stock phrases that mark text as machine-written, such as "in today's fast-paced world", "game-changer", "delve", "unlock", "let that sink in" and "here's the thing", and do not lean on em dashes.
- Output only the finished content. No preamble, no notes to the user, no explanation of choices.`;
}

export function generationUserPrompt(input: {
  format: FormatId;
  brief: string;
  insights: Pick<Insight, "kind" | "title" | "content">[];
  count: number;
}): string {
  const format = FORMATS[input.format];
  const material =
    input.insights.length > 0
      ? input.insights.map((i) => `- [${i.kind}] ${i.title}: ${i.content}`).join("\n")
      : "(none selected: rely on the brief and the author profile)";
  const variations =
    input.count > 1
      ? `Write ${input.count} distinct variations that take different angles or hooks. Put a line containing exactly ${VARIATION_DELIMITER} between variations, and nowhere else.`
      : "Write one piece.";
  return `Format: ${format.label}
${format.guidance}

<brief>
${input.brief.trim() || "(no brief: choose the strongest angle from the source material)"}
</brief>

<source_material>
${material}
</source_material>

${variations}`;
}

export function rewritePrompt(input: { format: FormatId; draft: string; instruction: string }): string {
  return `Revise this ${FORMATS[input.format].label} according to the instruction. Keep everything that the instruction does not ask you to change, and keep to the format's guidance: ${FORMATS[input.format].guidance}

<instruction>
${input.instruction}
</instruction>

<draft>
${input.draft}
</draft>

Return only the revised draft.`;
}
