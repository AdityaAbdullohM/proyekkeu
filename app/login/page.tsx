import Link from "next/link";
import { ArrowDownLeft, UsersRound, WalletCards } from "lucide-react";
import { LoginButton } from "@/components/login-button";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <main className="flex min-h-screen items-center justify-center bg-transparent px-4 py-6 sm:px-8 sm:py-10">
      <div className="motion-in grid w-full max-w-[1000px] overflow-hidden rounded-2xl border border-zinc-200/80 bg-white shadow-[0_24px_80px_-48px_rgba(24,50,35,0.28)] lg:min-h-[580px] lg:grid-cols-[1.05fr_0.95fr]">
        <section className="motion-in motion-delay-1 flex flex-col justify-between bg-[#f0f5f0] p-7 text-zinc-900 sm:p-10 md:p-12">
          <Link
            aria-label="RuangSaldo beranda"
            className="relative inline-flex w-fit items-center gap-3"
            href="/"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-800 text-white">
              <WalletCards size={20} strokeWidth={1.8} />
            </span>
            <span className="text-base font-semibold tracking-tight text-zinc-900">
              RuangSaldo
            </span>
          </Link>

          <div className="my-10 lg:my-auto lg:py-16">
            <p className="text-sm font-medium text-emerald-800">Catatan keuangan</p>
            <h1 className="mt-4 max-w-md text-3xl font-semibold leading-tight tracking-tight text-zinc-950 sm:text-[2.65rem]">
              Uang pribadi dan patungan, tercatat di satu tempat.
            </h1>
            <p className="mt-4 max-w-sm text-sm leading-6 text-zinc-600">
              Catat transaksi harian dan bagi biaya grup dengan jelas.
            </p>

            <ul className="mt-8 grid gap-3 border-t border-emerald-900/10 pt-5 text-sm text-zinc-700 sm:grid-cols-2">
              <li className="flex items-center gap-2.5"><ArrowDownLeft className="text-emerald-800" size={17} /> Transaksi pribadi</li>
              <li className="flex items-center gap-2.5"><UsersRound className="text-emerald-800" size={17} /> Pengeluaran bersama</li>
            </ul>
          </div>
        </section>

        <section className="motion-in motion-delay-2 flex items-center bg-white p-7 sm:p-10 md:p-14">
          <div className="mx-auto w-full max-w-[360px]">
            <p className="text-sm font-medium text-emerald-800">Masuk</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-zinc-950">
              Masuk ke akunmu
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-zinc-500">
              Gunakan akun Google untuk membuka catatan keuanganmu.
            </p>

            <div className="mt-7">
              <LoginButton />
            </div>

            {error && (
              <p
                className="mt-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700"
                role="alert"
              >
                Login tidak berhasil. Periksa koneksi atau coba lagi.
              </p>
            )}

            <p className="mt-5 text-xs leading-relaxed text-zinc-500">
              Kata sandi dikelola oleh Google dan tidak dibagikan ke RuangSaldo.
            </p>
            <p className="mt-5 text-xs leading-relaxed text-zinc-500">
              Dengan masuk, kamu menyetujui{" "}
              <Link
                className="text-zinc-600 underline-offset-4 hover:underline"
                href="/terms"
              >
                Ketentuan
              </Link>{" "}
              dan{" "}
              <Link
                className="text-zinc-600 underline-offset-4 hover:underline"
                href="/privacy"
              >
                Privasi
              </Link>
              .
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
