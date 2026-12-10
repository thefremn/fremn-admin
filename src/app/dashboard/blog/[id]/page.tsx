"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { BlogForm } from "@/components/BlogForm";

export default function EditBlogPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const [initial, setInitial] = useState<{
    id: number;
    title: string;
    slug: string;
    excerpt: string;
    body_html: string;
    tag: string | null;
    author_name: string;
    author_bio: string | null;
    read_time_minutes: number | null;
    published: boolean;
    published_at: string | null;
    updated_at: string;
  } | null>(null);
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    const fetchPost = async () => {
      try {
        const res = await fetch(`/api/blog/${id}`);
        if (!res.ok) {
          if (res.status === 404) {
            router.push("/dashboard/blog");
            return;
          }
          throw new Error("Post not found");
        }
        const p = await res.json();
        setInitial({
          id: p.id,
          title: p.title,
          slug: p.slug,
          excerpt: p.excerpt,
          body_html: p.body_html,
          tag: p.tag ?? "",
          author_name: p.author_name,
          author_bio: p.author_bio ?? "",
          read_time_minutes: p.read_time_minutes ?? null,
          published: p.published,
          published_at: p.published_at,
          updated_at: p.updated_at,
        });
      } catch {
        router.push("/dashboard/blog");
      } finally {
        setFetching(false);
      }
    };
    fetchPost();
  }, [id, router]);

  if (fetching) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="animate-spin w-8 h-8 text-ink" />
      </div>
    );
  }

  if (!initial) return null;

  return (
    <div className="min-h-screen bg-canvas text-ink-soft">
      <BlogForm mode="edit" initial={initial} />
    </div>
  );
}
