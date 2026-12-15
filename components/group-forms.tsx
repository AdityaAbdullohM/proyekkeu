"use client";

import { useState } from "react";
import { useActionState } from "react";
import { ArrowRight, Plus, X } from "lucide-react";
import { createGroup, joinGroupByCode } from "@/app/actions/group";
import { ActionFeedback } from "@/components/action-feedback";
import { Modal } from "@/components/modal";
import { Button } from "@/components/ui/button";
import { initialActionState } from "@/lib/action-state";

type ModalMode = "create" | "join" | null;

export function GroupForms() {
  const [mode, setMode] = useState<ModalMode>(null);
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
        <Button
          className="h-10 rounded-xl bg-gradient-to-r from-indigo-700 to-violet-600 px-3.5 font-semibold text-white shadow-sm shadow-indigo-900/15 transition hover:-translate-y-0.5 hover:from-indigo-800 hover:to-violet-700"
          onClick={() => setMode("create")}
          type="button"
        >
          <Plus size={15} /> Buat grup
        </Button>
        <Button
          variant="outline"
          className="h-10 rounded-xl border-indigo-200 bg-white/80 px-3.5 font-semibold text-indigo-800 shadow-sm transition hover:bg-indigo-50"
          onClick={() => setMode("join")}
          type="button"
        >
          <ArrowRight size={15} /> Gabung dengan kode
        </Button>
      </div>
      {mode && (
        <Modal title={mode === "create" ? "Buat grup patungan" : "Gabung ke grup"} onClose={() => setMode(null)} size="sm">
            <div className="mb-5 flex items-start justify-between">
              <div>
                <h2 className="text-lg font-semibold">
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
              <form action={createAction} className="space-y-4">
                <label className="block text-sm font-medium text-zinc-700">
                  Nama grup
                  <input
                    className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-zinc-900 shadow-sm"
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
                    className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2.5 text-zinc-900 shadow-sm"
                    maxLength={240}
                    name="description"
                    placeholder="Keterangan singkat grup"
                  />
                </label>
                <button
                  className="h-11 w-full rounded-xl bg-gradient-to-r from-indigo-700 to-violet-600 px-4 text-sm font-semibold text-white shadow-sm transition hover:from-indigo-800 hover:to-violet-700"
                  disabled={creating}
                  type="submit"
                >
                  {creating ? "Membuat grup..." : "Buat grup"}
                </button>
                <ActionFeedback state={createState} />
              </form>
            ) : (
              <form action={joinAction} className="space-y-4">
                <label className="block text-sm font-medium text-zinc-700">
                  Kode undangan
                  <input
                    autoCapitalize="characters"
                    className="mt-1.5 w-full rounded-xl border border-indigo-200 bg-indigo-50/40 px-3 py-3 text-center font-mono font-semibold uppercase tracking-[0.3em] text-indigo-950 shadow-sm"
                    maxLength={6}
                    minLength={6}
                    name="inviteCode"
                    placeholder="6 KARAKTER"
                    required
                  />
                </label>
                <button
                  className="h-11 w-full rounded-xl bg-gradient-to-r from-indigo-700 to-violet-600 px-4 text-sm font-semibold text-white shadow-sm transition hover:from-indigo-800 hover:to-violet-700"
                  disabled={joining}
                  type="submit"
                >
                  {joining ? "Bergabung..." : "Gabung grup"}
                </button>
                <ActionFeedback state={joinState} />
              </form>
            )}
        </Modal>
      )}
    </>
  );
}
