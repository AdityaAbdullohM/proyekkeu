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
        aria-label="Keluar"
        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 p-0 text-sm font-semibold text-rose-700 transition hover:border-rose-300 hover:bg-rose-100 hover:text-rose-800 sm:h-auto sm:w-auto sm:gap-2 sm:px-3 sm:py-2"
        type="submit"
      >
        <LogOut size={15} />
        <span className="hidden sm:inline">Keluar</span>
      </button>
    </form>
  );
}
