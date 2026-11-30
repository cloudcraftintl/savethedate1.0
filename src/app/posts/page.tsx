import Link from "next/link";
import { listPosts } from "@/lib/db";
import { FORMATS, POST_STATUSES, type PostStatus } from "@/lib/formats";
import { PageHeader } from "../page-header";

export default async function PostsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams;
  const filter = POST_STATUSES.includes(status as PostStatus) ? (status as PostStatus) : undefined;
  const posts = listPosts(filter);
  return (
    <>
      <PageHeader title="Content" description="Every draft you've generated. Open one to edit, rewrite, schedule or publish it." action={<Link href="/create" className="btn">New content</Link>} />
      <div className="mb-4 flex gap-2 text-sm">
        <Link href="/posts" className={!filter ? "pill" : "px-2 py-0.5 text-muted"}>All</Link>
        {POST_STATUSES.map((s) => (
          <Link key={s} href={`/posts?status=${s}`} className={filter === s ? "pill" : "px-2 py-0.5 text-muted"}>{s}</Link>
        ))}
      </div>
      {posts.length === 0 ? (
        <p className="text-sm text-muted">No content here yet.</p>
      ) : (
        <ul className="card divide-y divide-line p-0">
          {posts.map((post) => (
            <li key={post.id}>
              <Link href={`/posts/${post.id}`} className="flex items-center justify-between gap-4 px-5 py-3 hover:bg-canvas">
                <div className="min-w-0">
                  <div className="truncate font-medium">{post.title}</div>
                  <div className="text-xs text-muted">{FORMATS[post.format].label}</div>
                </div>
                <div className="flex shrink-0 items-center gap-2 text-xs text-muted">
                  {post.scheduled_for && <span>{post.scheduled_for}</span>}
                  <span className="pill">{post.status}</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
