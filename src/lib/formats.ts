// Content formats the generator can produce. Pure data: safe to import from client components.

export type FormatId = "linkedin_post" | "x_thread" | "article" | "newsletter";

export interface ContentFormat {
  id: FormatId;
  label: string;
  channel: "LinkedIn" | "X" | "Blog" | "Email";
  guidance: string;
}

export const FORMATS: Record<FormatId, ContentFormat> = {
  linkedin_post: {
    id: "linkedin_post",
    label: "LinkedIn post",
    channel: "LinkedIn",
    guidance:
      "A LinkedIn post of 120-250 words. Open with a hook line that stands alone and earns the click on 'see more'. Short paragraphs of 1-2 sentences with blank lines between them. One idea per post, grounded in a concrete story, number or example from the author's own experience. End with a line that invites a reply, not a generic 'Thoughts?'. No hashtag spam: at most 3 relevant hashtags on the last line, or none.",
  },
  x_thread: {
    id: "x_thread",
    label: "X thread",
    channel: "X",
    guidance:
      "An X (Twitter) thread of 4-8 posts. Each post under 270 characters. Number them '1/', '2/' and so on, each on its own paragraph. The first post must work on its own as a hook. The last post summarises the takeaway.",
  },
  article: {
    id: "article",
    label: "Article",
    channel: "Blog",
    guidance:
      "A long-form article of 700-1100 words in Markdown. A specific, non-clickbait title as an H1, a short intro that states the argument, 3-5 H2 sections, and a conclusion with a clear takeaway. Use the author's stories and opinions as evidence; never invent statistics.",
  },
  newsletter: {
    id: "newsletter",
    label: "Newsletter",
    channel: "Email",
    guidance:
      "A newsletter issue of 350-600 words in Markdown. Start with 'Subject: ...' on the first line, then the body. Personal, direct second-person tone, as if written to one reader. One main idea, one story, one practical takeaway, and a short sign-off.",
  },
};

export const FORMAT_IDS = Object.keys(FORMATS) as FormatId[];

export function isFormatId(value: unknown): value is FormatId {
  return typeof value === "string" && value in FORMATS;
}

export type PostStatus = "draft" | "scheduled" | "published";
export const POST_STATUSES: PostStatus[] = ["draft", "scheduled", "published"];

export type InsightKind = "story" | "opinion" | "framework" | "lesson" | "fact";
export const INSIGHT_KINDS: InsightKind[] = ["story", "opinion", "framework", "lesson", "fact"];
