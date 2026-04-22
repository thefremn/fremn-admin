"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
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
    <div className="min-h-screen bg-bg flex items-center justify-center relative">
      <div className="glow" />

      <div className="relative z-10 w-full max-w-md px-4">
        <div className="text-center mb-8">
          <h1 className="font-display text-3xl font-bold bg-gradient-to-r from-blue to-cyan bg-clip-text text-transparent">
            FREMN
          </h1>
          <p className="text-muted-text text-sm mt-1">Content Management System</p>
        </div>

        <Card className="bg-surface border border-[rgba(255,255,255,0.06)] rounded-2xl p-8">
          <h2 className="font-display text-xl text-primary-text mb-6">Sign in to continue</h2>

          {error && (
            <div className="mb-4 px-4 py-3 rounded-xl border border-[rgba(248,113,113,0.3)] bg-[rgba(248,113,113,0.08)] text-danger text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-muted-text text-sm">Email</Label>
              <Input
                type="email"
                placeholder="team@fremn.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={loading}
                className="fremn-input"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-muted-text text-sm">Password</Label>
              <Input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={loading}
                onKeyDown={(e) => e.key === "Enter" && handleSubmit(e as unknown as FormEvent)}
                className="fremn-input"
              />
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-br from-blue to-blue-dark text-white rounded-xl mt-2"
            >
              {loading && <Loader2 className="animate-spin w-4 h-4 mr-2" />}
              Sign In
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
