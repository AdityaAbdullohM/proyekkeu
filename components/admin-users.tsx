"use client";

import { Search, UsersRound, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useActionState } from "react";
import Swal from "sweetalert2";
import { setUserRole, setUserStatus } from "@/app/actions/admin";
import { initialActionState } from "@/lib/action-state";

export type AdminUser = {
  id: string;
  name: string | null;
  email: string;
  registeredAt: string;
  transactionCount: number;
  groupCount: number;
  role: "USER" | "ADMIN";
  isActive: boolean;
};

export function AdminUsers({ users }: { users: AdminUser[] }) {
  const [query, setQuery] = useState("");
  const [statusState, statusAction, changingStatus] = useActionState(setUserStatus, initialActionState);
  const [roleState, roleAction, changingRole] = useActionState(setUserRole, initialActionState);
  const handledStatus = useRef<string | null>(null);
  const handledRole = useRef<string | null>(null);

  useEffect(() => {
    const message = statusState.success ?? statusState.error;
    if (!message || handledStatus.current === message) return;
    handledStatus.current = message;
    void Swal.fire({ title: statusState.success ? "Status diperbarui" : "Gagal", text: message, icon: statusState.success ? "success" : "error" });
  }, [statusState]);

  useEffect(() => {
    const message = roleState.success ?? roleState.error;
    if (!message || handledRole.current === message) return;
    handledRole.current = message;
    void Swal.fire({ title: roleState.success ? "Peran diperbarui" : "Gagal", text: message, icon: roleState.success ? "success" : "error" });
  }, [roleState]);

  async function confirmStatusChange(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (event.currentTarget.dataset.confirmed === "true") {
      delete event.currentTarget.dataset.confirmed;
      return;
    }
    const input = event.currentTarget.elements.namedItem("isActive") as HTMLInputElement;
    const activate = input.value === "true";
    const result = await Swal.fire({
      title: activate ? "Aktifkan pengguna?" : "Nonaktifkan pengguna?",
      text: activate
        ? "Pengguna kembali dapat mengakses aplikasi."
        : "Pengguna tidak akan dapat mengakses aplikasi.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: activate ? "Ya, aktifkan" : "Ya, nonaktifkan",
      cancelButtonText: "Batal",
      reverseButtons: true,
      focusCancel: true,
    });
    if (result.isConfirmed) {
      event.currentTarget.dataset.confirmed = "true";
      event.currentTarget.requestSubmit();
    }
  }

  async function confirmRoleChange(event: ChangeEvent<HTMLSelectElement>) {
    const select = event.currentTarget;
    const previousRole = select.form?.querySelector<HTMLInputElement>('input[name="currentRole"]')?.value;
    const roleLabel = select.value === "ADMIN" ? "Admin" : "Pengguna";
    const result = await Swal.fire({
      title: "Ubah peran pengguna?",
      text: `Peran pengguna akan diubah menjadi ${roleLabel}.`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Ya, ubah",
      cancelButtonText: "Batal",
      reverseButtons: true,
      focusCancel: true,
    });
    if (!result.isConfirmed) {
      select.value = previousRole ?? "USER";
      return;
    }
    select.form?.requestSubmit();
  }
  const filteredUsers = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase("id-ID");
    if (!normalizedQuery) return users;

    return users.filter((user) =>
      `${user.name ?? ""} ${user.email}`
        .toLocaleLowerCase("id-ID")
        .includes(normalizedQuery),
    );
  }, [query, users]);

  return (
    <section className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-card">
      <div className="flex flex-col gap-4 border-b border-zinc-100 p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <h2 className="font-semibold text-zinc-950">Daftar pengguna</h2>
          <p className="mt-1 text-sm text-zinc-500">
            Informasi akun dan aktivitas yang tercatat.
          </p>
        </div>

        <label className="relative block w-full sm:max-w-xs">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400"
            size={17}
          />
          <input
            aria-label="Cari nama atau email pengguna"
            className="w-full rounded-xl border border-zinc-200 bg-zinc-50 py-2.5 pl-10 pr-10 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-100"
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Cari nama atau email..."
            type="search"
            value={query}
          />
          {query && (
            <button
              aria-label="Hapus pencarian"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 transition hover:text-zinc-700"
              onClick={() => setQuery("")}
              type="button"
            >
              <X size={16} />
            </button>
          )}
        </label>
      </div>

      <div className="flex items-center justify-between px-5 py-3 text-xs text-zinc-500 sm:px-6">
        <span>
          Menampilkan{" "}
          <span className="font-semibold text-zinc-800">
            {filteredUsers.length}
          </span>{" "}
          dari {users.length} pengguna
        </span>
        <span className="hidden items-center gap-1.5 sm:inline-flex">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          Data akun
        </span>
      </div>

      {filteredUsers.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] text-left text-sm">
            <thead className="bg-zinc-50 text-xs font-medium uppercase tracking-wide text-zinc-500">
              <tr>
                <th className="px-6 py-3.5">Pengguna</th>
                <th className="px-6 py-3.5">Tanggal bergabung</th>
                <th className="px-6 py-3.5 text-right">Transaksi</th>
                <th className="px-6 py-3.5 text-right">Grup</th>
                <th className="px-6 py-3.5">Peran</th>
                <th className="px-6 py-3.5 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {filteredUsers.map((user) => {
                const initials = (user.name || user.email)
                  .split(/[\s@._-]+/)
                  .filter(Boolean)
                  .slice(0, 2)
                  .map((part) => part[0])
                  .join("")
                  .toUpperCase();
                return (
                  <tr
                    className="transition-colors hover:bg-zinc-50/80"
                    key={user.id}
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-100">
                          {initials}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-medium text-zinc-900">
                            {user.name || "Nama belum diatur"}
                          </p>
                          <p className="mt-0.5 truncate text-xs text-zinc-500">
                            {user.email}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-zinc-600">
                      {user.registeredAt}
                    </td>
                    <td className="px-6 py-4 text-right tabular-nums text-zinc-700">
                      {user.transactionCount}
                    </td>
                    <td className="px-6 py-4 text-right tabular-nums text-zinc-700">
                      {user.groupCount}
                    </td>
                    <td className="px-6 py-4">
                      <form action={roleAction}>
                        <input type="hidden" name="userId" value={user.id} />
                        <input type="hidden" name="currentRole" value={user.role} />
                        <select
                          className="rounded-lg border border-zinc-200 bg-white px-2 py-1.5 text-xs text-zinc-700"
                          defaultValue={user.role}
                          disabled={changingRole}
                          name="role"
                          onChange={confirmRoleChange}
                        >
                          <option value="USER">Pengguna</option>
                          <option value="ADMIN">Admin</option>
                        </select>
                      </form>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <form action={statusAction} className="inline" onSubmit={confirmStatusChange}>
                        <input type="hidden" name="userId" value={user.id} />
                        <input type="hidden" name="isActive" value={user.isActive ? "false" : "true"} />
                        <button
                          className={`rounded-full px-3 py-1.5 text-xs font-medium ${
                            user.isActive
                              ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                              : "bg-rose-50 text-rose-700 hover:bg-rose-100"
                          }`}
                          disabled={changingStatus}
                          type="submit"
                        >
                          {user.isActive ? "Aktif" : "Nonaktif"}
                        </button>
                      </form>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="flex flex-col items-center px-6 py-14 text-center">
          <span className="mb-4 rounded-2xl bg-zinc-100 p-3 text-zinc-500">
            <UsersRound size={22} />
          </span>
          <h3 className="font-medium text-zinc-900">
            {users.length === 0
              ? "Belum ada pengguna"
              : "Pengguna tidak ditemukan"}
          </h3>
          <p className="mt-1 max-w-sm text-sm text-zinc-500">
            {users.length === 0
              ? "Akun yang mendaftar akan muncul di halaman ini."
              : "Coba kata kunci lain atau hapus pencarian."}
          </p>
        </div>
      )}
    </section>
  );
}
