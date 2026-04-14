"use client";

import { useEffect, useState } from "react";
import { usePromptEnhancer } from "@/components/prompt-enhancer/usePromptEnhancer";

type Props = {
  open: boolean;
  initialPrompt: string;
  onClose: () => void;
  onAccept: (enhancedPrompt: string) => void;
};

const CHIP_VALUES = ["Detailed", "Professional", "Storytelling", "Technical"] as const;
const TONES = ["professional", "educational", "casual"] as const;

export function PromptEnhancerPanel({ open, initialPrompt, onClose, onAccept }: Props) {
  const [originalPrompt, setOriginalPrompt] = useState(initialPrompt);
  const [instructions, setInstructions] = useState("");
  const [tone, setTone] = useState<(typeof TONES)[number]>("professional");
  const enhancer = usePromptEnhancer();

  useEffect(() => {
    if (!open) return;
    setOriginalPrompt(initialPrompt);
    setInstructions("");
    setTone("professional");
    enhancer.reset();
  }, [open, initialPrompt]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[140] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-4xl rounded-2xl border border-white/15 bg-[#0B0F1A] p-4 shadow-2xl sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-sm font-bold uppercase tracking-wide text-[#FACC15]">Advanced Prompt Enhancer</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-[#1F2937] bg-black/35 px-3 py-1 text-xs font-semibold text-zinc-300 hover:border-zinc-500"
          >
            Close
          </button>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-2">
          <div className="rounded-xl border border-[#1F2937] bg-black/35 p-3">
            <label className="text-[11px] font-semibold uppercase tracking-wide text-zinc-400">Original Prompt</label>
            <textarea
              value={originalPrompt}
              onChange={(e) => setOriginalPrompt(e.target.value)}
              className="mt-2 min-h-[140px] w-full resize-none rounded-xl border border-[#1F2937] bg-[#0B0F1A] px-3 py-2 text-sm text-zinc-100 outline-none focus:ring-2 focus:ring-yellow-400/50"
            />
          </div>

          <div className="rounded-xl border border-[#1F2937] bg-black/35 p-3">
            <div className="flex items-center justify-between gap-2">
              <label className="text-[11px] font-semibold uppercase tracking-wide text-zinc-400">Enhancement Instructions</label>
              <select
                value={tone}
                onChange={(e) => setTone(e.target.value as (typeof TONES)[number])}
                className="rounded-md border border-[#1F2937] bg-[#0B0F1A] px-2 py-1 text-[11px] font-semibold text-zinc-300"
              >
                {TONES.map((t) => (
                  <option key={t} value={t}>
                    Tone: {t}
                  </option>
                ))}
              </select>
            </div>
            <textarea
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="Make it more detailed, business focused, storytelling, technical..."
              className="mt-2 min-h-[140px] w-full resize-none rounded-xl border border-[#1F2937] bg-[#0B0F1A] px-3 py-2 text-sm text-zinc-100 outline-none placeholder:text-zinc-500 focus:ring-2 focus:ring-yellow-400/50"
            />
            <div className="mt-2 flex flex-wrap gap-2">
              {CHIP_VALUES.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => setInstructions(chip)}
                  className="rounded-full border border-[#1F2937] bg-[#0B0F1A] px-3 py-1 text-[11px] font-semibold text-zinc-300 transition hover:border-[#FACC15]/50 hover:text-[#FACC15]"
                >
                  {chip}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => void enhancer.run(originalPrompt, instructions, tone)}
            disabled={enhancer.loading || !originalPrompt.trim()}
            className="rounded-full border border-[#FACC15]/60 bg-[#FACC15]/15 px-4 py-2 text-xs font-bold text-[#FACC15] transition hover:bg-[#FACC15]/25 disabled:opacity-50"
          >
            {enhancer.loading ? "Enhancing..." : "Generate Enhanced Prompt"}
          </button>
        </div>

        {enhancer.error ? (
          <div className="mt-3 rounded-xl border border-red-400/35 bg-red-500/10 px-3 py-2 text-xs text-red-200">{enhancer.error}</div>
        ) : null}

        {enhancer.hasResult ? (
          <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-2">
            <div className="rounded-xl border border-[#1F2937] bg-black/35 p-3">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-zinc-400">Original Prompt</div>
              <div className="mt-2 text-sm text-zinc-200">{originalPrompt}</div>
            </div>
            <div className="rounded-xl border border-[#FACC15]/40 bg-[#111827]/70 p-3">
              <div className="flex items-center justify-between gap-2">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-[#FACC15]">Enhanced Prompt</div>
                {enhancer.confidence !== null ? (
                  <div className="text-[11px] text-zinc-400">Confidence {Math.round(enhancer.confidence * 100)}%</div>
                ) : null}
              </div>
              <div className="mt-2 text-sm text-zinc-100">{enhancer.enhancedPrompt}</div>
            </div>
          </div>
        ) : null}

        {enhancer.alternatives.length ? (
          <div className="mt-3">
            <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-zinc-400">Alternative Suggestions</div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {enhancer.alternatives.map((a) => (
                <button
                  key={a}
                  type="button"
                  onClick={() => onAccept(a)}
                  className="rounded-xl border border-[#1F2937] bg-black/35 px-3 py-2 text-left text-xs text-zinc-300 hover:border-[#FACC15]/45 hover:text-[#FACC15]"
                >
                  {a}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        <div className="mt-4 flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-[#1F2937] bg-black/35 px-4 py-2 text-xs font-semibold text-zinc-300 hover:border-zinc-500"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void enhancer.run(originalPrompt, instructions, tone)}
            disabled={enhancer.loading || !originalPrompt.trim()}
            className="rounded-full border border-sky-400/40 bg-sky-500/10 px-4 py-2 text-xs font-semibold text-sky-200 disabled:opacity-50"
          >
            Regenerate
          </button>
          <button
            type="button"
            onClick={() => onAccept(enhancer.enhancedPrompt)}
            disabled={!enhancer.hasResult}
            className="rounded-full border border-[#FACC15]/60 bg-[#FACC15]/20 px-4 py-2 text-xs font-bold text-[#FACC15] disabled:opacity-50"
          >
            Accept
          </button>
        </div>
      </div>
    </div>
  );
}

