"use client";

import { BlogForm } from "@/components/BlogForm";

export default function NewBlogPage() {
  return (
    <div className="min-h-screen bg-canvas text-ink-soft">
      <BlogForm mode="new" />
    </div>
  );
}
