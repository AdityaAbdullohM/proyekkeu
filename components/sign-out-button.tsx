"use client";

import { LogOut } from "lucide-react";
import { signOut } from "@/app/actions/auth";
import { useConfirmationSubmit } from "@/components/confirmation-submit";

export function SignOutButton() {
  const confirmSignOut = useConfirmationSubmit({
    title: "Keluar dari RuangSaldo?",
    text: "Anda perlu masuk kembali untuk mengakses akun.",
    confirmButtonText: "Ya, keluar",
  });

  return (
    <form action={signOut} onSubmit={confirmSignOut}>
      <button
        className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
        type="submit"
      >
        <LogOut size={15} />
        Keluar
      </button>
    </form>
  );
}
