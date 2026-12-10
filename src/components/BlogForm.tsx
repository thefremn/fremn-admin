"use client";

/* eslint-disable react-hooks/set-state-in-effect */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, ExternalLink, Loader2, RotateCw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CrmButton } from "@/components/ui/crm-button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import { saveBlogPost, unpublishBlogPost, removeBlogPost, listBlogTags } from "@/app/actions/blog";
import { BodyEditor } from "@/components/BodyEditor";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export interface BlogFormProps {
  mode: "new" | "edit";
  initial?: {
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
  };
}

const EMPTY = {
  title: "",
  slug: "",
  excerpt: "",
  tag: "",
  author_name: "",
  author_bio: "",
  read_time_minutes: "",
  body_html: "",
  published: false,
};

export function BlogForm({ mode, initial }: BlogFormProps) {
  const router = useRouter();
  const [tags, setTags] = useState<string[]>([]);
  const [loadingTags, setLoadingTags] = useState(true);
  const [dirty, setDirty] = useState(false);
  const [form, setForm] = useState({ ...EMPTY });
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [readTimeOverridden, setReadTimeOverridden] = useState(false);
  const [autoReadTime, setAutoReadTime] = useState(1);
  const beforeUnloadRef = useRef<((e: BeforeUnloadEvent) => void) | null>(null);

  const isNew = mode === "new";
  const postId = initial?.id;

  const slugBaseRef = useRef(form.slug);
  const titleBaseRef = useRef(form.title);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTags([]);
    setLoadingTags(true);
    listBlogTags()
      .then((t) => {
        setTags(t);
        setLoadingTags(false);
      })
      .catch(() => setLoadingTags(false));
  }, []);

  useEffect(() => {
    if (initial) {
      setForm({
        title: initial.title,
        slug: initial.slug,
        excerpt: initial.excerpt,
        tag: initial.tag ?? "",
        author_name: initial.author_name,
        author_bio: initial.author_bio ?? "",
        read_time_minutes: initial.read_time_minutes?.toString() ?? "",
        body_html: initial.body_html,
        published: initial.published,
      });
      setReadTimeOverridden(!!initial.read_time_minutes);
      setAutoReadTime(
        Math.max(1, Math.ceil((initial.body_html.replace(/<[^>]*>/g, " ").split(" ").filter(Boolean).length) / 200)) || 1,
      );
    } else {
      setForm({ ...EMPTY });
      setReadTimeOverridden(false);
      setAutoReadTime(1);
    }
    setErrors({});
    setFormError(null);
    setDirty(false);
    slugBaseRef.current = form.slug;
    titleBaseRef.current = form.title;
  }, [initial]);

  // Dirty tracking + beforeunload warning
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    const fieldsChanged =
      form.title !== (initial?.title ?? "") ||
      form.slug !== (initial?.slug ?? "") ||
      form.excerpt !== (initial?.excerpt ?? "") ||
      form.tag !== (initial?.tag ?? "") ||
      form.author_name !== (initial?.author_name ?? "") ||
      form.author_bio !== (initial?.author_bio ?? "") ||
      form.body_html !== (initial?.body_html ?? "") ||
      form.published !== (initial?.published ?? false);
    setDirty(fieldsChanged);
  }, [form, initial]);

  useEffect(() => {
    if (!dirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    beforeUnloadRef.current = handler;
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  const set = (key: string, value: string | boolean) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors({});
    setFormError(null);
  };

  // Slug auto-generation from title until user edits slug manually
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(isNew);
  useEffect(() => {
    if (isNew && !slugManuallyEdited && form.title) {
      const generated = form.title
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9\s-]/g, "")
        .replace(/\s+/g, "-")
        .replace(/-+/g, "-")
        .replace(/^-|-$/g, "");
      if (generated && generated !== form.slug) {
        setForm((prev) => ({ ...prev, slug: generated }));
      }
    }
  }, [form.title, isNew, slugManuallyEdited]);

  const handleSlugChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    set("slug", e.target.value);
    setSlugManuallyEdited(true);
  }, []);

  const resetSlug = useCallback(() => {
    setSlugManuallyEdited(false);
    const generated = form.title
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "");
    set("slug", generated);
  }, [form.title]);

  // Excerpt char count
  const excerptLen = form.excerpt.length;

  // Read time
  const [readTimeValue, setReadTimeValue] = useState(autoReadTime);
  useEffect(() => {
    if (!readTimeOverridden) {
      setReadTimeValue(autoReadTime);
    }
  }, [autoReadTime, readTimeOverridden]);
  const handleReadTimeChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const v = Number(e.target.value);
    if (Number.isInteger(v) && v >= 1 && v <= 60) {
      setReadTimeValue(v);
      setReadTimeOverridden(true);
    }
  }, []);
  const resetReadTime = useCallback(() => {
    setReadTimeOverridden(false);
    setReadTimeValue(autoReadTime);
  }, [autoReadTime]);

  // Build payload
  const buildPayload = () => ({
    title: form.title,
    slug: form.slug,
    excerpt: form.excerpt,
    body_html: form.body_html,
    tag: form.tag || null,
    author_name: form.author_name,
    author_bio: form.author_bio || null,
    read_time_minutes: readTimeValue,
    published: form.published,
    ...(postId ? { id: postId } : {}),
  });

  // Validation: collect all field errors at once
  const runClientValidation = (publish: boolean): boolean => {
    const next: Record<string, string[]> = {};
    let ok = true;
    if (!form.title || form.title.length < 4 || form.title.length > 120) {
      next.title = [`Title must be 4–120 characters`];
      ok = false;
    }
    if (!form.slug || form.slug.length < 3 || form.slug.length > 80 || !/^[a-z0-9-]+$/.test(form.slug)) {
      next.slug = [`Slug must be 3–80 chars: lowercase letters, digits, hyphens`];
      ok = false;
    }
    if (!form.excerpt || form.excerpt.length < 20 || form.excerpt.length > 200) {
      next.excerpt = [`Excerpt must be 20–200 characters`];
      ok = false;
    }
    if (!form.author_name) {
      next.author_name = ["Author name is required"];
      ok = false;
    }
    if (form.author_bio && form.author_bio.length > 300) {
      next.author_bio = ["Author bio must be at most 300 characters"];
      ok = false;
    }
    if (!Number.isInteger(readTimeValue) || readTimeValue < 1 || readTimeValue > 60) {
      next.read_time_minutes = ["Read time must be 1–60 minutes"];
      ok = false;
    }
    if (!form.body_html.replace(/<[^>]*>/g, "").trim()) {
      next.body_html = ["Body must not be empty"];
      ok = false;
    }
    if (publish && ok) {
      // Slug uniqueness handled by server; client can't know.
    }
    setErrors(next);
    return ok;
  };

  const handleSaveDraft = useCallback(async () => {
    setErrors({});
    setFormError(null);
    if (!runClientValidation(false)) return;
    setSaving(true);
    try {
      const res = await saveBlogPost(buildPayload());
      if (res.ok) {
        toast.success(isNew ? "Draft saved" : "Changes saved");
        setDirty(false);
        if (isNew) {
          router.push(`/blog/${res.post.id}`);
        } else {
          router.push(`/blog/${postId}`);
        }
      } else {
        setErrors(res.fieldErrors);
        setFormError(res.formError || "Failed to save draft.");
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to save draft.");
    } finally {
      setSaving(false);
    }
  }, [buildPayload, runClientValidation, isNew, postId, router]);

  const handlePublish = useCallback(async () => {
    setErrors({});
    setFormError(null);
    if (!runClientValidation(true)) return;
    setPublishing(true);
    try {
      const payload = { ...buildPayload(), published: true };
      const res = await saveBlogPost(payload);
      if (res.ok) {
        toast.success("Post published");
        setDirty(false);
        if (isNew) {
          router.push(`/blog/${res.post.id}`);
        } else {
          router.push(`/blog/${postId}`);
        }
      } else {
        setErrors(res.fieldErrors);
        setFormError(res.formError || "Failed to publish.");
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to publish.");
    } finally {
      setPublishing(false);
    }
  }, [buildPayload, runClientValidation, isNew, postId, router]);

  const handleUnpublish = useCallback(async () => {
    setErrors({});
    setFormError(null);
    setPublishing(true);
    try {
      const res = await unpublishBlogPost(postId!);
      if (res.ok) {
        toast.success("Post unpublished");
        setForm((f) => ({ ...f, published: false }));
      } else {
        setFormError(res.formError || "Failed to unpublish.");
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to unpublish.");
    } finally {
      setPublishing(false);
    }
  }, [postId]);

  const handleDelete = useCallback(async () => {
    try {
      const res = await removeBlogPost(postId!);
      if (res.ok) {
        toast.success("Post deleted");
        router.push("/blog");
      } else {
        setFormError(res.formError || "Failed to delete.");
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to delete.");
    }
  }, [postId, router]);

  const tagOptions = useMemo(() => tags, [tags]);

  const handleTagChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    set("tag", e.target.value);
  }, []);

  const handleTagSelect = useCallback((tag: string) => {
    set("tag", tag);
  }, []);

  const primaryLabel = isNew ? "Create draft" : "Save draft";
  const secondaryLabel = isNew ? "Publish now" : form.published ? "Unpublish" : "Publish";

  return (
    <div className="max-w-6xl w-full space-y-6">
      <div className="flex items-center justify-between">
        <Button
          variant="ghost"
          onClick={() => router.push("/blog")}
          className="gap-2 text-muted-text hover:text-primary-text"
        >
          <ArrowLeft size={16} />
          Back to Blog
        </Button>
      </div>

      {formError && (
        <div role="alert" className="rounded-none border border-hairline bg-canvas p-3 flex items-center gap-3 text-sm font-inter text-ink mb-2">
          <p className="flex-1">{formError}</p>
        </div>
      )}

      <form onSubmit={(e) => e.preventDefault()} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left column: fields + body editor */}
        <div className="lg:col-span-9 space-y-6">
          {/* 1. Title */}
          <div className="space-y-1">
            <Label htmlFor="title" className="text-muted-text text-sm">
              Title <span className="text-ink">*</span>
            </Label>
            <Input
              id="title"
              value={form.title}
              onChange={(e) => set("title", e.target.value)}
              className={cn(
                "font-newsreader text-[32px] font-[600] leading-[38px] tracking-[-1px] text-ink-soft border-0 bg-transparent focus-visible:ring-accent focus-visible:ring-4 focus-visible:ring-offset-canvas px-0 pb-0",
                errors.title ? "aria-invalid" : "",
              )}
              aria-describedby={errors.title ? "title-error" : undefined}
            />
            {errors.title && (
              <p id="title-error" className="text-[12px] font-dm-mono text-ink mb-1">
                {errors.title[0]}
              </p>
            )}
          </div>

          {/* 2. Slug */}
          <div className="space-y-1">
            <Label htmlFor="slug" className="text-muted-text text-sm">
              Slug <span className="text-ink">*</span>
            </Label>
            <div className="flex gap-2">
              <Input
                id="slug"
                value={form.slug}
                onChange={handleSlugChange}
                className="font-dm-mono text-[13px] leading-[18px] tracking-normal text-ink border-0 bg-transparent focus-visible:ring-accent focus-visible:ring-offset-canvas px-0"
                aria-describedby={errors.slug ? "slug-error" : undefined}
              />
              <Button
                type="button"
                variant="ghost"
                onClick={resetSlug}
                className="text-xs font-dm-mono text-ink-inactive underline underline-offset-4 hover:text-ink px-0 py-0 h-auto"
              >
                Reset to title
              </Button>
            </div>
            <p className="text-[11px] font-dm-mono text-ink-inactive uppercase tracking-wider">
              Auto-generated from title until edited manually.
            </p>
            {errors.slug && (
              <p id="slug-error" className="text-[12px] font-dm-mono text-ink mb-1">
                {errors.slug[0]}
              </p>
            )}
          </div>

          {/* 3. Excerpt */}
          <div className="space-y-1">
            <Label htmlFor="excerpt" className="text-muted-text text-sm">
              Excerpt <span className="text-ink">*</span>
            </Label>
            <Textarea
              id="excerpt"
              value={form.excerpt}
              onChange={(e) => set("excerpt", e.target.value)}
              rows={3}
              className="resize-none border-0 bg-transparent focus:ring-0 outline-none px-0 pb-0"
              aria-describedby={errors.excerpt ? "excerpt-error" : undefined}
            />
            <div className="flex justify-between mt-1">
              <span className="text-[11px] font-dm-mono text-ink-inactive uppercase tracking-wider">
                {excerptLen} / 200
              </span>
            </div>
            {errors.excerpt && (
              <p id="excerpt-error" className="text-[12px] font-dm-mono text-ink mb-1">
                {errors.excerpt[0]}
              </p>
            )}
          </div>

          {/* 4. Body */}
          <div className="space-y-1">
            <Label htmlFor="body" className="text-muted-text text-sm">
              Body <span className="text-ink">*</span>
            </Label>
            <BodyEditor
              value={form.body_html}
              onChange={(html) => set("body_html", html)}
              disabled={saving || publishing}
            />
            {errors.body_html && (
              <p id="body-error" className="text-[12px] font-dm-mono text-ink mb-1">
                {errors.body_html[0]}
              </p>
            )}
          </div>

          {/* 5. Tag */}
          <div className="space-y-1">
            <Label htmlFor="tag" className="text-muted-text text-sm">
              Tag
            </Label>
            <div className="relative">
              <Input
                id="tag"
                value={form.tag}
                onChange={handleTagChange}
                placeholder="e.g. AI, Healthcare"
                className="font-inter text-[15px] font-[350] border-0 bg-transparent focus:ring-0 outline-none px-0 pb-0"
              />
              <div className="absolute inset-y-0 right-2 flex items-center pointer-events-none">
                <RotateCw className="w-4 h-4 text-ink-inactive" />
              </div>
              {loadingTags ? (
                <div className="absolute top-full left-0 w-[260px] mt-1 bg-canvas border border-hairline rounded-none shadow-elevation-3 z-20">
                  <div className="p-2 text-[12px] font-dm-mono text-ink-inactive">Loading tags…</div>
                </div>
              ) : tagOptions.length > 0 ? (
                <div className="absolute top-full left-0 w-[260px] mt-1 bg-canvas border border-hairline rounded-none shadow-elevation-3 z-20">
                  {tagOptions.map((tag: string) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => handleTagSelect(tag)}
                      className="w-full text-left px-3 py-2 text-[13px] font-inter font-[350] text-ink hover:bg-surface-toggle border-b border-hairline/50 last:border-0"
                    >
                      {tag}
                    </button>
                  ))}
                  <div className="border-t border-hairline/50 pt-1 px-3">
                    <button
                      type="button"
                      onClick={() => set("tag", form.tag)}
                      className="w-full text-left px-3 py-2 text-[12px] font-dm-mono text-ink-inactive underline underline-offset-4"
                    >
                      Use typed tag
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
            {errors.tag && (
              <p id="tag-error" className="text-[12px] font-dm-mono text-ink mb-1">
                {errors.tag[0]}
              </p>
            )}
          </div>

          {/* 6. Author */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label htmlFor="author_name" className="text-muted-text text-sm">
                Author Name <span className="text-ink">*</span>
              </Label>
              <Input
                id="author_name"
                value={form.author_name}
                onChange={(e) => set("author_name", e.target.value)}
                className="border-0 bg-transparent focus:ring-0 outline-none px-0 pb-0"
                aria-describedby={errors.author_name ? "author-error" : undefined}
              />
              {errors.author_name && (
                <p id="author-error" className="text-[12px] font-dm-mono text-ink mb-1">
                  {errors.author_name[0]}
                </p>
              )}
            </div>
            <div className="space-y-1">
              <Label htmlFor="author_bio" className="text-muted-text text-sm">
                Author Bio
              </Label>
              <Textarea
                id="author_bio"
                value={form.author_bio}
                onChange={(e) => set("author_bio", e.target.value)}
                rows={2}
                className="resize-none border-0 bg-transparent focus:ring-0 outline-none px-0 pb-0"
                aria-describedby={errors.author_bio ? "bio-error" : undefined}
              />
              {errors.author_bio && (
                <p id="bio-error" className="text-[12px] font-dm-mono text-ink mb-1">
                  {errors.author_bio[0]}
                </p>
              )}
            </div>
          </div>

          {/* 7. Read time */}
          <div className="space-y-1">
            <Label htmlFor="read_time_minutes" className="text-muted-text text-sm">
              Read time (minutes)
            </Label>
            <div className="flex items-center gap-2">
              <Input
                id="read_time_minutes"
                type="number"
                min="1"
                max="60"
                value={readTimeValue}
                onChange={handleReadTimeChange}
                className="w-20 font-dm-mono text-[13px] leading-[18px] tracking-normal text-ink border-0 bg-transparent focus:ring-0 outline-none px-0 py-0"
                aria-describedby={errors.read_time_minutes ? "readtime-error" : undefined}
              />
              {readTimeOverridden && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={resetReadTime}
                  className="text-xs font-dm-mono text-ink-inactive underline underline-offset-4 hover:text-ink px-0 py-0 h-auto"
                >
                  Reset to auto
                </Button>
              )}
              <span className="text-[11px] font-dm-mono text-ink-inactive uppercase tracking-wider">
                Auto: {autoReadTime} min
              </span>
            </div>
            {errors.read_time_minutes && (
              <p id="readtime-error" className="text-[12px] font-dm-mono text-ink mb-1">
                {errors.read_time_minutes[0]}
              </p>
            )}
          </div>

          {/* Published toggle */}
          <div className="flex items-center gap-3">
            <Checkbox
              checked={form.published}
              onCheckedChange={(v) => set("published", v)}
              className="accent-checkbox"
            />
            <Label className="text-muted-text text-sm">Published</Label>
          </div>
        </div>

        {/* Right column: publish panel (320px) */}
        <div className="lg:col-span-3 border-l border-hairline pl-8 lg:sticky lg:top-24 space-y-6">
          <div className="space-y-3">
            <p className="text-xs font-dm-mono uppercase tracking-wider text-ink-inactive">Status</p>
            <div className="flex items-center gap-3">
              <span className="font-inter text-[15px] font-[350] text-ink-soft">
                {form.published ? "Published" : "Draft"}
              </span>
              <span className={cn("rounded-full px-3 py-[2px] h-[22px] font-inter text-[13px] font-[400] leading-[18px] tracking-normal whitespace-nowrap", form.published ? "bg-accent text-accent-foreground" : "bg-surface-toggle text-ink-inactive")}>
                {form.published ? "Published" : "Draft"}
              </span>
            </div>
          </div>

          <div className="space-y-3">
            <p className="text-xs font-dm-mono uppercase tracking-wider text-ink-inactive">Published at</p>
            <p className="font-dm-mono text-[13px] font-[400] leading-[18px] tracking-normal text-ink">
              {initial?.published_at ?? (form.published ? new Date().toISOString() : "—")}
            </p>
          </div>

          <div className="space-y-3">
            <p className="text-xs font-dm-mono uppercase tracking-wider text-ink-inactive">Updated at</p>
            <p className="font-dm-mono text-[13px] font-[400] leading-[18px] tracking-normal text-ink">
              {initial?.updated_at ?? "—"}
            </p>
          </div>

          <div className="space-y-2">
            <CrmButton
              variant="pill-dark"
              onClick={handleSaveDraft}
              disabled={saving || publishing}
              className="w-full"
            >
              {saving && <Loader2 className="animate-spin w-4 h-4 mr-2" />}
              {primaryLabel}
            </CrmButton>
            {isNew ? (
              <CrmButton
                variant="outline"
                onClick={handlePublish}
                disabled={saving || publishing}
                className="w-full mt-2"
              >
                {publishing && <Loader2 className="animate-spin w-4 h-4 mr-2" />}
                {secondaryLabel}
              </CrmButton>
            ) : form.published ? (
              <CrmButton
                variant="outline"
                onClick={handleUnpublish}
                disabled={saving || publishing}
                className="w-full mt-2"
              >
                {publishing && <Loader2 className="animate-spin w-4 h-4 mr-2" />}
                Unpublish
              </CrmButton>
            ) : (
              <CrmButton
                variant="outline"
                onClick={handlePublish}
                disabled={saving || publishing}
                className="w-full mt-2"
              >
                {publishing && <Loader2 className="animate-spin w-4 h-4 mr-2" />}
                Publish
              </CrmButton>
            )}
          </div>

          <div className="space-y-2 pt-4 border-t border-hairline">
            <Button
              variant="link"
              size="sm"
              className="text-xs font-dm-mono accent-link"
              onClick={() => {
                if (postId) window.open(`/preview/${encodeURIComponent(form.slug)}`, "_blank");
              }}
              disabled={!form.slug || saving || publishing}
            >
              <ExternalLink size={14} className="mr-1" /> Preview
            </Button>
            <AlertDialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
              <AlertDialogTrigger>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-xs font-dm-mono w-full justify-start text-red-600 hover:bg-red-600/5"
                >
                  <Trash2 size={14} className="mr-1" /> Delete
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete {form.title || "this post"}?</AlertDialogTitle>
                  <AlertDialogDescription>This cannot be undone.</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel onClick={() => setDeleteConfirmOpen(false)}>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={handleDelete} variant="destructive">
                    Delete
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>
      </form>
    </div>
  );
}
