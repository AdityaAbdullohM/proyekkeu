"use client";

import { useState } from "react";
import { LoaderCircle } from "lucide-react";
import { createClient } from "@/utils/supabase/client";

export function LoginButton() {
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function signIn() {
    setError("");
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
      <button
        className="flex h-11 w-full items-center justify-center gap-3 rounded-lg border border-zinc-300 bg-white px-4 text-sm font-medium text-zinc-800 shadow-sm transition-all hover:bg-zinc-50 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-60"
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
      </button>
      {error && (
        <p className="mt-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
