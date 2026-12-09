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
          className="h-10 rounded-lg bg-emerald-800 px-3.5 font-semibold text-white hover:bg-emerald-900"
          onClick={() => setMode("create")}
          type="button"
        >
          <Plus size={15} /> Buat grup
        </Button>
        <Button
          variant="outline"
          className="h-10 rounded-lg border-zinc-200 px-3.5 font-semibold text-zinc-700 hover:bg-zinc-50"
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
                  className="h-10 w-full rounded-lg bg-emerald-800 px-4 text-sm font-semibold text-white hover:bg-emerald-900"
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
                    className="mt-1.5 w-full rounded-lg border border-zinc-200 px-3 py-2.5 font-mono uppercase tracking-widest text-zinc-900"
                    maxLength={6}
                    minLength={6}
                    name="inviteCode"
                    placeholder="6 KARAKTER"
                    required
                  />
                </label>
                <button
                  className="h-10 w-full rounded-lg bg-emerald-800 px-4 text-sm font-semibold text-white hover:bg-emerald-900"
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
