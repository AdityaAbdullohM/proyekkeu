import Link from "next/link";
import { Check, WalletCards } from "lucide-react";
import { LoginButton } from "@/components/login-button";
import { Button } from "@/components/ui/button";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <main className="flex min-h-screen items-center justify-center bg-zinc-50 px-4 py-6 sm:px-8 sm:py-10">
      <div className="motion-in grid w-full max-w-[960px] overflow-hidden rounded-2xl border border-zinc-200/80 bg-white shadow-sm lg:min-h-[560px] lg:grid-cols-2">
        <section className="motion-in motion-delay-1 relative flex flex-col justify-between overflow-hidden bg-gradient-to-br from-emerald-800 to-emerald-950 p-8 text-white sm:p-10 md:p-12">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-[0.07]"
            style={{
              backgroundImage:
                "linear-gradient(rgba(255,255,255,.55) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.55) 1px, transparent 1px)",
              backgroundSize: "32px 32px",
            }}
          />

          <Link
            aria-label="RuangSaldo beranda"
            className="relative inline-flex w-fit items-center gap-3"
            href="/"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/10">
              <WalletCards size={21} strokeWidth={1.75} />
            </span>
            <span className="text-base font-semibold tracking-tight">
              RuangSaldo
            </span>
          </Link>

          <div className="relative my-12 lg:my-auto lg:py-16">
            <h1 className="max-w-md text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              Atur uang bareng, tanpa ribet.
            </h1>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-emerald-100/80">
              Catat transaksi pribadi dan bagi biaya bersama dengan lebih jelas
              dalam satu tempat.
            </p>

            <div className="mt-9 max-w-sm rounded-xl border border-white/10 bg-white/[0.06] p-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs text-emerald-100/70">
                    Patungan makan malam
                  </p>
                  <p className="mt-2 text-xl font-semibold tabular-nums text-white">
                    Rp 125.000
                  </p>
                  <p className="mt-1 text-xs text-emerald-100/70">
                    Penyelesaian terakhir
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/15 px-2.5 py-1 text-xs font-medium text-emerald-100">
                  <Check size={13} strokeWidth={1.75} />
                  Lunas
                </span>
              </div>
            </div>
          </div>
        </section>

        <section className="motion-in motion-delay-2 flex items-center bg-white p-10 md:p-12">
          <div className="mx-auto w-full max-w-[340px]">
            <p className="text-xs font-medium uppercase tracking-wider text-emerald-700">
              MASUK KE AKUN
            </p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight text-zinc-900">
              Selamat datang kembali
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-zinc-500">
              Masuk dengan Google untuk mengelola transaksi pribadi dan grup
              patungan.
            </p>
            
            <div className="mt-8">
              <LoginButton  />
            </div>

            {error && (
              <p
                className="mt-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700"
                role="alert"
              >
                Login tidak berhasil. Periksa koneksi atau coba lagi.
              </p>
            )}

            <p className="mt-6 text-xs leading-relaxed text-zinc-400">
              Login menggunakan Google. Kata sandi Anda tidak dibagikan ke
              RuangSaldo.
            </p>
            <p className="mt-5 text-xs leading-relaxed text-zinc-500">
              Dengan melanjutkan, Anda menyetujui{" "}
              <Link
                className="text-zinc-600 underline-offset-4 hover:underline"
                href="/terms"
              >
                Terms
              </Link>{" "}
              dan{" "}
              <Link
                className="text-zinc-600 underline-offset-4 hover:underline"
                href="/privacy"
              >
                Privacy
              </Link>
              .
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
