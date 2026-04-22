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

const PRESET_COLORS = ["#1E6BFF", "#5BC0EB", "#0F52BA"];

export default function NewTestimonialPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    name: "",
    role: "",
    location: "",
    specialty: "",
    quote: "",
    initials: "",
    color: "#1E6BFF",
    active: true,
  });

  const set = <K extends keyof typeof form>(key: K, value: typeof form[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const autoGenerateInitials = () => {
    const words = form.name.trim().split(/\s+/);
    if (words.length === 0) return;
    const first = words[0]?.[0] ?? "";
    const last = words[words.length - 1]?.[0] ?? "";
    set("initials", (first + last).toUpperCase());
  };

  const handleSubmit = async () => {
    if (!form.name || !form.role || !form.location || !form.specialty || !form.quote || !form.initials) {
      toast.error("Please fill in all required fields");
      return;
    }
    setLoading(true);
    const { error } = await supabaseAdmin.from("testimonials").insert({
      name: form.name,
      role: form.role,
      location: form.location,
      specialty: form.specialty,
      quote: form.quote,
      initials: form.initials.slice(0, 2),
      color: form.color,
      active: form.active,
    });

    if (error) {
      toast.error(error.message);
      setLoading(false);
    } else {
      toast.success("Testimonial created");
      router.push("/dashboard/testimonials");
    }
  };

  return (
    <div className="max-w-2xl w-full">
      <Button
        variant="ghost"
        onClick={() => router.push("/dashboard/testimonials")}
        className="mb-6 gap-2 text-muted-text hover:text-primary-text"
      >
        <ArrowLeft size={16} />
        Back to Testimonials
      </Button>

      <Card className="bg-surface border-[rgba(255,255,255,0.06)] rounded-2xl p-8 space-y-6">
        <div className="space-y-1.5">
          <Label className="text-muted-text text-sm">Name *</Label>
          <Input
            value={form.name}
            onChange={(e) => set("name", e.target.value)}
            placeholder="Dr. Jane Smith"
            disabled={loading}
            className="fremn-input"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label className="text-muted-text text-sm">Role *</Label>
            <Input
              value={form.role}
              onChange={(e) => set("role", e.target.value)}
              placeholder="Chief Medical Officer"
              disabled={loading}
              className="fremn-input"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-muted-text text-sm">Location *</Label>
            <Input
              value={form.location}
              onChange={(e) => set("location", e.target.value)}
              placeholder="Mumbai, India"
              disabled={loading}
              className="fremn-input"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label className="text-muted-text text-sm">Specialty *</Label>
          <Input
            value={form.specialty}
            onChange={(e) => set("specialty", e.target.value)}
            placeholder="Cardiology"
            disabled={loading}
            className="fremn-input"
          />
        </div>

        <div className="space-y-1.5">
          <Label className="text-muted-text text-sm">Quote *</Label>
          <Textarea
            value={form.quote}
            onChange={(e) => set("quote", e.target.value)}
            placeholder="The testimonial text..."
            disabled={loading}
            className="fremn-input resize-none"
            rows={4}
          />
        </div>

        <div className="space-y-1.5">
          <Label className="text-muted-text text-sm">Initials * (max 2 chars)</Label>
          <div className="flex gap-2">
            <Input
              value={form.initials}
              onChange={(e) => set("initials", e.target.value.slice(0, 2).toUpperCase())}
              placeholder="JS"
              maxLength={2}
              disabled={loading}
              className="fremn-input w-24"
            />
            <Button
              type="button"
              variant="ghost"
              onClick={autoGenerateInitials}
              disabled={loading || !form.name}
              className="bg-[rgba(255,255,255,0.04)] border border-[rgba(255,255,255,0.07)] text-muted-text hover:text-primary-text"
            >
              Auto-generate
            </Button>
          </div>
        </div>

        <div className="space-y-2">
          <Label className="text-muted-text text-sm">Color</Label>
          <div className="flex items-center gap-3">
            {PRESET_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => set("color", c)}
                className={`w-8 h-8 rounded-full transition-all ${
                  form.color === c
                    ? "border-2 border-white ring-2 ring-white/30"
                    : "border-2 border-transparent opacity-60 hover:opacity-100"
                }`}
                style={{ backgroundColor: c }}
              />
            ))}
            <Input
              value={form.color}
              onChange={(e) => set("color", e.target.value)}
              placeholder="#1E6BFF"
              disabled={loading}
              className="fremn-input w-32 text-sm font-mono"
            />
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Switch
            checked={form.active}
            onCheckedChange={(v) => set("active", v)}
            disabled={loading}
          />
          <Label className="text-muted-text text-sm">Active</Label>
        </div>

        <Button
          type="button"
          onClick={handleSubmit}
          disabled={loading}
          className="bg-gradient-to-br from-blue to-blue-dark text-white rounded-xl"
        >
          {loading && <Loader2 className="animate-spin w-4 h-4 mr-2" />}
          Create Testimonial
        </Button>
      </Card>
    </div>
  );
}
