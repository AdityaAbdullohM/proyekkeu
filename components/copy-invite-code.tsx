"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

export function CopyInviteCode({ code }: { code: string }) {
  const [status, setStatus] = useState<"idle" | "copied" | "error">("idle");

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(code);
      setStatus("copied");
      window.setTimeout(() => setStatus("idle"), 1800);
    } catch {
      setStatus("error");
    }
  }

  return (
    <button
      aria-live="polite"
      className="inline-flex items-center gap-2 rounded-md border border-zinc-200 bg-white px-2.5 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
      onClick={copyCode}
      type="button"
    >
      {status === "copied" ? <Check size={15} /> : <Copy size={15} />}
      {status === "copied"
        ? "Tersalin"
        : status === "error"
          ? "Gagal menyalin"
          : "Salin kode"}
    </button>
  );
}
