"use client";

import { useState } from "react";
import { LoaderCircle } from "lucide-react";
import { createClient } from "@/utils/supabase/client";
import { Button } from "@/components/ui/button";

export function LoginButton({ className = "" }: { className?: string }) {
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [pulse, setPulse] = useState(false);

  async function signIn() {
    setError("");
    setPulse(true);
    window.setTimeout(() => setPulse(false), 900);
    setLoading(true);
    try {
      const supabase = createClient();
      const { error: authError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      if (authError) throw authError;
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Login gagal.");
      setLoading(false);
    }
  }

  return (
    <div>
      <Button
        variant="outline"
        className={`h-11 w-full justify-center gap-3 rounded-lg px-4 font-medium shadow-sm transition-all active:scale-[0.99] disabled:cursor-wait ${pulse ? "login-aurora-pulse" : ""} ${className}`}
        disabled={loading}
        onClick={signIn}
        type="button"
      >
        {loading ? (
          <LoaderCircle
            className="animate-spin text-emerald-700"
            size={18}
            strokeWidth={1.75}
          />
        ) : (
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-zinc-50 text-sm font-bold text-blue-600 ring-1 ring-zinc-200">
            G
          </span>
        )}
        {loading ? "Menghubungkan ke Google..." : "Lanjutkan dengan Google"}
      </Button>
      {error && (
        <p className="mt-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
