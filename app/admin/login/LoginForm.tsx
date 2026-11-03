"use client";

import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Eye, EyeOff, Lock } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button, fontDisplay, fontMono, fontSans, inputCls } from "../_components/ui";

/** Only allow redirects back into the admin area (prevents open redirects). */
function safeNext(next: string | null): string {
  if (!next || !next.startsWith("/admin") || next.startsWith("//") || next.includes("\\")) {
    return "/admin";
  }
  return next.startsWith("/admin/login") ? "/admin" : next;
}

export default function LoginForm() {
  const searchParams = useSearchParams();
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!password) {
      setError("Please enter your password.");
      return;
    }
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data: { error?: string } = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Sign in failed.");
      // Full navigation so the proxy sees the new session cookie.
      window.location.assign(safeNext(searchParams.get("next")));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign in failed.");
      setLoading(false);
    }
  }

  return (
    <div className="relative flex min-h-dvh items-center justify-center bg-black px-5 text-white">
      <div
        className="pointer-events-none fixed inset-0 bg-repeat opacity-[0.04]"
        style={{ backgroundImage: "url('/assets/noise.png')", backgroundSize: "200px 200px" }}
        aria-hidden
      />
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 60% 45% at 50% 30%, rgba(255,255,255,0.06) 0%, transparent 70%)",
        }}
        aria-hidden
      />

      <div className="relative w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <Image src="/logo/logo-v2.png" alt="Devsomeware" width={48} height={48} priority />
          <p className={cn(fontMono, "mt-6 text-[10px] tracking-[0.25em] text-white/40 uppercase")}>
            Devsomeware
          </p>
          <h1 className={cn(fontDisplay, "mt-2 text-3xl font-bold")}>Admin Dashboard</h1>
          <p className={cn(fontSans, "mt-2 text-sm text-white/45")}>
            Sign in to manage leads and hiring.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-6"
        >
          <label className="flex flex-col gap-1.5">
            <span className={cn(fontMono, "text-xs tracking-wide text-white/50")}>Password</span>
            <div className="relative">
              <Lock
                className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-white/30"
                aria-hidden
              />
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                autoComplete="current-password"
                autoFocus
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={cn(inputCls, "pr-11 pl-11")}
                placeholder="••••••••"
                aria-invalid={Boolean(error)}
                aria-describedby={error ? "login-error" : undefined}
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                className="absolute top-1/2 right-3 -translate-y-1/2 rounded-lg p-1.5 text-white/40 hover:text-white"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          </label>

          {error && (
            <p id="login-error" role="alert" className={cn(fontMono, "mt-3 text-sm text-red-400")}>
              {error}
            </p>
          )}

          <Button type="submit" variant="primary" loading={loading} className="mt-5 h-12 w-full">
            {loading ? "Signing in…" : "Sign in →"}
          </Button>
        </form>
      </div>
    </div>
  );
}
