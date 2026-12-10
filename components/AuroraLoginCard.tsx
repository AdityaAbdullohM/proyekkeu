"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { gsap } from "gsap";
import { Eye, EyeOff, KeyRound, LoaderCircle, Mail } from "lucide-react";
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
    if (authError === "confirmation") return "That confirmation link is invalid or expired. Please sign up again.";
    if (authError === "profile") return "Your account was confirmed, but the profile could not be prepared.";
    return authError ? "Sign-in could not be completed. Please try again." : "";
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
      showError("Enter a valid email address.");
      return;
    }
    if (password.length < 6) {
      showError("Password must be at least 6 characters.");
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
          if (!syncResponse.ok) throw new Error("Unable to prepare your account.");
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
      if (!syncResponse.ok) throw new Error("Unable to prepare your account.");

      setWelcomeName(displayName(cleanEmail));
      setMode("success");
    } catch {
      showError(isSignUp ? "Unable to create account. Please check your details and try again." : "Invalid credentials, try again.");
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
        <div className="aurora-brand">
          <BrandLogo className="aurora-brand-logo" />
        </div>

        <section
          aria-labelledby="login-heading"
          className="aurora-login-card relative w-full max-w-[390px] overflow-hidden rounded-[1.65rem] border border-white/15 bg-slate-900/40 p-8 shadow-2xl backdrop-blur-xl"
          ref={cardRef}
        >
          {confirmationSent ? (
            <div className="aurora-confirmation">
              <div className="aurora-card-icon"><Mail size={18} strokeWidth={1.7} /></div>
              <h1 id="login-heading">Check your email</h1>
              <p className="aurora-card-subtitle">
                We sent a confirmation link to <strong>{email}</strong>. Open it to verify your account and finish signing up.
              </p>
              <button className="aurora-mode-toggle" onClick={switchAuthMode} type="button">
                Back to sign in
              </button>
            </div>
          ) : (
            <>
          <div className="aurora-card-icon"><KeyRound size={18} strokeWidth={1.7} /></div>
          <h1 id="login-heading">{isSignUp ? "Create your account" : "Welcome back"}</h1>
          <p className="aurora-card-subtitle">{isSignUp ? "Start your journey under the aurora" : "Sign in to your account"}</p>

          <form className="aurora-form" noValidate onSubmit={handleSubmit}>
            <label className="aurora-label" htmlFor="aurora-email">Email address</label>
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
              <label className="aurora-label" htmlFor="aurora-password">Password</label>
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
                aria-label={showPassword ? "Hide password" : "Show password"}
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
              <span>{mode === "loading" ? (isSignUp ? "Creating account..." : "Signing in...") : (isSignUp ? "Create account" : "Sign in")}</span>
              {mode !== "loading" ? <span aria-hidden="true" className="aurora-submit-arrow">&#8599;</span> : null}
            </button>
          </form>

          <div className="aurora-divider"><span />or continue with<span /></div>
          <LoginButton className="aurora-google-button" />

          <p className="aurora-mode-prompt">
            {isSignUp ? "Already have an account?" : "New to RuangSaldo?"}{" "}
            <button className="aurora-mode-toggle" disabled={mode === "loading"} onClick={switchAuthMode} type="button">
              {isSignUp ? "Sign in" : "Create account"}
            </button>
          </p>

          <p className="aurora-terms">
            By continuing, you agree to our <Link href="/terms">Terms</Link> and <Link href="/privacy">Privacy Policy</Link>.
          </p>
            </>
          )}
        </section>

        <div aria-live="polite" className="aurora-welcome" ref={welcomeRef}>
          <span className="aurora-welcome-kicker">THE NIGHT IS YOURS</span>
          <h2>Welcome to the sky, <span>{welcomeName}</span></h2>
          <p>Your space is ready. Let your next chapter begin.</p>
          <button className="aurora-replay" onClick={resetExperience} type="button">Run it again <span aria-hidden="true">&#8635;</span></button>
        </div>
      </div>
    </main>
  );
}
