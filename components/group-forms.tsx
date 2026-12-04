"use client";

import { useState } from "react";
import { useActionState } from "react";
import { ArrowRight, Plus, X } from "lucide-react";
import { createGroup, joinGroupByCode } from "@/app/actions/group";
import { ActionFeedback } from "@/components/action-feedback";
import { useConfirmationSubmit } from "@/components/confirmation-submit";
import { initialActionState } from "@/lib/action-state";

type ModalMode = "create" | "join" | null;

export function GroupForms() {
  const [mode, setMode] = useState<ModalMode>(null);
  const confirmCreate = useConfirmationSubmit({
    title: "Buat grup patungan?",
    text: "Grup baru akan dibuat dan Anda menjadi admin grup.",
    confirmButtonText: "Ya, buat grup",
  });
  const confirmJoin = useConfirmationSubmit({
    title: "Gabung ke grup?",
    text: "Akun Anda akan ditambahkan sebagai anggota grup.",
    confirmButtonText: "Ya, gabung",
  });
  const [createState, createAction, creating] = useActionState(
    createGroup,
    initialActionState,
  );
  const [joinState, joinAction, joining] = useActionState(
    joinGroupByCode,
    initialActionState,
  );

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <button
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-3.5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-amber-900/10 transition hover:from-amber-600 hover:to-orange-600"
          onClick={() => setMode("create")}
          type="button"
        >
          <Plus size={15} /> Buat grup
        </button>
        <button
          className="inline-flex items-center gap-2 rounded-xl border border-amber-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-amber-800 transition hover:bg-amber-50"
          onClick={() => setMode("join")}
          type="button"
        >
          <ArrowRight size={15} /> Gabung dengan kode
        </button>
      </div>
      {mode && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/30 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setMode(null);
          }}
        >
          <section
            aria-labelledby="group-modal-title"
            aria-modal="true"
            className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-6 shadow-xl"
            role="dialog"
          >
            <div className="mb-5 flex items-start justify-between">
              <div>
                <h2 className="text-lg font-semibold" id="group-modal-title">
                  {mode === "create" ? "Buat grup patungan" : "Gabung ke grup"}
                </h2>
                <p className="mt-1 text-sm text-zinc-500">
                  {mode === "create"
                    ? "Undang anggota setelah grup dibuat."
                    : "Masukkan kode undangan dari admin grup."}
                </p>
              </div>
              <button
                aria-label="Tutup"
                className="rounded-md p-1.5 text-zinc-500 hover:bg-zinc-100"
                onClick={() => setMode(null)}
                type="button"
              >
                <X size={18} />
              </button>
            </div>
            {mode === "create" ? (
              <form action={createAction} className="space-y-4" onSubmit={confirmCreate}>
                <label className="block text-sm font-medium text-zinc-700">
                  Nama grup
                  <input
                    className="mt-1.5 w-full rounded-lg border border-zinc-200 px-3 py-2.5 text-zinc-900"
                    maxLength={80}
                    minLength={2}
                    name="name"
                    placeholder="Contoh: Akhir pekan di Bandung"
                    required
                  />
                </label>
                <label className="block text-sm font-medium text-zinc-700">
                  Catatan <span className="font-normal text-zinc-400">(opsional)</span>
                  <input
                    className="mt-1.5 w-full rounded-lg border border-zinc-200 px-3 py-2.5 text-zinc-900"
                    maxLength={240}
                    name="description"
                    placeholder="Keterangan singkat grup"
                  />
                </label>
                <button
                  className="w-full rounded-lg bg-zinc-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-zinc-700"
                  disabled={creating}
                  type="submit"
                >
                  {creating ? "Membuat grup..." : "Buat grup"}
                </button>
                <ActionFeedback state={createState} />
              </form>
            ) : (
              <form action={joinAction} className="space-y-4" onSubmit={confirmJoin}>
                <label className="block text-sm font-medium text-zinc-700">
                  Kode undangan
                  <input
                    autoCapitalize="characters"
                    className="mt-1.5 w-full rounded-lg border border-zinc-200 px-3 py-2.5 font-mono uppercase tracking-widest text-zinc-900"
                    maxLength={6}
                    minLength={6}
                    name="inviteCode"
                    placeholder="6 KARAKTER"
                    required
                  />
                </label>
                <button
                  className="w-full rounded-lg bg-zinc-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-zinc-700"
                  disabled={joining}
                  type="submit"
                >
                  {joining ? "Bergabung..." : "Gabung grup"}
                </button>
                <ActionFeedback state={joinState} />
              </form>
            )}
          </section>
        </div>
      )}
    </>
  );
}
