"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2, Eye, EyeOff, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import ConfirmModal from "@/components/ConfirmModal";
import { supabaseAdmin } from "@/lib/supabase";
import type { BlogPost } from "@/types";
import { toast } from "sonner";

export default function BlogPage() {
  const router = useRouter();
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [togglingId, setTogglingId] = useState<number | null>(null);

  const fetchPosts = async () => {
    const { data, error } = await supabaseAdmin
      .from("blog_posts")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) toast.error(error.message);
    else setPosts(data ?? []);
    setLoading(false);
  };

  useEffect(() => { fetchPosts(); }, []);

  const togglePublish = async (post: BlogPost) => {
    setTogglingId(post.id);
    const published = !post.published;
    const { error } = await supabaseAdmin
      .from("blog_posts")
      .update({
        published,
        published_at: published ? new Date().toISOString() : null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", post.id);

    if (error) toast.error(error.message);
    else {
      toast.success(published ? "Post published" : "Post unpublished");
      await fetchPosts();
    }
    setTogglingId(null);
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    setDeleteLoading(true);
    const { error } = await supabaseAdmin.from("blog_posts").delete().eq("id", deleteId);
    if (error) toast.error(error.message);
    else {
      toast.success("Post deleted");
      await fetchPosts();
    }
    setDeleteLoading(false);
    setDeleteId(null);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6 gap-4">
        <h2 className="font-display text-xl sm:text-2xl font-bold text-primary-text">Blog Posts</h2>
        <Button
          onClick={() => router.push("/dashboard/blog/new")}
          className="bg-gradient-to-br from-blue to-blue-dark text-white rounded-xl gap-2 shrink-0"
        >
          <Plus size={16} />
          <span className="hidden sm:inline">New Post</span>
          <span className="sm:hidden">New</span>
        </Button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="animate-spin w-8 h-8 text-blue" />
        </div>
      ) : (
        <div className="bg-surface border border-[rgba(255,255,255,0.06)] rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <Table className="min-w-[640px]">
              <TableHeader>
                <TableRow className="border-[rgba(255,255,255,0.06)] hover:bg-transparent">
                  <TableHead className="text-muted-text">Title</TableHead>
                  <TableHead className="text-muted-text">Tag</TableHead>
                  <TableHead className="text-muted-text hidden md:table-cell">Author</TableHead>
                  <TableHead className="text-muted-text">Status</TableHead>
                  <TableHead className="text-muted-text hidden sm:table-cell">Published At</TableHead>
                  <TableHead className="text-muted-text text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {posts.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center text-muted-text py-10">
                      No posts yet. Create your first one.
                    </TableCell>
                  </TableRow>
                ) : posts.map((post) => (
                  <TableRow key={post.id} className="border-[rgba(255,255,255,0.04)]">
                    <TableCell className="text-primary-text font-medium max-w-[140px] sm:max-w-[200px] truncate">{post.title}</TableCell>
                    <TableCell className="text-muted-text text-sm">{post.tag ?? "—"}</TableCell>
                    <TableCell className="text-muted-text text-sm hidden md:table-cell">{post.author_name}</TableCell>
                    <TableCell>
                      <Badge className={`text-xs border gap-1.5 whitespace-nowrap ${
                        post.published
                          ? "bg-[rgba(74,222,128,0.1)] text-success border-[rgba(74,222,128,0.2)]"
                          : "bg-[rgba(107,122,153,0.1)] text-muted-text border-[rgba(107,122,153,0.2)]"
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${post.published ? "bg-success" : "bg-muted-text"}`} />
                        {post.published ? "Published" : "Draft"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-text text-sm hidden sm:table-cell">
                      {post.published_at ? new Date(post.published_at).toLocaleDateString("en-IN") : "—"}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1 sm:gap-2">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => router.push(`/dashboard/blog/${post.id}`)}
                          className="h-8 w-8 p-0 text-muted-text hover:text-primary-text"
                        >
                          <Pencil size={14} />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={togglingId === post.id}
                          onClick={() => togglePublish(post)}
                          className="h-8 w-8 p-0 text-muted-text hover:text-primary-text"
                        >
                          {togglingId === post.id
                            ? <Loader2 size={14} className="animate-spin" />
                            : post.published ? <EyeOff size={14} /> : <Eye size={14} />
                          }
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setDeleteId(post.id)}
                          className="h-8 w-8 p-0 text-muted-text hover:text-danger"
                        >
                          <Trash2 size={14} />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}

      <ConfirmModal
        open={deleteId !== null}
        title="Delete Post"
        message="This will permanently delete the post. This action cannot be undone."
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
        loading={deleteLoading}
      />
    </div>
  );
}
