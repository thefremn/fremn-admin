"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/server";
import { getApiUser } from "@/lib/api-auth";
import { blogPostSchema, type BlogPostInput } from "@/lib/blog/validate";
import {
  createPost,
  countPostsByFilter,
  deletePost,
  getPostById,
  listTags,
  setPublished,
  slugExists,
  updatePost,
} from "@/lib/db/blog";

const supabaseAdmin = createAdminClient();

/* Server actions are reachable by direct POST, so each one checks the session itself. */
const NOT_SIGNED_IN = "You are signed out. Sign in again and retry.";
const signedIn = async () => (await getApiUser()) !== null;

type ActionState =
  | { ok: true; post: Awaited<ReturnType<typeof createPost>> }
  | { ok: false; fieldErrors: Record<string, string[]>; formError?: string };

/* ------------------------------------------------------------------ */
/*  saveBlogPost (create or update)                                   */
/* ------------------------------------------------------------------ */
export async function saveBlogPost(input: BlogPostInput & { id?: number }): Promise<ActionState> {
  if (!(await signedIn())) return { ok: false, fieldErrors: {}, formError: NOT_SIGNED_IN };
  // Validate with zod.
  const parsed = blogPostSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string[]> = {};
    for (const issue of parsed.error.issues) {
      const path = issue.path.join(".") || "form";
      (fieldErrors[path] ??= []).push(issue.message);
    }
    return { ok: false, fieldErrors, formError: "Please fix the errors below." };
  }

  const { id, ...fields } = input;

  // Slug uniqueness check.
  if (id) {
    const current = await getPostById(id);
    if (!current) {
      return { ok: false, fieldErrors: {}, formError: "Post not found." };
    }
    if (fields.slug !== undefined && fields.slug !== current.slug) {
      const clash = await slugExists(fields.slug, id);
      if (clash) {
        return {
          ok: false,
          fieldErrors: { slug: [`Slug "${fields.slug}" is already in use`] },
          formError: undefined,
        };
      }
    }
  } else {
    if (fields.slug) {
      const clash = await slugExists(fields.slug);
      if (clash) {
        return {
          ok: false,
          fieldErrors: { slug: [`Slug "${fields.slug}" is already in use`] },
          formError: undefined,
        };
      }
    }
  }

  try {
    let post: Awaited<ReturnType<typeof createPost>>;
    if (id) {
      post = await updatePost(id, fields as never);
    } else {
      post = await createPost(fields as never);
    }

    revalidatePath("/dashboard/blog");
    revalidatePath("/dashboard");
    revalidatePath(`/dashboard/blog/${post.id}`);
    return { ok: true, post };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to save post";
    // Surface slug clashes as field errors.
    if (/already in use/i.test(message)) {
      return { ok: false, fieldErrors: { slug: [message] }, formError: undefined };
    }
    return { ok: false, fieldErrors: {}, formError: message };
  }
}

/* ------------------------------------------------------------------ */
/*  publishBlogPost / unpublishBlogPost                               */
/* ------------------------------------------------------------------ */
export async function publishBlogPost(id: number): Promise<ActionState> {
  if (!(await signedIn())) return { ok: false, fieldErrors: {}, formError: NOT_SIGNED_IN };
  try {
    const post = await setPublished(id, true);
    revalidatePath("/dashboard/blog");
    revalidatePath("/dashboard");
    revalidatePath(`/dashboard/blog/${id}`);
    return { ok: true, post };
  } catch (err) {
    return { ok: false, fieldErrors: {}, formError: err instanceof Error ? err.message : "Failed to publish post" };
  }
}

export async function unpublishBlogPost(id: number): Promise<ActionState> {
  if (!(await signedIn())) return { ok: false, fieldErrors: {}, formError: NOT_SIGNED_IN };
  try {
    const post = await setPublished(id, false);
    revalidatePath("/dashboard/blog");
    revalidatePath("/dashboard");
    revalidatePath(`/dashboard/blog/${id}`);
    return { ok: true, post };
  } catch (err) {
    return { ok: false, fieldErrors: {}, formError: err instanceof Error ? err.message : "Failed to unpublish post" };
  }
}

/* ------------------------------------------------------------------ */
/*  removeBlogPost                                                    */
/* ------------------------------------------------------------------ */
export async function removeBlogPost(id: number): Promise<{ ok: true } | { ok: false; formError?: string }> {
  if (!(await signedIn())) return { ok: false, formError: NOT_SIGNED_IN };
  try {
    await deletePost(id);
    revalidatePath("/dashboard/blog");
    revalidatePath("/dashboard");
    return { ok: true };
  } catch (err) {
    return { ok: false, formError: err instanceof Error ? err.message : "Failed to delete post" };
  }
}

/* ------------------------------------------------------------------ */
/*  bulkSetPublished                                                  */
/* ------------------------------------------------------------------ */
export async function bulkSetPublished(ids: number[], published: boolean): Promise<{
  ok: true;
} | { ok: false; formError?: string }> {
  if (!(await signedIn())) return { ok: false, formError: NOT_SIGNED_IN };
  const supabase = supabaseAdmin;
  try {
    const { error } = await supabase
      .from("blog_posts")
      .update({ published, published_at: published ? new Date().toISOString() : undefined, updated_at: new Date().toISOString() })
      .in("id", ids);
    if (error) throw new Error(error.message);
    revalidatePath("/dashboard/blog");
    revalidatePath("/dashboard");
    return { ok: true };
  } catch (err) {
    return { ok: false, formError: err instanceof Error ? err.message : "Failed to update posts" };
  }
}

/* ------------------------------------------------------------------ */
/*  bulkRemove                                                        */
/* ------------------------------------------------------------------ */
export async function bulkRemove(ids: number[]): Promise<{
  ok: true;
} | { ok: false; formError?: string }> {
  if (!(await signedIn())) return { ok: false, formError: NOT_SIGNED_IN };
  const supabase = supabaseAdmin;
  try {
    const { error } = await supabase.from("blog_posts").delete().in("id", ids);
    if (error) throw new Error(error.message);
    revalidatePath("/dashboard/blog");
    revalidatePath("/dashboard");
    return { ok: true };
  } catch (err) {
    return { ok: false, formError: err instanceof Error ? err.message : "Failed to delete posts" };
  }
}

/* ------------------------------------------------------------------ */
/*  getBlogCounts                                                     */
/* ------------------------------------------------------------------ */
export async function getBlogCounts(): Promise<{
  ok: true; counts: { all: number; published: number; draft: number };
} | { ok: false; formError?: string }> {
  if (!(await signedIn())) return { ok: false, formError: NOT_SIGNED_IN };
  try {
    const counts = await countPostsByFilter();
    revalidatePath("/dashboard/blog");
    revalidatePath("/dashboard");
    return { ok: true, counts };
  } catch (err) {
    return { ok: false, formError: err instanceof Error ? err.message : "Failed to load counts" };
  }
}

/* ------------------------------------------------------------------ */
/*  listTags                                                          */
/* ------------------------------------------------------------------ */
export async function listBlogTags(): Promise<string[]> {
  if (!(await signedIn())) return [];
  return listTags();
}

