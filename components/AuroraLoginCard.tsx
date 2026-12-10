"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { gsap } from "gsap";
import { Eye, EyeOff, LoaderCircle, Mail } from "lucide-react";
import Link from "next/link";
import { AuroraBackground, type AuroraMode } from "@/components/AuroraBackground";
import { BrandLogo } from "@/components/brand-logo";
import { LoginButton } from "@/components/login-button";
import { createClient } from "@/utils/supabase/client";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function displayName(email: string) {
  const prefix = email.split("@")[0]?.replace(/[._-]+/g, " ").trim();
  if (!prefix) return "Aria";
  return prefix.replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function AuroraLoginCard({ authError }: { authError?: string }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);
  const [confirmationSent, setConfirmationSent] = useState(false);
  const [mode, setMode] = useState<AuroraMode>(authError ? "error" : "normal");
  const [message, setMessage] = useState(() => {
    if (authError === "confirmation") return "Tautan konfirmasi tidak valid atau sudah kedaluwarsa. Silakan daftar kembali.";
    if (authError === "profile") return "Akun berhasil dikonfirmasi, tetapi profil belum dapat disiapkan.";
    return authError ? "Proses masuk gagal. Silakan coba lagi." : "";
  });
  const [welcomeName, setWelcomeName] = useState("Aria");
  const cardRef = useRef<HTMLDivElement>(null);
  const backgroundRef = useRef<HTMLDivElement>(null);
  const welcomeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const card = cardRef.current;
    const background = backgroundRef.current;
    const welcome = welcomeRef.current;
    if (!card || !background) return;

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (mode === "normal") {
      gsap.killTweensOf(card);
      gsap.set(card, { clearProps: "x,scale,autoAlpha,filter" });
      if (!prefersReducedMotion) {
        gsap.fromTo(
          card,
          { autoAlpha: 0, y: 18, scale: 0.97 },
          { autoAlpha: 1, y: 0, scale: 1, duration: 0.75, ease: "power3.out" },
        );
      }
      if (welcome) gsap.set(welcome, { autoAlpha: 0, y: 16 });
      return;
    }

    if (mode === "loading") {
      gsap.killTweensOf(card);
      gsap.set(card, { clearProps: "x,scale,autoAlpha,filter" });
      return;
    }

    if (mode === "error") {
      if (prefersReducedMotion) return;
      gsap.killTweensOf(card);
      gsap.timeline()
        .fromTo(card, { x: -10 }, { x: 10, duration: 0.065, repeat: 5, yoyo: true, ease: "none" })
        .to(card, { x: 0, duration: 0.12, ease: "power2.out" });
      gsap.fromTo(
        background,
        { filter: "brightness(.62) saturate(.65) hue-rotate(285deg)" },
        { filter: "brightness(1) saturate(1.1) hue-rotate(0deg)", duration: 0.8, ease: "power2.out" },
      );
      return;
    }

    if (mode === "success") {
      if (prefersReducedMotion) {
        gsap.set(card, { autoAlpha: 0, scale: 0.95 });
        if (welcome) gsap.set(welcome, { autoAlpha: 1, y: 0 });
        return;
      }
      const timeline = gsap.timeline();
      timeline.to(card, { scale: 0.85, autoAlpha: 0, filter: "blur(16px)", duration: 0.65, ease: "power3.in" });
      timeline.to(background, { scale: 1.08, filter: "brightness(1.45) saturate(1.5)", duration: 1.1, ease: "power2.inOut" }, "<");
      if (welcome) {
        timeline.fromTo(
          welcome,
          { autoAlpha: 0, y: 22 },
          { autoAlpha: 1, y: 0, duration: 0.65, ease: "power3.out" },
          "-=0.12",
        );
      }
    }
  }, [mode]);

  function showError(text: string) {
    setMessage(text);
    setMode("error");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanEmail = email.trim();
    if (!EMAIL_PATTERN.test(cleanEmail)) {
      showError("Masukkan alamat email yang valid.");
      return;
    }
    if (password.length < 6) {
      showError("Kata sandi harus terdiri dari minimal 6 karakter.");
      return;
    }

    setMessage("");
    setMode("loading");
    try {
      const supabase = createClient();
      if (isSignUp) {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback`,
          },
        });
        if (error) throw error;

        if (data.session) {
          const syncResponse = await fetch("/auth/session", { method: "POST" });
          if (!syncResponse.ok) throw new Error("Akun Anda belum dapat disiapkan.");
          setWelcomeName(displayName(cleanEmail));
          setMode("success");
        } else {
          setConfirmationSent(true);
          setMode("normal");
        }
        return;
      }

      const { error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });
      if (error) throw error;

      const syncResponse = await fetch("/auth/session", { method: "POST" });
      if (!syncResponse.ok) throw new Error("Akun Anda belum dapat disiapkan.");

      setWelcomeName(displayName(cleanEmail));
      setMode("success");
    } catch {
      showError(isSignUp ? "Akun tidak dapat dibuat. Periksa data Anda lalu coba lagi." : "Email atau kata sandi salah. Silakan coba lagi.");
    }
  }

  function resetExperience() {
    setEmail("");
    setPassword("");
    setMessage("");
    setShowPassword(false);
    setIsSignUp(false);
    setConfirmationSent(false);
    setWelcomeName("Aria");
    gsap.killTweensOf([cardRef.current, backgroundRef.current, welcomeRef.current]);
    gsap.set(backgroundRef.current, { clearProps: "scale,filter" });
    setMode("normal");
  }

  function clearError() {
    if (mode === "error") {
      setMessage("");
      setMode("normal");
    }
  }

  function switchAuthMode() {
    setIsSignUp((current) => !current);
    setConfirmationSent(false);
    setMessage("");
    setPassword("");
    if (mode === "error") setMode("normal");
  }

  return (
    <main className={`aurora-login relative isolate grid min-h-screen place-items-center overflow-hidden bg-[#040711] text-slate-50 aurora-login-${mode}`}>
      <AuroraBackground mode={mode} rootRef={backgroundRef} />

      <div className="aurora-content">
        <section
          aria-labelledby="login-heading"
          className="aurora-login-card relative w-full max-w-[390px] overflow-hidden rounded-[1.65rem] border border-white/15 bg-slate-900/40 p-8 shadow-2xl backdrop-blur-xl"
          ref={cardRef}
        >
          {confirmationSent ? (
            <div className="aurora-confirmation">
              <div className="aurora-card-icon"><Mail size={18} strokeWidth={1.7} /></div>
              <h1 id="login-heading">Periksa email Anda</h1>
              <p className="aurora-card-subtitle">
                Tautan konfirmasi telah dikirim ke <strong>{email}</strong>. Buka tautan tersebut untuk memverifikasi akun dan menyelesaikan pendaftaran.
              </p>
              <button className="aurora-mode-toggle" onClick={switchAuthMode} type="button">
                Kembali ke halaman masuk
              </button>
            </div>
          ) : (
            <>
          <BrandLogo className="aurora-brand-logo" />
          <h1 id="login-heading">{isSignUp ? "Buat akun Anda" : "Selamat datang kembali"}</h1>
          <p className="aurora-card-subtitle">{isSignUp ? "Mulai perjalanan Anda bersama RuangSaldo" : "Masuk ke akun Anda"}</p>

          <form className="aurora-form" noValidate onSubmit={handleSubmit}>
            <label className="aurora-label" htmlFor="aurora-email">Alamat email</label>
            <input
              autoComplete="email"
              className="aurora-input"
              id="aurora-email"
              name="email"
              onChange={(event) => { setEmail(event.target.value); clearError(); }}
              placeholder="aria@example.com"
              required
              type="email"
              value={email}
            />

            <div className="aurora-password-label">
              <label className="aurora-label" htmlFor="aurora-password">Kata sandi</label>
            </div>
            <div className="aurora-password-wrap">
              <input
                autoComplete={isSignUp ? "new-password" : "current-password"}
                className="aurora-input aurora-password-input"
                id="aurora-password"
                minLength={6}
                name="password"
                onChange={(event) => { setPassword(event.target.value); clearError(); }}
                placeholder={"\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022"}
                required
                type={showPassword ? "text" : "password"}
                value={password}
              />
              <button
                aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                className="aurora-password-toggle"
                onClick={() => setShowPassword((visible) => !visible)}
                type="button"
              >
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>

            <div aria-live="assertive" className="aurora-error-slot">
              {message && <p className="aurora-error-message">{message}</p>}
            </div>

            <button className="aurora-submit" disabled={mode === "loading"} type="submit">
              {mode === "loading" ? <LoaderCircle className="aurora-spinner" size={17} /> : null}
              <span>{mode === "loading" ? (isSignUp ? "Membuat akun..." : "Sedang masuk...") : (isSignUp ? "Buat akun" : "Masuk")}</span>
              {mode !== "loading" ? <span aria-hidden="true" className="aurora-submit-arrow">&#8599;</span> : null}
            </button>
          </form>

          <div className="aurora-divider"><span />atau lanjutkan dengan<span /></div>
          <LoginButton className="aurora-google-button" />

          <p className="aurora-mode-prompt">
            {isSignUp ? "Sudah memiliki akun?" : "Belum menggunakan RuangSaldo?"}{" "}
            <button className="aurora-mode-toggle" disabled={mode === "loading"} onClick={switchAuthMode} type="button">
              {isSignUp ? "Masuk" : "Buat akun"}
            </button>
          </p>

          <p className="aurora-terms">
            Dengan melanjutkan, Anda menyetujui <Link href="/terms">Ketentuan Layanan</Link> dan <Link href="/privacy">Kebijakan Privasi</Link> kami.
          </p>
            </>
          )}
        </section>

        <div aria-live="polite" className="aurora-welcome" ref={welcomeRef}>
          <span className="aurora-welcome-kicker">MALAM INI MILIKMU</span>
          <h2>Selamat datang, <span>{welcomeName}</span></h2>
          <p>Ruang Anda sudah siap. Mari mulai babak baru.</p>
          <button className="aurora-replay" onClick={resetExperience} type="button">Ulangi <span aria-hidden="true">&#8635;</span></button>
        </div>
      </div>
    </main>
  );
}
