import { WalletCards } from "lucide-react";
import { LoginButton } from "@/components/login-button";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-12">
      <section className="w-full max-w-md rounded-3xl border border-black/5 bg-white p-8 shadow-card sm:p-10">
        <div className="mb-9 flex h-12 w-12 items-center justify-center rounded-2xl bg-mint text-forest">
          <WalletCards size={24} />
        </div>
        <p className="mb-2 text-sm font-semibold uppercase tracking-[0.18em] text-forest">
          RuangSaldo
        </p>
        <h1 className="text-3xl font-bold tracking-tight">Atur uang bareng.</h1>
        <p className="mt-3 leading-6 text-slate-500">
          Catat transaksi pribadi dan selesaikan patungan tanpa hitung-hitungan
          yang rumit.
        </p>
        <div className="mt-8">
          <LoginButton />
        </div>
        {error && (
          <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
            Login tidak berhasil. Silakan coba lagi.
          </p>
        )}
        <p className="mt-7 text-center text-xs leading-5 text-slate-400">
          Dengan melanjutkan, Anda menyetujui penggunaan data akun untuk layanan
          ini.
        </p>
      </section>
    </main>
  );
}
