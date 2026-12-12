import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createAdminClient } from "@/lib/supabase/server";
import { cleanHtml } from "@/lib/html/sanitize";
import { StatusTag } from "@/components/ui/status-tag";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";

// Rendered inside the root layout (fonts, theme, tokens) — no own <html>/<body>.
export default async function PreviewPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabaseAdmin = createAdminClient();

  const { data, error } = await supabaseAdmin
    .from("blog_posts")
    .select("*")
    .eq("slug", slug)
    .single();

  if (error || !data) {
    notFound();
  }

  const sanitizedBody = cleanHtml(data.body_html);
  const date = new Date(data.published_at ?? data.updated_at).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="min-h-screen bg-canvas text-ink-soft">
      <header className="sticky top-0 z-10 border-b border-hairline bg-canvas/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-[720px] items-center justify-between gap-3 px-5">
          <Link
            href={`/dashboard/blog/${data.id}`}
            className="inline-flex items-center gap-1.5 text-[13px] text-ink-muted hover:text-ink focus-ring-accent rounded-sm"
          >
            <ArrowLeft size={14} className="shrink-0" />
            Back to editor
          </Link>
          <div className="flex items-center gap-3">
            <StatusTag status={data.published ? "published" : "draft"} />
            <ThemeSwitcher />
          </div>
        </div>
      </header>

      <article className="mx-auto max-w-[720px] px-5 py-12">
        <p className="text-[13px] uppercase tracking-[1px] text-ink-eyebrow">
          {[data.tag, date, data.read_time_minutes ? `${data.read_time_minutes} min read` : null]
            .filter(Boolean)
            .join(" · ")}
        </p>
        <h1 className="mt-3 text-[40px] font-[650] leading-[1.15] tracking-[-0.03em] text-ink">
          {data.title}
        </h1>
        {data.excerpt && (
          <p className="mt-4 text-[19px] leading-relaxed text-ink-muted">{data.excerpt}</p>
        )}
        <p className="mt-6 border-b border-hairline pb-6 text-[14px] text-ink-muted">
          By <span className="text-ink-soft">{data.author_name}</span>
        </p>
        <div className="blog-prose mt-8" dangerouslySetInnerHTML={{ __html: sanitizedBody }} />
      </article>
    </div>
  );
}
