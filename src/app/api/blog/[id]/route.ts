import { getApiUser } from "@/lib/api-auth";
import {
  getPostById,
  updatePost,
  deletePost,
  setPublished,
} from "@/lib/db/blog";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getApiUser();

  if (!user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const numericId = Number(id);

  if (!Number.isInteger(numericId)) {
    return Response.json({ error: "Invalid id" }, { status: 400 });
  }

  try {
    const post = await getPostById(numericId);

    if (!post) {
      return Response.json({ error: "Post not found" }, { status: 404 });
    }

    return Response.json(post);
  } catch (err) {
    return Response.json(
      { error: err instanceof Error ? err.message : "Failed to load post" },
      { status: 500 },
    );
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getApiUser();

  if (!user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const numericId = Number(id);

  if (!Number.isInteger(numericId)) {
    return Response.json({ error: "Invalid id" }, { status: 400 });
  }

  const body = (await request.json().catch(() => null)) as {
    published?: boolean;
    title?: string;
    slug?: string;
    excerpt?: string;
    body_html?: string;
    tag?: string | null;
    author_name?: string;
    author_bio?: string | null;
    read_time_minutes?: number | null;
  } | null;

  try {
    if (body?.published !== undefined) {
      const post = await setPublished(numericId, body.published);
      return Response.json(post);
    }

    const post = await updatePost(numericId, body ?? {});
    return Response.json(post);
  } catch (err) {
    return Response.json(
      { error: err instanceof Error ? err.message : "Failed to update post" },
      { status: 500 },
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getApiUser();

  if (!user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const numericId = Number(id);

  if (!Number.isInteger(numericId)) {
    return Response.json({ error: "Invalid id" }, { status: 400 });
  }

  try {
    await deletePost(numericId);
    return Response.json({ ok: true });
  } catch (err) {
    return Response.json(
      { error: err instanceof Error ? err.message : "Failed to delete post" },
      { status: 500 },
    );
  }
}
