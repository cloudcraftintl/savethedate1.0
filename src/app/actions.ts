"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  BRAND_FIELDS,
  type BrandField,
  addInsight,
  createInterview,
  deleteInsight,
  deleteInterview,
  deletePost,
  markPublished,
  saveBrand,
  schedulePost,
  updatePostBody,
} from "@/lib/db";
import { INSIGHT_KINDS, type InsightKind } from "@/lib/formats";
import { deriveTitle } from "@/lib/text";

function str(form: FormData, key: string, max = 20000): string {
  const value = form.get(key);
  return typeof value === "string" ? value.slice(0, max) : "";
}

export async function saveBrandAction(form: FormData) {
  const values = Object.fromEntries(BRAND_FIELDS.map((f) => [f, str(form, f).trim()])) as Record<BrandField, string>;
  saveBrand(values);
  revalidatePath("/", "layout");
  redirect("/brand?saved=1");
}

export async function startInterviewAction(form: FormData) {
  const topic = str(form, "topic", 300).trim();
  if (!topic) return;
  const id = createInterview(topic);
  redirect(`/interviews/${id}`);
}

export async function deleteInterviewAction(form: FormData) {
  deleteInterview(str(form, "id"));
  revalidatePath("/interviews");
  redirect("/interviews");
}

export async function addInsightAction(form: FormData) {
  const kind = str(form, "kind") as InsightKind;
  const title = str(form, "title", 200).trim();
  const content = str(form, "content", 4000).trim();
  if (!INSIGHT_KINDS.includes(kind) || !title || !content) return;
  addInsight({ kind, title, content });
  revalidatePath("/insights");
}

export async function deleteInsightAction(form: FormData) {
  deleteInsight(str(form, "id"));
  revalidatePath("/insights");
}

export async function savePostAction(form: FormData) {
  const id = str(form, "id");
  const body = str(form, "body", 50000).trim();
  if (!body) return;
  updatePostBody(id, deriveTitle(body), body);
  revalidatePath(`/posts/${id}`);
  revalidatePath("/posts");
}

export async function schedulePostAction(form: FormData) {
  const id = str(form, "id");
  const date = str(form, "date").trim();
  schedulePost(id, /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : null);
  revalidatePath(`/posts/${id}`);
  revalidatePath("/posts");
  revalidatePath("/calendar");
}

export async function setPublishedAction(form: FormData) {
  const id = str(form, "id");
  markPublished(id, str(form, "published") === "1");
  revalidatePath(`/posts/${id}`);
  revalidatePath("/posts");
  revalidatePath("/calendar");
}

export async function deletePostAction(form: FormData) {
  deletePost(str(form, "id"));
  revalidatePath("/posts");
  revalidatePath("/calendar");
  redirect("/posts");
}
