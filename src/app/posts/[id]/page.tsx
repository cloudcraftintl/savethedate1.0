import { notFound } from "next/navigation";
import { getPost } from "@/lib/db";
import { FORMATS } from "@/lib/formats";
import { deletePostAction, schedulePostAction, setPublishedAction } from "../../actions";
import { PageHeader } from "../../page-header";
import { PostEditor } from "./post-editor";

export default async function PostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const post = getPost(id);
  if (!post) notFound();
  const format = FORMATS[post.format];
  return (
    <>
      <PageHeader title={post.title} description={`${format.label} · ${post.status}${post.scheduled_for ? ` · ${post.scheduled_for}` : ""}`} />
      <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
        <PostEditor key={post.updated_at} id={post.id} initialBody={post.body} channel={format.channel} />
        <aside className="space-y-4">
          <form action={schedulePostAction} className="card space-y-2">
            <input type="hidden" name="id" value={post.id} />
            <label className="label" htmlFor="date">Schedule for</label>
            <input id="date" type="date" name="date" className="input" defaultValue={post.scheduled_for ?? ""} />
            <div className="flex gap-2">
              <button className="btn flex-1" type="submit">Save date</button>
              {post.scheduled_for && (
                <button className="btn-ghost" type="submit" name="date" value="">Clear</button>
              )}
            </div>
            <p className="hint">Scheduling places it on your calendar. Ghostline reminds you; you post it with the share button.</p>
          </form>
          <form action={setPublishedAction} className="card space-y-2">
            <input type="hidden" name="id" value={post.id} />
            <input type="hidden" name="published" value={post.status === "published" ? "0" : "1"} />
            <p className="text-sm text-muted">
              {post.status === "published" ? `Published ${post.published_at?.slice(0, 10)}.` : "Posted it? Mark it so your calendar stays honest."}
            </p>
            <button className="btn-ghost w-full" type="submit">
              {post.status === "published" ? "Mark as not published" : "Mark as published"}
            </button>
          </form>
          {post.brief && (
            <div className="card">
              <h3 className="mb-1 text-sm font-medium">Original brief</h3>
              <p className="whitespace-pre-wrap text-sm text-muted">{post.brief}</p>
            </div>
          )}
          <form action={deletePostAction}>
            <input type="hidden" name="id" value={post.id} />
            <button className="text-sm text-muted hover:text-red-600" type="submit">Delete this draft</button>
          </form>
        </aside>
      </div>
    </>
  );
}
