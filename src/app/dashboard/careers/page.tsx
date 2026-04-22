"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2, ChevronUp, ChevronDown, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
import type { CareerRole } from "@/types";
import { toast } from "sonner";

export default function CareersPage() {
  const router = useRouter();
  const [roles, setRoles] = useState<CareerRole[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [togglingId, setTogglingId] = useState<number | null>(null);

  const fetchRoles = async () => {
    const { data, error } = await supabaseAdmin
      .from("career_roles")
      .select("*")
      .order("display_order", { ascending: true });
    if (error) toast.error(error.message);
    else setRoles(data ?? []);
    setLoading(false);
  };

  useEffect(() => { fetchRoles(); }, []);

  const toggleActive = async (role: CareerRole) => {
    setTogglingId(role.id);
    const { error } = await supabaseAdmin
      .from("career_roles")
      .update({ active: !role.active, updated_at: new Date().toISOString() })
      .eq("id", role.id);
    if (error) toast.error(error.message);
    else await fetchRoles();
    setTogglingId(null);
  };

  const moveOrder = async (role: CareerRole, direction: "up" | "down") => {
    const idx = roles.indexOf(role);
    const swapIdx = direction === "up" ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= roles.length) return;
    const swapRole = roles[swapIdx];
    await Promise.all([
      supabaseAdmin.from("career_roles").update({ display_order: swapRole.display_order }).eq("id", role.id),
      supabaseAdmin.from("career_roles").update({ display_order: role.display_order }).eq("id", swapRole.id),
    ]);
    await fetchRoles();
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    setDeleteLoading(true);
    const { error } = await supabaseAdmin.from("career_roles").delete().eq("id", deleteId);
    if (error) toast.error(error.message);
    else {
      toast.success("Role deleted");
      await fetchRoles();
    }
    setDeleteLoading(false);
    setDeleteId(null);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6 gap-4">
        <h2 className="font-display text-xl sm:text-2xl font-bold text-primary-text">Career Roles</h2>
        <Button
          onClick={() => router.push("/dashboard/careers/new")}
          className="bg-gradient-to-br from-blue to-blue-dark text-white rounded-xl gap-2 shrink-0"
        >
          <Plus size={16} />
          <span className="hidden sm:inline">New Role</span>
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
            <Table className="min-w-[700px]">
              <TableHeader>
                <TableRow className="border-[rgba(255,255,255,0.06)] hover:bg-transparent">
                  <TableHead className="text-muted-text">Title</TableHead>
                  <TableHead className="text-muted-text hidden md:table-cell">Department</TableHead>
                  <TableHead className="text-muted-text hidden lg:table-cell">Location</TableHead>
                  <TableHead className="text-muted-text hidden sm:table-cell">Type</TableHead>
                  <TableHead className="text-muted-text hidden lg:table-cell">Tags</TableHead>
                  <TableHead className="text-muted-text">Active</TableHead>
                  <TableHead className="text-muted-text hidden sm:table-cell">Order</TableHead>
                  <TableHead className="text-muted-text text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {roles.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center text-muted-text py-10">
                      No roles yet. Create your first one.
                    </TableCell>
                  </TableRow>
                ) : roles.map((role, idx) => (
                  <TableRow key={role.id} className="border-[rgba(255,255,255,0.04)]">
                    <TableCell className="text-primary-text font-medium max-w-[120px] sm:max-w-none truncate">{role.title}</TableCell>
                    <TableCell className="text-muted-text text-sm hidden md:table-cell">{role.department}</TableCell>
                    <TableCell className="text-muted-text text-sm hidden lg:table-cell">{role.location}</TableCell>
                    <TableCell className="text-muted-text text-sm hidden sm:table-cell">{role.type}</TableCell>
                    <TableCell className="hidden lg:table-cell">
                      <div className="flex flex-wrap gap-1">
                        {role.tags?.slice(0, 2).map((tag) => (
                          <Badge
                            key={tag}
                            className="text-xs bg-[rgba(91,192,235,0.1)] text-cyan border border-[rgba(91,192,235,0.2)]"
                          >
                            {tag}
                          </Badge>
                        ))}
                        {role.tags?.length > 2 && (
                          <span className="text-xs text-muted-text">+{role.tags.length - 2}</span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Switch
                        checked={role.active}
                        onCheckedChange={() => toggleActive(role)}
                        disabled={togglingId === role.id}
                      />
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">
                      <div className="flex items-center gap-1">
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => moveOrder(role, "up")}
                          disabled={idx === 0}
                          className="h-7 w-7 text-muted-text hover:text-primary-text"
                        >
                          <ChevronUp size={14} />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => moveOrder(role, "down")}
                          disabled={idx === roles.length - 1}
                          className="h-7 w-7 text-muted-text hover:text-primary-text"
                        >
                          <ChevronDown size={14} />
                        </Button>
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1 sm:gap-2">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => router.push(`/dashboard/careers/${role.id}`)}
                          className="h-8 w-8 p-0 text-muted-text hover:text-primary-text"
                        >
                          <Pencil size={14} />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setDeleteId(role.id)}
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
        title="Delete Role"
        message="This will permanently delete this career role. This action cannot be undone."
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
        loading={deleteLoading}
      />
    </div>
  );
}
