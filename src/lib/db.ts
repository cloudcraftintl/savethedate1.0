import "server-only";
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import type { FormatId, InsightKind, PostStatus } from "./formats";

// Single-workspace SQLite store. Every query lives in this file so it can be swapped
// for Postgres without touching pages or routes.

const DB_PATH = process.env.GHOSTLINE_DB_PATH ?? path.join(process.cwd(), "data", "ghostline.db");

const SCHEMA = `
CREATE TABLE IF NOT EXISTS brand (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  name TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL DEFAULT '',
  company TEXT NOT NULL DEFAULT '',
  audience TEXT NOT NULL DEFAULT '',
  goals TEXT NOT NULL DEFAULT '',
  tone TEXT NOT NULL DEFAULT '',
  topics TEXT NOT NULL DEFAULT '',
  avoid TEXT NOT NULL DEFAULT '',
  samples TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS interviews (
  id TEXT PRIMARY KEY,
  topic TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  extracted_at TEXT
);
CREATE TABLE IF NOT EXISTS interview_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  interview_id TEXT NOT NULL REFERENCES interviews(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS insights (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  interview_id TEXT REFERENCES interviews(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS posts (
  id TEXT PRIMARY KEY,
  format TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft',
  scheduled_for TEXT,
  published_at TEXT,
  brief TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_messages_interview ON interview_messages(interview_id, id);
CREATE INDEX IF NOT EXISTS idx_posts_scheduled ON posts(scheduled_for);
INSERT OR IGNORE INTO brand (id) VALUES (1);
`;

const globalForDb = globalThis as unknown as { ghostlineDb?: DatabaseSync };

function db(): DatabaseSync {
  if (!globalForDb.ghostlineDb) {
    fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
    const conn = new DatabaseSync(DB_PATH);
    conn.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");
    conn.exec(SCHEMA);
    globalForDb.ghostlineDb = conn;
  }
  return globalForDb.ghostlineDb;
}

// ---------- Brand ----------

export interface Brand {
  name: string;
  role: string;
  company: string;
  audience: string;
  goals: string;
  tone: string;
  topics: string;
  avoid: string;
  samples: string;
  updated_at: string;
}

export const BRAND_FIELDS = [
  "name",
  "role",
  "company",
  "audience",
  "goals",
  "tone",
  "topics",
  "avoid",
  "samples",
] as const;
export type BrandField = (typeof BRAND_FIELDS)[number];

export function getBrand(): Brand {
  return db().prepare("SELECT * FROM brand WHERE id = 1").get() as unknown as Brand;
}

export function saveBrand(values: Record<BrandField, string>): void {
  db()
    .prepare(
      `UPDATE brand SET name = ?, role = ?, company = ?, audience = ?, goals = ?, tone = ?,
       topics = ?, avoid = ?, samples = ?, updated_at = datetime('now') WHERE id = 1`,
    )
    .run(...BRAND_FIELDS.map((f) => values[f]));
}

export function brandIsSetUp(brand: Brand): boolean {
  return brand.name.trim() !== "" && brand.audience.trim() !== "";
}

// ---------- Interviews ----------

export interface Interview {
  id: string;
  topic: string;
  created_at: string;
  extracted_at: string | null;
  message_count?: number;
}

export interface InterviewMessage {
  id: number;
  role: "user" | "assistant";
  content: string;
}

export function createInterview(topic: string): string {
  const id = randomUUID();
  db().prepare("INSERT INTO interviews (id, topic) VALUES (?, ?)").run(id, topic);
  return id;
}

export function listInterviews(): Interview[] {
  return db()
    .prepare(
      `SELECT i.*, (SELECT COUNT(*) FROM interview_messages m WHERE m.interview_id = i.id) AS message_count
       FROM interviews i ORDER BY i.created_at DESC`,
    )
    .all() as unknown as Interview[];
}

export function getInterview(id: string): Interview | undefined {
  return db().prepare("SELECT * FROM interviews WHERE id = ?").get(id) as unknown as Interview | undefined;
}

export function deleteInterview(id: string): void {
  db().prepare("DELETE FROM interviews WHERE id = ?").run(id);
}

export function getInterviewMessages(interviewId: string): InterviewMessage[] {
  return db()
    .prepare("SELECT id, role, content FROM interview_messages WHERE interview_id = ? ORDER BY id")
    .all(interviewId) as unknown as InterviewMessage[];
}

export function addInterviewMessage(interviewId: string, role: "user" | "assistant", content: string): void {
  db()
    .prepare("INSERT INTO interview_messages (interview_id, role, content) VALUES (?, ?, ?)")
    .run(interviewId, role, content);
}

export function markInterviewExtracted(id: string): void {
  db().prepare("UPDATE interviews SET extracted_at = datetime('now') WHERE id = ?").run(id);
}

// ---------- Insights (knowledge base) ----------

export interface Insight {
  id: string;
  kind: InsightKind;
  title: string;
  content: string;
  interview_id: string | null;
  created_at: string;
}

export function addInsight(input: { kind: InsightKind; title: string; content: string; interviewId?: string | null }): string {
  const id = randomUUID();
  db()
    .prepare("INSERT INTO insights (id, kind, title, content, interview_id) VALUES (?, ?, ?, ?, ?)")
    .run(id, input.kind, input.title, input.content, input.interviewId ?? null);
  return id;
}

export function listInsights(): Insight[] {
  return db().prepare("SELECT * FROM insights ORDER BY created_at DESC, rowid DESC").all() as unknown as Insight[];
}

export function getInsightsByIds(ids: string[]): Insight[] {
  if (ids.length === 0) return [];
  const placeholders = ids.map(() => "?").join(",");
  return db()
    .prepare(`SELECT * FROM insights WHERE id IN (${placeholders})`)
    .all(...ids) as unknown as Insight[];
}

export function deleteInsight(id: string): void {
  db().prepare("DELETE FROM insights WHERE id = ?").run(id);
}

// ---------- Posts ----------

export interface Post {
  id: string;
  format: FormatId;
  title: string;
  body: string;
  status: PostStatus;
  scheduled_for: string | null;
  published_at: string | null;
  brief: string;
  created_at: string;
  updated_at: string;
}

export function createPost(input: { format: FormatId; title: string; body: string; brief: string }): string {
  const id = randomUUID();
  db()
    .prepare("INSERT INTO posts (id, format, title, body, brief) VALUES (?, ?, ?, ?, ?)")
    .run(id, input.format, input.title, input.body, input.brief);
  return id;
}

export function listPosts(status?: PostStatus): Post[] {
  if (status) {
    return db()
      .prepare("SELECT * FROM posts WHERE status = ? ORDER BY updated_at DESC")
      .all(status) as unknown as Post[];
  }
  return db().prepare("SELECT * FROM posts ORDER BY updated_at DESC").all() as unknown as Post[];
}

export function listScheduledBetween(fromDate: string, toDate: string): Post[] {
  return db()
    .prepare(
      `SELECT * FROM posts WHERE scheduled_for IS NOT NULL AND scheduled_for >= ? AND scheduled_for <= ?
       ORDER BY scheduled_for`,
    )
    .all(fromDate, toDate) as unknown as Post[];
}

export function getPost(id: string): Post | undefined {
  return db().prepare("SELECT * FROM posts WHERE id = ?").get(id) as unknown as Post | undefined;
}

export function updatePostBody(id: string, title: string, body: string): void {
  db()
    .prepare("UPDATE posts SET title = ?, body = ?, updated_at = datetime('now') WHERE id = ?")
    .run(title, body, id);
}

/** Set the schedule date (YYYY-MM-DD) or clear it; status follows unless the post is already published. */
export function schedulePost(id: string, date: string | null): void {
  db()
    .prepare(
      `UPDATE posts SET scheduled_for = ?,
         status = CASE WHEN status = 'published' THEN status WHEN ? IS NULL THEN 'draft' ELSE 'scheduled' END,
         updated_at = datetime('now') WHERE id = ?`,
    )
    .run(date, date, id);
}

export function markPublished(id: string, published: boolean): void {
  db()
    .prepare(
      `UPDATE posts SET
         status = CASE WHEN ? THEN 'published' WHEN scheduled_for IS NOT NULL THEN 'scheduled' ELSE 'draft' END,
         published_at = CASE WHEN ? THEN datetime('now') ELSE NULL END,
         updated_at = datetime('now') WHERE id = ?`,
    )
    .run(published ? 1 : 0, published ? 1 : 0, id);
}

export function deletePost(id: string): void {
  db().prepare("DELETE FROM posts WHERE id = ?").run(id);
}

export function stats() {
  const row = db()
    .prepare(
      `SELECT
        (SELECT COUNT(*) FROM insights) AS insights,
        (SELECT COUNT(*) FROM interviews) AS interviews,
        (SELECT COUNT(*) FROM posts WHERE status = 'draft') AS drafts,
        (SELECT COUNT(*) FROM posts WHERE status = 'scheduled') AS scheduled,
        (SELECT COUNT(*) FROM posts WHERE status = 'published') AS published`,
    )
    .get() as Record<string, number>;
  return row as { insights: number; interviews: number; drafts: number; scheduled: number; published: number };
}
