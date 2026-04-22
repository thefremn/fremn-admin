"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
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
import type { Testimonial } from "@/types";
import { toast } from "sonner";

export default function TestimonialsPage() {
  const router = useRouter();
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [togglingId, setTogglingId] = useState<number | null>(null);

  const fetchTestimonials = async () => {
    const { data, error } = await supabaseAdmin
      .from("testimonials")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) toast.error(error.message);
    else setTestimonials(data ?? []);
    setLoading(false);
  };

  useEffect(() => { fetchTestimonials(); }, []);

  const toggleActive = async (t: Testimonial) => {
    setTogglingId(t.id);
    const { error } = await supabaseAdmin
      .from("testimonials")
      .update({ active: !t.active })
      .eq("id", t.id);
    if (error) toast.error(error.message);
    else await fetchTestimonials();
    setTogglingId(null);
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    setDeleteLoading(true);
    const { error } = await supabaseAdmin.from("testimonials").delete().eq("id", deleteId);
    if (error) toast.error(error.message);
    else {
      toast.success("Testimonial deleted");
      await fetchTestimonials();
    }
    setDeleteLoading(false);
    setDeleteId(null);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6 gap-4">
        <h2 className="font-display text-xl sm:text-2xl font-bold text-primary-text">Testimonials</h2>
        <Button
          onClick={() => router.push("/dashboard/testimonials/new")}
          className="bg-gradient-to-br from-blue to-blue-dark text-white rounded-xl gap-2 shrink-0"
        >
          <Plus size={16} />
          <span className="hidden sm:inline">New Testimonial</span>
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
            <Table className="min-w-[480px]">
              <TableHeader>
                <TableRow className="border-[rgba(255,255,255,0.06)] hover:bg-transparent">
                  <TableHead className="text-muted-text">Name</TableHead>
                  <TableHead className="text-muted-text hidden sm:table-cell">Role</TableHead>
                  <TableHead className="text-muted-text hidden md:table-cell">Specialty</TableHead>
                  <TableHead className="text-muted-text">Active</TableHead>
                  <TableHead className="text-muted-text text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {testimonials.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center text-muted-text py-10">
                      No testimonials yet. Create your first one.
                    </TableCell>
                  </TableRow>
                ) : testimonials.map((t) => (
                  <TableRow key={t.id} className="border-[rgba(255,255,255,0.04)]">
                    <TableCell>
                      <div className="flex items-center gap-2 sm:gap-3">
                        <div
                          className="w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
                          style={{ backgroundColor: t.color }}
                        >
                          {t.initials}
                        </div>
                        <span className="text-primary-text font-medium text-sm truncate max-w-[100px] sm:max-w-none">{t.name}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-text text-sm hidden sm:table-cell">{t.role}</TableCell>
                    <TableCell className="text-muted-text text-sm hidden md:table-cell">{t.specialty}</TableCell>
                    <TableCell>
                      <Switch
                        checked={t.active}
                        onCheckedChange={() => toggleActive(t)}
                        disabled={togglingId === t.id}
                      />
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1 sm:gap-2">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => router.push(`/dashboard/testimonials/${t.id}`)}
                          className="h-8 w-8 p-0 text-muted-text hover:text-primary-text"
                        >
                          <Pencil size={14} />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setDeleteId(t.id)}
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
        title="Delete Testimonial"
        message="This will permanently delete this testimonial. This action cannot be undone."
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
        loading={deleteLoading}
      />
    </div>
  );
}
