"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CrmButton } from "@/components/ui/crm-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabaseAdmin } from "@/lib/supabase";
import { toast } from "sonner";

export default function NewCareerPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [tagInput, setTagInput] = useState("");
  const [form, setForm] = useState({
    title: "",
    department: "",
    location: "Remote",
    type: "Full-time",
    tags: [] as string[],
    email_subject: "",
    active: true,
    display_order: 0,
  });

  const set = <K extends keyof typeof form>(key: K, value: typeof form[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const addTag = () => {
    const trimmed = tagInput.trim();
    if (trimmed && !form.tags.includes(trimmed)) {
      set("tags", [...form.tags, trimmed]);
    }
    setTagInput("");
  };

  const removeTag = (tag: string) =>
    set("tags", form.tags.filter((t) => t !== tag));

  const handleTagKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addTag();
    }
  };

  const handleSubmit = async () => {
    if (!form.title || !form.department || !form.location) {
      toast.error("Please fill in all required fields");
      return;
    }
    setLoading(true);
    const { error } = await supabaseAdmin.from("career_roles").insert({
      title: form.title,
      department: form.department,
      location: form.location,
      type: form.type,
      tags: form.tags,
      email_subject: form.email_subject || null,
      active: form.active,
      display_order: form.display_order,
      updated_at: new Date().toISOString(),
    });

    if (error) {
      toast.error(error.message);
      setLoading(false);
    } else {
      toast.success("Role created");
      router.push("/dashboard/careers");
    }
  };

  return (
    <div className="max-w-2xl w-full">
      <Button
        variant="ghost"
        onClick={() => router.push("/dashboard/careers")}
        className="mb-6 gap-2 text-muted-text hover:text-primary-text"
      >
        <ArrowLeft size={16} />
        Back to Careers
      </Button>

      <Card className="bg-surface border-[rgba(255,255,255,0.06)] rounded-2xl p-8 space-y-6">
        <div className="space-y-1.5">
          <Label className="text-muted-text text-sm">Title *</Label>
          <Input
            value={form.title}
            onChange={(e) => set("title", e.target.value)}
            placeholder="e.g. Frontend Engineer"
            disabled={loading}
            className="fremn-input"
          />
        </div>

        <div className="space-y-1.5">
          <Label className="text-muted-text text-sm">Department *</Label>
          <Input
            value={form.department}
            onChange={(e) => set("department", e.target.value)}
            placeholder="e.g. Engineering"
            disabled={loading}
            className="fremn-input"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label className="text-muted-text text-sm">Location *</Label>
            <Input
              value={form.location}
              onChange={(e) => set("location", e.target.value)}
              disabled={loading}
              className="fremn-input"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-muted-text text-sm">Type</Label>
            <Select value={form.type} onValueChange={(v) => set("type", v ?? "Full-time")} disabled={loading}>
              <SelectTrigger className="fremn-input">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-canvas border border-hairline">
                <SelectItem value="Full-time">Full-time</SelectItem>
                <SelectItem value="Part-time">Part-time</SelectItem>
                <SelectItem value="Contract">Contract</SelectItem>
                <SelectItem value="Internship">Internship</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label className="text-muted-text text-sm">Tags (press Enter or comma to add)</Label>
          <Input
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            onKeyDown={handleTagKeyDown}
            onBlur={addTag}
            placeholder="e.g. React, TypeScript"
            disabled={loading}
            className="fremn-input"
          />
          {form.tags.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-2">
              {form.tags.map((tag) => (
                <Badge
                  key={tag}
                  className="text-xs bg-[rgba(91,192,235,0.1)] text-cyan border border-[rgba(91,192,235,0.2)] gap-1.5"
                >
                  {tag}
                  <button onClick={() => removeTag(tag)} className="hover:text-white">
                    <X size={10} />
                  </button>
                </Badge>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-1.5">
          <Label className="text-muted-text text-sm">Email Subject</Label>
          <Input
            value={form.email_subject}
            onChange={(e) => set("email_subject", e.target.value)}
            placeholder="Application for [Role]"
            disabled={loading}
            className="fremn-input"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label className="text-muted-text text-sm">Display Order</Label>
            <Input
              type="number"
              value={form.display_order}
              onChange={(e) => set("display_order", Number(e.target.value))}
              disabled={loading}
              className="fremn-input"
            />
          </div>
          <div className="flex items-end gap-3 pb-0.5">
            <Switch
              checked={form.active}
              onCheckedChange={(v) => set("active", v)}
              disabled={loading}
            />
            <Label className="text-muted-text text-sm">Active</Label>
          </div>
        </div>

        <CrmButton
          type="button"
          onClick={handleSubmit}
          variant="pill-dark"
          disabled={loading}
          className="mt-2"
        >
          {loading && <Loader2 className="animate-spin w-4 h-4 mr-2" />}
          Create Role
        </CrmButton>
      </Card>
    </div>
  );
}
