"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { modelCounts } from "@/lib/registry";
import { AppErrorBoundary } from "@/components/AppErrorBoundary";

/**
 * Google sign-in via Supabase OAuth.
 *
 * Opens Google's consent screen and returns to /auth/callback, which exchanges
 * the code for a session cookie. Nothing about the user is stored client-side.
 */
export default function LoginPage() {
  // useSearchParams needs a Suspense boundary or the whole route opts out of
  // static prerendering. The fallback must render the page shell — with
  // `fallback={null}` the server HTML was empty, so a slow or blocked script
  // bundle left a completely blank screen at exactly the moment people try to
  // sign in.
  return (
    <AppErrorBoundary>
      <Suspense fallback={<LoginShell>Loading sign-in…</LoginShell>}>
        <LoginForm />
      </Suspense>
    </AppErrorBoundary>
  );
}

function LoginForm() {
  const params = useSearchParams();
  const next = params.get("next") ?? "/dashboard";
  // The callback redirects here with ?error=auth_failed&detail=… on a failed
  // exchange. The page used to ignore both, so a failed sign-in looked exactly
  // like a blank page with no explanation.
  const oauthDetail = params.get("detail");
  const oauthError = params.get("error");
  const [busy, setBusy] = useState<"google" | "email" | null>(null);
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(
    oauthDetail ?? (oauthError ? "Sign-in failed. Please try again." : null)
  );

  const origin = typeof window !== "undefined" ? window.location.origin : "";

  async function signInWithGoogle() {
    setBusy("google");
    setError(null);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}` },
    });
    if (error) {
      setError(error.message);
      setBusy(null);
    }
  }

  async function signInWithEmail(e: React.FormEvent) {
    e.preventDefault();
    setBusy("email");
    setError(null);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}` },
    });
    if (error) setError(error.message);
    else setSent(true);
    setBusy(null);
  }

  return (
    <main className="grid min-h-screen min-h-[100dvh] w-full bg-[#090a09]/90 text-white selection:bg-[#d4ff4f] selection:text-black md:grid-cols-[minmax(420px,.88fr)_1.12fr]">
      <section className="relative flex min-h-[100dvh] flex-col justify-between overflow-hidden px-6 py-7 sm:px-10 lg:px-16">
          <Link href="/" className="relative z-10 w-fit text-xl font-semibold tracking-[-.08em]">A2EFLOW<span className="text-[#d4ff4f]">.</span></Link>
        <div className="login-enter relative z-10 mx-auto flex w-full max-w-[390px] translate-y-2 flex-col gap-6 py-10">
          <div className="space-y-0">
            <p className="mb-3 text-[10px] font-medium uppercase tracking-[.24em] text-[#d4ff4f]/90">Your creative workspace</p>
            <h1 className="text-4xl font-medium leading-[.98] tracking-[-.07em] sm:text-5xl">Make room for<br />your next idea.</h1>
            <p className="mt-4 max-w-sm text-sm leading-6 text-white/45">Sign in to open your canvas, continue your workflows, and keep your creations in sync.</p>
          </div>
          <div className="space-y-3">
            <button
              onClick={signInWithGoogle}
              disabled={busy !== null}
              className="login-primary flex h-12 w-full items-center justify-center gap-3 rounded-full bg-white/[.92] px-5 text-sm font-semibold text-black transition duration-200 hover:-translate-y-px hover:border hover:border-white/40 hover:bg-white focus-visible:border-white/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4ff4f] focus-visible:ring-offset-2 focus-visible:ring-offset-[#090a09] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <GoogleMark />
              {busy === "google" ? "Connecting to Google…" : "Continue with Google"}
            </button>
            <div className="flex items-center gap-4 py-1 text-[10px] uppercase tracking-[.18em] text-white/25">
              <span className="h-px flex-1 bg-white/10" />or continue with email<span className="h-px flex-1 bg-white/10" />
            </div>
            {sent ? (
              <div role="status" className="rounded-2xl border border-[#d4ff4f]/25 bg-[#d4ff4f]/[.07] p-4 text-sm leading-6 text-[#e5f6b0]">
                <span className="mb-1 block text-[10px] font-semibold uppercase tracking-[.18em] text-[#d4ff4f]">Check your inbox</span>
                A secure sign-in link is on its way to {email}. Open it in this browser to finish
                signing in here.
              </div>
            ) : (
              <form onSubmit={signInWithEmail} className="space-y-3">
                <label htmlFor="sign-in-email" className="sr-only">Email address</label>
                <input
                  type="email"
                  required
                  id="sign-in-email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  aria-label="Email address"
                  placeholder="Email address"
                  className="h-12 w-full rounded-full border border-white/15 bg-white/[.04] px-5 text-sm text-white outline-none transition placeholder:text-white/30 focus:border-[#d4ff4f] focus:bg-white/[.07] focus-visible:ring-2 focus-visible:ring-[#d4ff4f]/50"
                />
                <button
                  type="submit"
                  disabled={busy !== null}
                  className="flex h-12 w-full items-center justify-center rounded-full border border-white/15 px-5 text-sm font-medium text-white transition hover:border-[#d4ff4f] hover:text-[#d4ff4f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4ff4f] focus-visible:ring-offset-2 focus-visible:ring-offset-[#090a09] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {busy === "email" ? "Sending secure link…" : "Email me a sign-in link"}
                </button>
              </form>
            )}
            {error && <p id="sign-in-error" role="alert" className="rounded-xl border border-red-400/20 bg-red-400/[.07] px-4 py-3 text-xs leading-5 text-red-300">{error}</p>}
            <p className="pt-1 text-center text-[10px] leading-5 text-white/45">No password needed. We’ll send a secure sign-in link to your inbox.</p>
          </div>
          <a href="/demo" className="inline-flex h-11 items-center justify-center rounded-full border border-white/10 px-5 text-[13px] font-medium text-white/70 transition hover:border-[#d4ff4f]/60 hover:bg-[#d4ff4f]/[.04] hover:text-[#e2ff8b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4ff4f] focus-visible:ring-offset-2 focus-visible:ring-offset-[#090a09]">Explore the interactive demo ↗</a>
        </div>
        <p className="relative z-10 text-[9px] uppercase tracking-[.14em] text-white/60">© {new Date().getFullYear()} A2EFlow · Create without limits</p>
      </section>
      <LoginPreview />
    </main>
  );
}

/** Page shell shown before the form hydrates — the page must never render empty. */
function LoginShell({ children }: { children: React.ReactNode }) {
  return (
    <main className="grid min-h-screen min-h-[100dvh] w-full bg-[#090a09] text-white md:grid-cols-[minmax(420px,.88fr)_1.12fr]">
      <section className="flex min-h-[100dvh] flex-col justify-between px-6 py-7 sm:px-10 lg:px-16">
        <Link href="/" className="w-fit text-xl font-semibold tracking-[-.08em]">A2EFLOW<span className="text-[#d4ff4f]">.</span></Link>
        <div className="mx-auto flex w-full max-w-[390px] flex-col gap-7 py-14">
          <div><p className="mb-4 text-[10px] uppercase tracking-[.24em] text-[#d4ff4f]">Your creative workspace</p><h1 className="text-4xl font-medium leading-[.98] tracking-[-.07em] sm:text-5xl">Make room for<br />your next idea.</h1><p className="mt-4 text-sm leading-6 text-white/45">Sign in to open your canvas and continue your workflows.</p></div>
          {children}
        </div>
        <p className="text-[9px] uppercase tracking-[.18em] text-white/20">© {new Date().getFullYear()} A2EFlow</p>
      </section>
      <LoginPreview />
    </main>
  );
}

const LOGIN_CSS = `
@keyframes login-float-a { 0% { transform: translateY(0); } 100% { transform: translateY(-10px); } }
@keyframes login-float-b { 0% { transform: translateY(-8px); } 100% { transform: translateY(4px); } }
@keyframes login-flow { to { stroke-dashoffset: -220; } }
@keyframes login-glow { 0%, 100% { opacity: 0.35; } 50% { opacity: 0.8; } }
@keyframes login-form-in { from { opacity: 0; transform: translate3d(0, 16px, 0); filter: blur(5px); } to { opacity: 1; transform: translate3d(0, 0, 0); filter: blur(0); } }
@keyframes login-panel-in { from { opacity: 0; } to { opacity: 1; } }
@keyframes login-item-in { from { opacity: 0; transform: translate3d(0, 10px, 0); } to { opacity: 1; transform: translate3d(0, 0, 0); } }
.login-enter { animation: login-form-in 780ms cubic-bezier(.2,.75,.25,1) both; }
.login-enter > * { opacity: 0; animation: login-item-in 620ms cubic-bezier(.2,.75,.25,1) both; }
.login-enter > *:nth-child(1) { animation-delay: 80ms; }
.login-enter > *:nth-child(2) { animation-delay: 160ms; }
.login-enter > *:nth-child(3) { animation-delay: 240ms; }
.login-panel-enter { animation: login-panel-in 1100ms ease-out both; }
.login-wire { stroke-dasharray: 7 9; animation: login-flow 3.2s linear infinite; }
.login-data-dot { filter: drop-shadow(0 0 4px currentColor); }
@media (prefers-reduced-motion: reduce) {
  .login-enter, .login-enter > *, .login-panel-enter, .login-wire, .login-data-dot { animation: none !important; }
  .login-enter, .login-panel-enter { opacity: 1; filter: none; transform: none; }
}
`;

/**
 * The right half: a miniature canvas wiring itself, in motion. The first screen
 * should say what the product IS before asking anyone to authenticate.
 */
function LoginPreview() {
  const modelNames = ["Z-Image · v3", "FLUX · Kontext", "Seedream · 4.5", "GPT Image"];
  const [modelIndex, setModelIndex] = useState(0);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setModelIndex((current) => (current + 1) % modelNames.length);
    }, 2200);
    return () => window.clearInterval(interval);
  }, []);

  return (
    <div className="login-panel-enter relative hidden min-h-[100dvh] overflow-hidden border-l border-white/[.08] bg-[#101310]/85 md:block">
      <style>{LOGIN_CSS}</style>
      <div className="relative z-10 flex h-full min-h-[100dvh] flex-col items-center justify-center gap-10 px-10 lg:px-16">
        <div className="max-w-xs text-center">
          <h2 className="text-3xl font-medium leading-tight tracking-[-.06em] text-white">Every model.<br /><span className="text-[#d4ff4f]">One connected flow.</span></h2>
          <p className="mx-auto mt-4 max-w-sm text-sm leading-6 text-white/45">
            Wire prompts, images and videos through {modelCounts().total} models — price every run before
            you spend, and keep every result in one place.
          </p>
        </div>
        <div className="w-full max-w-md translate-y-3" aria-label="Animated workflow preview">
          <svg viewBox="0 0 420 190" className="w-full" aria-hidden>
            <path id="login-path-a" className="login-wire" d="M118 58 C160 58 170 95 208 95" fill="none" stroke="#34d399" strokeWidth="2.2" opacity="0.84" />
            <path id="login-path-b" className="login-wire" d="M118 132 C160 132 170 95 208 95" fill="none" stroke="#a78bfa" strokeWidth="2.2" opacity="0.84" style={{ animationDelay: "0.7s" }} />
            <path id="login-path-c" className="login-wire" d="M312 95 C318 95 322 95 326 95" fill="none" stroke="#f472b6" strokeWidth="2.2" opacity="0.84" style={{ animationDelay: "1.2s" }} />
            <circle className="login-data-dot" r="3.2" fill="#6ee7b7" style={{ color: "#6ee7b7" }}><animateMotion dur="2.8s" repeatCount="indefinite"><mpath href="#login-path-a" /></animateMotion></circle>
            <circle className="login-data-dot" r="3.2" fill="#c4b5fd" style={{ color: "#c4b5fd" }}><animateMotion dur="3.4s" begin="0.8s" repeatCount="indefinite"><mpath href="#login-path-b" /></animateMotion></circle>
            <circle className="login-data-dot" r="3.2" fill="#f9a8d4" style={{ color: "#f9a8d4" }}><animateMotion dur="2.2s" begin="0.4s" repeatCount="indefinite"><mpath href="#login-path-c" /></animateMotion></circle>
            <g style={{ animation: "login-float-a 4.5s ease-in-out infinite alternate" }}>
              <rect x="18" y="36" width="100" height="44" rx="12" fill="#171b24" stroke="#252a37" />
              <text x="34" y="63" fill="#e8ebf3" fontSize="12" fontFamily="inherit">Prompt</text>
              <circle cx="118" cy="58" r="4" fill="#34d399" />
            </g>
            <g style={{ animation: "login-float-b 5.2s ease-in-out infinite alternate" }}>
              <rect x="18" y="110" width="100" height="44" rx="12" fill="#171b24" stroke="#252a37" />
              <text x="34" y="137" fill="#e8ebf3" fontSize="12" fontFamily="inherit">Image set</text>
              <circle cx="118" cy="132" r="4" fill="#a78bfa" />
            </g>
            <g style={{ animation: "login-float-a 5.8s ease-in-out infinite alternate-reverse" }}>
              <rect x="208" y="67" width="104" height="56" rx="14" fill="#171b24" stroke="#8b5cf6" strokeWidth="1.5" />
              <text x="226" y="92" fill="#e8ebf3" fontSize="12" fontFamily="inherit">A2E Image</text>
              <text x="226" y="108" fill="#d4ff4f" fontSize="9" fontFamily="inherit">{modelNames[modelIndex]}</text>
              <circle cx="208" cy="95" r="4" fill="#34d399" />
              <circle cx="312" cy="95" r="4" fill="#f472b6" />
            </g>
            <g style={{ animation: "login-float-b 4.8s ease-in-out infinite alternate-reverse" }}>
              <rect className="login-output-node" x="326" y="72" width="86" height="46" rx="12" fill="#171b24" stroke="#d4ff4f" />
              <text x="348" y="99" fill="#e8ebf3" fontSize="11" fontFamily="inherit">Preview</text>
              <circle cx="334" cy="95" r="3" fill="#f472b6" />
              <circle cx="326" cy="95" r="4" fill="#f472b6" />
            </g>
            <circle cx="164" cy="95" r="3" fill="#8b5cf6" style={{ animation: "login-glow 2.4s ease-in-out infinite" }} />
          </svg>
          <p className="mt-1 max-w-[310px] text-center text-[9px] uppercase tracking-[.1em] text-white/75">
            Canvas sign-in · demo without an account
          </p>
        </div>
      </div>
    </div>
  );
}

function GoogleMark() {
  return (
    <svg width="16" height="16" viewBox="0 0 48 48" aria-hidden>
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.6l6.7-6.7C35.6 2.6 30.2 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.8 6.1C12.3 13.2 17.6 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.1 24.6c0-1.6-.1-2.8-.4-4.1H24v7.8h12.5c-.3 2.1-1.6 5.2-4.6 7.3l7.6 5.9c4.4-4.1 6.6-10.1 6.6-16.9z" />
      <path fill="#FBBC05" d="M10.4 28.7a14.4 14.4 0 0 1 0-9.4l-7.8-6.1a24 24 0 0 0 0 21.6l7.8-6.1z" />
      <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2 1.4-4.7 2.4-8.3 2.4-6.4 0-11.7-3.7-13.6-8.9l-7.8 6.1C6.5 42.6 14.6 48 24 48z" />
    </svg>
  );
}
