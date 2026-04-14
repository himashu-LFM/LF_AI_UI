"use client";

import React, { createContext, useContext, useMemo, useRef, useState } from "react";

type ToastVariant = "success" | "error" | "info" | "warning";

export type ToastInput = {
  title: string;
  message?: string;
  variant?: ToastVariant;
  durationMs?: number;
};

type Toast = ToastInput & { id: string };

type ToastContextValue = {
  push: (t: ToastInput) => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);

/** High-contrast toasts: near-opaque dark panel, light yellow border, yellow text. */
function variantStyles() {
  return {
    wrapper:
      "border-white/20 bg-gradient-to-br from-zinc-900/95 via-black/90 to-zinc-900/95 shadow-[0_18px_45px_rgba(0,0,0,0.45)] ring-1 ring-white/10 backdrop-blur-xl",
    title: "text-zinc-100",
    message: "text-zinc-300",
    dismiss: "text-zinc-300/90 hover:bg-white/10 hover:text-white",
  };
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const timers = useRef(new Map<string, number>());

  function remove(id: string) {
    setToasts((prev) => prev.filter((t) => t.id !== id));
    const timer = timers.current.get(id);
    if (timer) window.clearTimeout(timer);
    timers.current.delete(id);
  }

  const api = useMemo<ToastContextValue>(
    () => ({
      push: (t) => {
        const id = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : String(Date.now());
        const toast: Toast = {
          id,
          variant: t.variant ?? "info",
          title: String(t.title ?? "").trim().slice(0, 72),
          message: typeof t.message === "string" ? t.message.trim().slice(0, 140) : undefined,
          durationMs: t.durationMs ?? 2600,
        };
        setToasts((prev) => [toast, ...prev].slice(0, 5));

        const timer = window.setTimeout(() => remove(id), toast.durationMs);
        timers.current.set(id, timer);
      },
    }),
    [],
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="pointer-events-none fixed left-1/2 top-4 z-[110] flex w-[calc(100vw-2rem)] max-w-md -translate-x-1/2 flex-col gap-2">
        {toasts.map((t) => {
          const styles = variantStyles();
          return (
            <div
              key={t.id}
              className={["pointer-events-auto rounded-2xl border px-4 py-3", styles.wrapper].join(" ")}
              role="status"
              aria-live="polite"
            >
              <div className={["text-sm font-semibold leading-tight", styles.title].join(" ")}>{t.title}</div>
              {t.message ? <div className={["mt-1 text-xs leading-snug", styles.message].join(" ")}>{t.message}</div> : null}
              <div className="mt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => remove(t.id)}
                  className={["rounded-lg px-2 py-1 text-[11px] font-medium transition", styles.dismiss].join(" ")}
                >
                  Close
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside ToastProvider");
  return ctx;
}

