"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CrmButton } from "@/components/ui/crm-button";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";
import { supabase } from "@/lib/supabase";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setError(error.message);
      setLoading(false);
    } else {
      router.push("/dashboard");
    }
  };

  return (
    <div className="min-h-screen bg-canvas flex items-center justify-center relative">
      <ThemeSwitcher className="absolute right-4 top-4 z-20" />
      <div className="relative z-10 w-full max-w-md px-4">
        <div className="text-center mb-8">
          <h1 className="font-sans text-[48px] font-[600] leading-[54px] tracking-[-2px] text-ink-soft">
            FREMN
          </h1>
          <p className="font-sans text-[15px] font-[350] leading-[22px] tracking-[-0.15px] text-ink-muted mt-1">
            Content Management System
          </p>
        </div>

        <Card className="bg-canvas border border-hairline rounded-md p-8">
          <h2 className="font-sans text-[32px] font-[600] leading-[38px] tracking-[-1px] text-ink-soft mb-6">
            Sign in to continue
          </h2>

          {error && (
            <div className="mb-4 px-4 py-3 rounded-md border border-hairline bg-surface-track text-ink-soft text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label className="font-sans text-[14px] font-[350] leading-[20px] tracking-[-0.1px] text-ink-muted uppercase tracking-wider">
                Email
              </Label>
              <Input
                type="email"
                placeholder="team@fremn.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={loading}
              />
            </div>

            <div className="space-y-1.5">
              <Label className="font-sans text-[14px] font-[350] leading-[20px] tracking-[-0.1px] text-ink-muted uppercase tracking-wider">
                Password
              </Label>
              <Input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={loading}
                onKeyDown={(e) => e.key === "Enter" && handleSubmit(e as unknown as FormEvent)}
              />
            </div>

            <CrmButton
              type="submit"
              variant="pill-dark"
              disabled={loading}
              className="w-full mt-2"
            >
              {loading && <Loader2 className="animate-spin w-4 h-4 mr-2" />}
              Sign In
            </CrmButton>
          </form>
        </Card>
      </div>
    </div>
  );
}
