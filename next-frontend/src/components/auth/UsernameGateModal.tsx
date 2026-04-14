"use client";

import { useState } from "react";
import { ApiError, localUsernameAuth } from "@/lib/api";
import type { StoredUser } from "@/lib/auth";
import { setStoredUser } from "@/lib/auth";
import { normalizeUsernameInput } from "@/lib/usernameDerivedId";
import { AntigravityBg } from "@/components/AntigravityBg";

type Mode = "register" | "login";

type Props = {
  onSignedIn: (user: StoredUser) => void;
};

export function UsernameGateModal({ onSignedIn }: Props) {
  const [mode, setMode] = useState<Mode>("register");
  const [username, setUsername] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setError(null);
    const u = username.trim();
    if (!u) {
      setError("Enter a username.");
      return;
    }
    try {
      normalizeUsernameInput(u);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      return;
    }
    setBusy(true);
    try {
      const res = await localUsernameAuth({ action: mode, username: u });
      const stored: StoredUser = {
        userId: res.userId,
        username: res.username,
        email: res.email,
        name: res.username,
      };
      setStoredUser(stored);
      onSignedIn(stored);
    } catch (e) {
      if (e instanceof ApiError) {
        const body = e.body as { detail?: string; message?: string } | undefined;
        const d = body?.detail;
        const msg =
          typeof d === "string"
            ? d
            : d && typeof d === "object" && d !== null && "message" in d
              ? String((d as { message?: string }).message)
              : e.message;
        setError(msg || "Something went wrong.");
      } else {
        setError(e instanceof Error ? e.message : String(e));
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[200] flex min-h-screen items-center justify-center overflow-hidden bg-[#0c0e12] p-4 text-[#f8f9fe]">
      <div className="pointer-events-none absolute inset-0 opacity-95">
        <AntigravityBg
          mode="dark"
          variant="dots"
          dotsOptions={{ size: 4, spacing: 30, showLines: true }}
          paletteOverride={["#2f4f8f", "#26e6ff", "#fed74c", "#d57fff", "#1f2a44"]}
        />
      </div>
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_0%_0%,rgba(38,230,255,0.12),transparent_40%),radial-gradient(circle_at_100%_100%,rgba(210,119,255,0.14),transparent_42%),radial-gradient(circle_at_90%_20%,rgba(254,215,76,0.07),transparent_28%)]" />
      <main className="relative z-10 grid w-full max-w-5xl grid-cols-1 items-center gap-10 px-2 md:grid-cols-12">
        <section className="hidden md:col-span-6 md:block">
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-[#fed74c]">Intelligence Orchestrated</p>
          <h1 className="mt-4 text-6xl font-black italic leading-[0.9] tracking-tight text-white">
            WELCOME TO
            <br />
            <span className="bg-gradient-to-r from-[#fed74c] to-[#26e6ff] bg-clip-text text-transparent">NOVA AI</span>
          </h1>
          <p className="mt-5 max-w-md text-base leading-relaxed text-[#a9abb0]">
            Join the elite network of ethereal architects shaping the future of digital consciousness. Premium tools for visionary creators.
          </p>
          {/* <div className="mt-8 flex items-center gap-4">
            <div className="flex -space-x-2">
              <div className="h-9 w-9 rounded-full border border-white/20 bg-gradient-to-br from-[#192235] to-[#25324a]" />
              <div className="h-9 w-9 rounded-full border border-white/20 bg-gradient-to-br from-[#33261a] to-[#5d4b00]" />
              <div className="h-9 w-9 rounded-full border border-white/20 bg-gradient-to-br from-[#261d35] to-[#5e0087]" />
            </div>
            
          </div> */}
        </section>

        <section
          className="md:col-span-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="username-gate-title"
        >
          <div className="w-full rounded-[2rem] border border-[#fed74c]/20 bg-[rgba(23,26,30,0.42)] p-7 shadow-[0_30px_90px_rgba(0,0,0,0.68)] backdrop-blur-[24px] md:p-9">
            <div className="mb-8 text-center">
              <h2 id="username-gate-title" className="text-3xl font-bold tracking-tight text-white">
                {mode === "register" ? "Create Account" : "Sign In"}
              </h2>
              <p className="mt-2 text-xs font-semibold uppercase tracking-[0.22em] text-[#a9abb0]">NOVA AI ACCESS</p>
            </div>

            <div className="mb-6 grid grid-cols-2 gap-3">
              {/* <button
                type="button"
                className="flex items-center justify-center gap-2 rounded-full border border-white/10 bg-[#22262b]/55 px-4 py-2.5 text-xs font-bold uppercase tracking-[0.14em] text-zinc-200 transition hover:bg-[#2a2f35]"
              >
                Google
              </button>
              <button
                type="button"
                className="flex items-center justify-center gap-2 rounded-full border border-white/10 bg-[#22262b]/55 px-4 py-2.5 text-xs font-bold uppercase tracking-[0.14em] text-zinc-200 transition hover:bg-[#2a2f35]"
              >
                Apple
              </button> */}
            </div>

            <div className="mb-6 flex items-center gap-3">
              <div className="h-px flex-1 bg-white/10" />
              <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#a9abb0]">Or continue with</span>
              <div className="h-px flex-1 bg-white/10" />
            </div>

            <div className="mb-3 grid grid-cols-2 gap-2 rounded-full border border-white/10 bg-black/30 p-1">
              <button
                type="button"
                onClick={() => {
                  setMode("register");
                  setError(null);
                }}
                className={[
                  "rounded-full px-3 py-2 text-xs font-black uppercase tracking-[0.16em] transition",
                  mode === "register"
                    ? "bg-gradient-to-r from-[#fed74c] to-[#bf9d09] text-[#2b2200] shadow-[0_0_24px_rgba(254,215,76,0.35)]"
                    : "text-zinc-400 hover:text-zinc-200",
                ].join(" ")}
              >
                Create
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setError(null);
                }}
                className={[
                  "rounded-full px-3 py-2 text-xs font-black uppercase tracking-[0.16em] transition",
                  mode === "login"
                    ? "bg-gradient-to-r from-[#fed74c] to-[#bf9d09] text-[#2b2200] shadow-[0_0_24px_rgba(254,215,76,0.35)]"
                    : "text-zinc-400 hover:text-zinc-200",
                ].join(" ")}
              >
                Sign In
              </button>
            </div>

            <label className="mt-4 block text-[10px] font-bold uppercase tracking-[0.2em] text-[#a9abb0]">Username</label>
            <div className="mt-2 rounded-full border border-white/10 bg-[#22262b]/55 px-4 py-1 transition focus-within:border-[#fed74c]/60 focus-within:shadow-[0_0_0_2px_rgba(254,215,76,0.2)]">
              <input
                type="text"
                autoComplete="username"
                autoFocus
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") void submit();
                }}
                placeholder="e.g. alex_chen"
                className="w-full bg-transparent py-2.5 text-sm text-white outline-none placeholder:text-zinc-600"
              />
            </div>
            <p className="mt-2 text-[11px] text-zinc-500">2-32 characters: lowercase letters, numbers, underscores, hyphens.</p>

            {error ? <p className="mt-3 text-sm text-amber-300">{error}</p> : null}

            <button
              type="button"
              disabled={busy}
              onClick={() => void submit()}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#fed74c] to-[#bf9d09] py-3 text-sm font-black uppercase tracking-[0.16em] text-[#2b2200] shadow-[0_0_30px_rgba(254,215,76,0.35)] transition hover:brightness-110 disabled:opacity-50"
            >
              {busy ? "Please wait..." : mode === "register" ? "Create Account" : "Sign In"}
              <span aria-hidden>→</span>
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}
