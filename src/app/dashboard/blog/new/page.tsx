"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Card } from "@/components/ui/card";
import { supabaseAdmin } from "@/lib/supabase";
import { toast } from "sonner";

const generateSlug = (title: string) =>
  title.toLowerCase().trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");

export default function NewBlogPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    title: "",
    slug: "",
    excerpt: "",
    tag: "",
    author_name: "Team FREMN",
    author_bio: "",
    read_time_minutes: "",
    body_html: "",
    published: false,
  });

  const set = (key: string, value: string | boolean) =>
    setForm((f) => ({ ...f, [key]: value }));

  const handleSubmit = async (publish: boolean) => {
    setLoading(true);
    const published = publish || form.published;
    const { error } = await supabaseAdmin.from("blog_posts").insert({
      title: form.title,
      slug: form.slug,
      excerpt: form.excerpt,
      body_html: form.body_html,
      tag: form.tag || null,
      author_name: form.author_name,
      author_bio: form.author_bio || null,
      read_time_minutes: form.read_time_minutes ? Number(form.read_time_minutes) : null,
      published,
      published_at: published ? new Date().toISOString() : null,
      updated_at: new Date().toISOString(),
    });

    if (error) {
      toast.error(error.message);
      setLoading(false);
    } else {
      toast.success(published ? "Post published" : "Draft saved");
      router.push("/dashboard/blog");
    }
  };

  return (
    <div className="max-w-3xl w-full">
      <Button
        variant="ghost"
        onClick={() => router.push("/dashboard/blog")}
        className="mb-6 gap-2 text-muted-text hover:text-primary-text"
      >
        <ArrowLeft size={16} />
        Back to Blog
      </Button>

      <Card className="bg-surface border-[rgba(255,255,255,0.06)] rounded-2xl p-8 space-y-6">
        <div className="space-y-1.5">
          <Label className="text-muted-text text-sm">Title *</Label>
          <Input
            value={form.title}
            onChange={(e) => set("title", e.target.value)}
            placeholder="Post title"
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
              placeholder="post-url-slug"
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
            placeholder="Brief description of the post"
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
              placeholder="e.g. AI, Healthcare"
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
              placeholder="5"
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
              placeholder="Short bio"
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
            placeholder="<h2>Heading</h2><p>Content...</p>"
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
          <Label className="text-muted-text text-sm">Publish immediately</Label>
        </div>

        <div className="flex gap-3 pt-2">
          <Button
            type="button"
            onClick={() => handleSubmit(false)}
            disabled={loading}
            className="bg-[rgba(255,255,255,0.04)] border border-[rgba(255,255,255,0.07)] text-muted-text hover:text-primary-text"
          >
            {loading && <Loader2 className="animate-spin w-4 h-4 mr-2" />}
            Save as Draft
          </Button>
          <Button
            type="button"
            onClick={() => handleSubmit(true)}
            disabled={loading}
            className="bg-gradient-to-br from-blue to-blue-dark text-white rounded-xl"
          >
            {loading && <Loader2 className="animate-spin w-4 h-4 mr-2" />}
            Publish Now
          </Button>
        </div>
      </Card>
    </div>
  );
}
