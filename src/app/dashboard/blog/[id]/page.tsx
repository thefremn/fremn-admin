"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { ArrowLeft, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Card } from "@/components/ui/card";
import { supabaseAdmin } from "@/lib/supabase";
import type { BlogPost } from "@/types";
import { toast } from "sonner";

const generateSlug = (title: string) =>
  title.toLowerCase().trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");

export default function EditBlogPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const [fetching, setFetching] = useState(true);
  const [loading, setLoading] = useState(false);
  const [lastSaved, setLastSaved] = useState<string | null>(null);
  const [form, setForm] = useState({
    title: "",
    slug: "",
    excerpt: "",
    tag: "",
    author_name: "",
    author_bio: "",
    read_time_minutes: "",
    body_html: "",
    published: false,
    published_at: null as string | null,
  });

  useEffect(() => {
    supabaseAdmin
      .from("blog_posts")
      .select("*")
      .eq("id", id)
      .single()
      .then(({ data, error }) => {
        if (error || !data) {
          toast.error("Post not found");
          router.push("/dashboard/blog");
          return;
        }
        const p = data as BlogPost;
        setForm({
          title: p.title,
          slug: p.slug,
          excerpt: p.excerpt,
          tag: p.tag ?? "",
          author_name: p.author_name,
          author_bio: p.author_bio ?? "",
          read_time_minutes: p.read_time_minutes?.toString() ?? "",
          body_html: p.body_html,
          published: p.published,
          published_at: p.published_at,
        });
        setFetching(false);
      });
  }, [id, router]);

  const set = (key: string, value: string | boolean) =>
    setForm((f) => ({ ...f, [key]: value }));

  const handleSave = async () => {
    setLoading(true);
    const published_at =
      form.published && !form.published_at ? new Date().toISOString() : form.published_at;

    const { error } = await supabaseAdmin.from("blog_posts").update({
      title: form.title,
      slug: form.slug,
      excerpt: form.excerpt,
      body_html: form.body_html,
      tag: form.tag || null,
      author_name: form.author_name,
      author_bio: form.author_bio || null,
      read_time_minutes: form.read_time_minutes ? Number(form.read_time_minutes) : null,
      published: form.published,
      published_at: form.published ? published_at : null,
      updated_at: new Date().toISOString(),
    }).eq("id", id);

    if (error) {
      toast.error(error.message);
    } else {
      toast.success("Changes saved");
      setLastSaved(new Date().toLocaleTimeString());
    }
    setLoading(false);
  };

  if (fetching) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="animate-spin w-8 h-8 text-blue" />
      </div>
    );
  }

  return (
    <div className="max-w-3xl w-full">
      <div className="flex items-center justify-between mb-6">
        <Button
          variant="ghost"
          onClick={() => router.push("/dashboard/blog")}
          className="gap-2 text-muted-text hover:text-primary-text"
        >
          <ArrowLeft size={16} />
          Back to Blog
        </Button>
        {lastSaved && (
          <p className="text-xs text-muted-text">Last saved at {lastSaved}</p>
        )}
      </div>

      <Card className="bg-surface border-[rgba(255,255,255,0.06)] rounded-2xl p-8 space-y-6">
        <div className="space-y-1.5">
          <Label className="text-muted-text text-sm">Title *</Label>
          <Input
            value={form.title}
            onChange={(e) => set("title", e.target.value)}
            disabled={loading}
            className="fremn-input"
          />
        </div>

        <div className="space-y-1.5">
          <Label className="text-muted-text text-sm">Slug *</Label>
          <div className="flex gap-2">
            <Input
              value={form.slug}
              onChange={(e) => set("slug", e.target.value)}
              disabled={loading}
              className="fremn-input flex-1"
            />
            <Button
              type="button"
              variant="ghost"
              onClick={() => set("slug", generateSlug(form.title))}
              disabled={loading}
              className="bg-[rgba(255,255,255,0.04)] border border-[rgba(255,255,255,0.07)] text-muted-text hover:text-primary-text"
            >
              Generate
            </Button>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label className="text-muted-text text-sm">Excerpt *</Label>
          <Textarea
            value={form.excerpt}
            onChange={(e) => set("excerpt", e.target.value)}
            disabled={loading}
            className="fremn-input resize-none"
            rows={3}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label className="text-muted-text text-sm">Tag</Label>
            <Input
              value={form.tag}
              onChange={(e) => set("tag", e.target.value)}
              disabled={loading}
              className="fremn-input"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-muted-text text-sm">Read Time (minutes)</Label>
            <Input
              type="number"
              value={form.read_time_minutes}
              onChange={(e) => set("read_time_minutes", e.target.value)}
              disabled={loading}
              className="fremn-input"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label className="text-muted-text text-sm">Author Name *</Label>
            <Input
              value={form.author_name}
              onChange={(e) => set("author_name", e.target.value)}
              disabled={loading}
              className="fremn-input"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-muted-text text-sm">Author Bio</Label>
            <Input
              value={form.author_bio}
              onChange={(e) => set("author_bio", e.target.value)}
              disabled={loading}
              className="fremn-input"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label className="text-muted-text text-sm">Body HTML *</Label>
          <Textarea
            value={form.body_html}
            onChange={(e) => set("body_html", e.target.value)}
            disabled={loading}
            className="fremn-input font-mono text-sm resize-y min-h-[320px]"
          />
          <p className="text-xs text-muted-text">Write raw HTML — &lt;h2&gt;, &lt;p&gt;, &lt;ul&gt;, &lt;li&gt;, &lt;blockquote&gt;, &lt;strong&gt;</p>
        </div>

        <div className="flex items-center gap-3">
          <Switch
            checked={form.published}
            onCheckedChange={(v) => set("published", v)}
            disabled={loading}
          />
          <Label className="text-muted-text text-sm">Published</Label>
        </div>

        <Button
          type="button"
          onClick={handleSave}
          disabled={loading}
          className="bg-gradient-to-br from-blue to-blue-dark text-white rounded-xl"
        >
          {loading && <Loader2 className="animate-spin w-4 h-4 mr-2" />}
          Save Changes
        </Button>
      </Card>
    </div>
  );
}
