"use client";

import { useState } from "react";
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
        className="flex w-full items-center justify-center gap-3 rounded-xl bg-ink px-5 py-3.5 font-semibold text-white transition hover:bg-forest disabled:opacity-70"
        disabled={loading}
        onClick={signIn}
        type="button"
      >
        <span className="rounded-full bg-white px-2 py-0.5 text-sm font-bold text-ink">
          G
        </span>
        {loading ? "Menghubungkan..." : "Login with Google"}
      </button>
      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
    </div>
  );
}
