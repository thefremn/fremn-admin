import { createAdminClient } from "@/lib/supabase/server";
import Link from "next/link";
import { cleanHtml } from "@/lib/html/sanitize";
import { notFound } from "next/navigation";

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

  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{data.title}</title>
        <style>
          {`
            body {
              font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
              line-height: 1.6;
              color: #1a1a1a;
              max-width: 720px;
              margin: 0 auto;
              padding: 40px 20px;
            }
            h1 { font-size: 2.5rem; margin-bottom: 1rem; }
            h2 { font-size: 1.75rem; margin-top: 2rem; margin-bottom: 1rem; }
            p { margin-bottom: 1rem; }
            a { color: #0b0b0b; text-decoration: underline; }
            blockquote { border-left: 4px solid #0b0b0b; padding-left: 1rem; margin: 1rem 0; font-style: italic; }
            pre { background: #f7f7f7; padding: 1rem; overflow-x: auto; }
            code { font-family: ui-monospace, monospace; font-size: 0.9em; }
            .meta {
              font-family: ui-monospace, monospace;
              font-size: 0.85rem;
              color: #6f6f6f;
              margin-bottom: 2rem;
              border-bottom: 1px solid #e3e3e3;
              padding-bottom: 1rem;
            }
            .back {
              display: inline-block;
              margin-top: 2rem;
              color: #0b0b0b;
              text-decoration: underline;
            }
          `}
        </style>
      </head>
      <body>
        <article>
          <div className="meta">
            <p>{data.author_name}</p>
            <p>{data.tag ?? ""}</p>
            <p>
              {new Date(data.updated_at).toLocaleDateString("en-GB", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })}
            </p>
          </div>
          <h1>{data.title}</h1>
          <div
            className="prose"
            dangerouslySetInnerHTML={{ __html: sanitizedBody }}
          />
          <p className="meta">
            <Link href="/" className="back">← Back to home</Link>
          </p>
        </article>
      </body>
    </html>
  );
}
