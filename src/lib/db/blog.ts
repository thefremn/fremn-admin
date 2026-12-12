import { createAdminClient } from "@/lib/supabase/server";
import { sanitize } from "@/lib/blog/sanitize";
import { blogPostSchema, type BlogPostInput, calculateReadTime } from "@/lib/blog/validate";

const supabaseAdmin = createAdminClient();
const DEFAULT_PAGE_SIZE = 50;

export interface BlogPostRow {
  id: number;
  created_at: string;
  updated_at: string;
  slug: string;
  title: string;
  excerpt: string;
  body_html: string;
  tag: string | null;
  read_time_minutes: number | null;
  author_name: string;
  author_bio: string | null;
  published: boolean;
  published_at: string | null;
}

export interface ListPostsResult {
  rows: BlogPostRow[];
  total: number;
}

export interface CountsByFilter {
  all: number;
  published: number;
  draft: number;
}

/* ------------------------------------------------------------------ */
/*  listPosts                                                         */
/* ------------------------------------------------------------------ */
export async function listPosts({
  filter = "all",
  search,
  page = 1,
  pageSize = DEFAULT_PAGE_SIZE,
  fromIso,
  toIso,
}: {
  filter?: "all" | "published" | "draft";
  search?: string | null;
  page?: number;
  pageSize?: number;
  /** created_at >= fromIso */
  fromIso?: string;
  /** created_at < toIso */
  toIso?: string;
}): Promise<ListPostsResult> {
  const pageNumber = Math.max(1, page);
  const size = Math.max(1, Math.min(pageSize, 100));
  const from = (pageNumber - 1) * size;
  const to = from + size - 1;

  let query = supabaseAdmin
    .from("blog_posts")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false });

  if (filter === "published") {
    query = query.eq("published", true);
  } else if (filter === "draft") {
    query = query.eq("published", false);
  }

  if (fromIso) query = query.gte("created_at", fromIso);
  if (toIso) query = query.lt("created_at", toIso);

  if (search && search.trim()) {
    const term = `%${search.trim()}%`;
    query = query.or(`title.ilike.${term},slug.ilike.${term},tag.ilike.${term}`);
  }

  const { data, error, count } = await query.range(from, to);

  if (error) {
    throw new Error(error.message);
  }

  return {
    rows: data ?? [],
    total: count ?? 0,
  };
}

/* ------------------------------------------------------------------ */
/*  countPostsByFilter                                                */
/* ------------------------------------------------------------------ */
export async function countPostsByFilter(): Promise<CountsByFilter> {
  const { count: allCount, error: allError } = await supabaseAdmin
    .from("blog_posts")
    .select("*", { count: "exact", head: true });

  if (allError) {
    throw new Error(allError.message);
  }

  const { count: publishedCount, error: publishedError } = await supabaseAdmin
    .from("blog_posts")
    .select("*", { count: "exact", head: true })
    .eq("published", true);

  if (publishedError) {
    throw new Error(publishedError.message);
  }

  const { count: draftCount, error: draftError } = await supabaseAdmin
    .from("blog_posts")
    .select("*", { count: "exact", head: true })
    .eq("published", false);

  if (draftError) {
    throw new Error(draftError.message);
  }

  return {
    all: allCount ?? 0,
    published: publishedCount ?? 0,
    draft: draftCount ?? 0,
  };
}

/* ------------------------------------------------------------------ */
/*  getPostById / getPostBySlug                                       */
/* ------------------------------------------------------------------ */
export async function getPostById(id: number): Promise<BlogPostRow | null> {
  const { data, error } = await supabaseAdmin
    .from("blog_posts")
    .select("*")
    .eq("id", id)
    .single();

  if (error) {
    if (error.code === "PGRST116") {
      return null;
    }
    throw new Error(error.message);
  }

  return data;
}

export async function getPostBySlug(slug: string): Promise<BlogPostRow | null> {
  const { data, error } = await supabaseAdmin
    .from("blog_posts")
    .select("*")
    .eq("slug", slug)
    .single();

  if (error) {
    if (error.code === "PGRST116") {
      return null;
    }
    throw new Error(error.message);
  }

  return data;
}

/* ------------------------------------------------------------------ */
/*  slugExists                                                        */
/* ------------------------------------------------------------------ */
export async function slugExists(slug: string, excludeId?: number): Promise<boolean> {
  let query = supabaseAdmin.from("blog_posts").select("id").eq("slug", slug);

  if (excludeId !== undefined) {
    query = query.neq("id", excludeId);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []).length > 0;
}

/* ------------------------------------------------------------------ */
/*  published_at helpers                                              */
/* ------------------------------------------------------------------ */
function nowIso(): string {
  return new Date().toISOString();
}

/* ------------------------------------------------------------------ */
/*  setPublished                                                      */
/* ------------------------------------------------------------------ */
export async function setPublished(
  id: number,
  published: boolean,
): Promise<BlogPostRow> {
  const current = await getPostById(id);

  if (!current) {
    throw new Error("Post not found");
  }

  let published_at = current.published_at;

  if (published && !current.published_at) {
    published_at = nowIso();
  }
  // When unpublishing, keep published_at as-is (do not clear it).

  const { data, error } = await supabaseAdmin
    .from("blog_posts")
    .update({ published, published_at, updated_at: nowIso() })
    .eq("id", id)
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data;
}

/* ------------------------------------------------------------------ */
/*  createPost                                                        */
/* ------------------------------------------------------------------ */
export interface CreatePostInput extends BlogPostInput {
  title: string;
  slug: string;
  excerpt: string;
  body_html: string;
  author_name: string;
}

export async function createPost(input: CreatePostInput): Promise<BlogPostRow> {
  // Validate with zod.
  const parsed = blogPostSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(parsed.error.issues.map((e) => e.message).join(", "));
  }

  // Uniqueness check.
  const clash = await slugExists(input.slug);
  if (clash) {
    throw new Error(`Slug "${input.slug}" is already in use`);
  }

  let published_at: string | null = null;
  if (input.published) {
    published_at = nowIso();
  }

  const read_time_minutes =
    input.read_time_minutes ?? calculateReadTime(input.body_html);

  const { data, error } = await supabaseAdmin
    .from("blog_posts")
    .insert({
      title: input.title,
      slug: input.slug,
      excerpt: input.excerpt,
      body_html: sanitize(input.body_html),
      tag: input.tag ?? null,
      author_name: input.author_name,
      author_bio: input.author_bio ?? null,
      read_time_minutes,
      published: input.published ?? false,
      published_at,
      updated_at: nowIso(),
    })
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data;
}

/* ------------------------------------------------------------------ */
/*  updatePost                                                        */
/* ------------------------------------------------------------------ */
export type UpdatePostInput = Partial<BlogPostInput>;

export async function updatePost(id: number, input: UpdatePostInput): Promise<BlogPostRow> {
  const current = await getPostById(id);

  if (!current) {
    throw new Error("Post not found");
  }

  const merge: BlogPostInput = {
    title: current.title,
    slug: current.slug,
    excerpt: current.excerpt,
    body_html: current.body_html,
    tag: current.tag,
    author_name: current.author_name,
    author_bio: current.author_bio,
    read_time_minutes: current.read_time_minutes,
    published: current.published,
    ...input,
  };

  // Validate with zod.
  const parsed = blogPostSchema.safeParse(merge);
  if (!parsed.success) {
    throw new Error(parsed.error.issues.map((e) => e.message).join(", "));
  }

  // Slug uniqueness (only when slug changes).
  if (input.slug !== undefined && input.slug !== current.slug) {
    const clash = await slugExists(input.slug, id);
    if (clash) {
      throw new Error(`Slug "${input.slug}" is already in use`);
    }
  }

  // published_at transitions: false -> true for the first time sets it.
  let published_at = current.published_at;
  if (input.published !== undefined && input.published && !current.published_at) {
    published_at = nowIso();
  }
  // When unpublishing, keep published_at as-is.

  const read_time_minutes =
    input.read_time_minutes ?? current.read_time_minutes ?? calculateReadTime(input.body_html ?? current.body_html);

  const { data, error } = await supabaseAdmin
    .from("blog_posts")
    .update({
      title: merge.title,
      slug: merge.slug,
      excerpt: merge.excerpt,
      body_html: sanitize(merge.body_html),
      tag: merge.tag,
      author_name: merge.author_name,
      author_bio: merge.author_bio,
      read_time_minutes,
      published: merge.published,
      published_at,
      updated_at: nowIso(),
    })
    .eq("id", id)
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data;
}

/* ------------------------------------------------------------------ */
/*  listTags                                                          */
/* ------------------------------------------------------------------ */
export async function listTags(): Promise<string[]> {
  const { data, error } = await supabaseAdmin.from("blog_posts").select("tag");

  if (error) {
    throw new Error(error.message);
  }

  const tags = new Set<string>();
  for (const row of data ?? []) {
    if (row.tag && row.tag.trim()) {
      tags.add(row.tag.trim());
    }
  }

  return Array.from(tags).sort();
}

/* ------------------------------------------------------------------ */
/*  deletePost                                                        */
/* ------------------------------------------------------------------ */
export async function deletePost(id: number): Promise<void> {
  const { error } = await supabaseAdmin.from("blog_posts").delete().eq("id", id);

  if (error) {
    throw new Error(error.message);
  }
}
