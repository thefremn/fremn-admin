import { getApiUser } from "@/lib/api-auth";
import {
  listPosts,
  createPost,
  slugExists,
} from "@/lib/db/blog";
import { rangeFromSearchParams } from "@/lib/date-range";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const user = await getApiUser();

  if (!user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const published = searchParams.get("published");
  const search = searchParams.get("search") || undefined;
  const page = Number(searchParams.get("page") || "1");
  const pageSizeParam = Number(searchParams.get("pageSize"));
  const pageSize = Number.isFinite(pageSizeParam) && pageSizeParam > 0 ? pageSizeParam : undefined;

  const filter: "all" | "published" | "draft" =
    published === "true" ? "published" : published === "false" ? "draft" : "all";

  try {
    const result = await listPosts({ filter, search, page, pageSize, ...rangeFromSearchParams(searchParams) });
    return Response.json(result);
  } catch (err) {
    return Response.json(
      { error: err instanceof Error ? err.message : "Failed to load posts" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const user = await getApiUser();

  if (!user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as {
    title?: string;
    slug?: string;
    excerpt?: string;
    body_html?: string;
    tag?: string | null;
    author_name?: string;
    author_bio?: string | null;
    read_time_minutes?: number | null;
    published?: boolean;
  } | null;

  if (!body?.title || !body?.slug) {
    return Response.json({ error: "Title and slug are required" }, { status: 400 });
  }

  try {
    const clash = await slugExists(body.slug);
    if (clash) {
      return Response.json({ error: `Slug "${body.slug}" is already in use` }, { status: 409 });
    }

    const post = await createPost({
      title: body.title,
      slug: body.slug,
      excerpt: body.excerpt ?? "",
      body_html: body.body_html ?? "",
      tag: body.tag ?? null,
      author_name: body.author_name ?? "",
      author_bio: body.author_bio ?? null,
      read_time_minutes: body.read_time_minutes ?? null,
      published: body.published ?? false,
    });
    return Response.json(post, { status: 201 });
  } catch (err) {
    return Response.json(
      { error: err instanceof Error ? err.message : "Failed to create post" },
      { status: 500 },
    );
  }
}
