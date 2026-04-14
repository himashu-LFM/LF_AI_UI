"use client";

type Props = {
  open: boolean;
  originalPrompt: string;
  enhancedPrompt: string;
  confidence: number | null;
  suggestions: string[];
  onApplySuggestion: (suggestion: string) => void;
  onAccept: () => void;
  onReject: () => void;
};

function confidenceLabel(value: number | null) {
  if (value == null) return null;
  const pct = Math.round(value * 100);
  if (pct >= 85) return `${pct}% High`;
  if (pct >= 65) return `${pct}% Medium`;
  return `${pct}% Low`;
}

export function EnhancePromptModal({
  open,
  originalPrompt,
  enhancedPrompt,
  confidence,
  suggestions,
  onApplySuggestion,
  onAccept,
  onReject,
}: Props) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm">
      <div className="w-full max-w-3xl rounded-2xl border border-white/15 bg-[#0B0F1A] p-4 shadow-2xl sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-sm font-bold uppercase tracking-wide text-[#FACC15]">AI Prompt Enhancer</h3>
          {confidenceLabel(confidence) ? <div className="text-xs text-zinc-400">{confidenceLabel(confidence)}</div> : null}
        </div>

        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-[#1F2937] bg-black/35 p-3">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-zinc-400">Original prompt</div>
            <div className="mt-2 text-sm text-zinc-200">{originalPrompt}</div>
          </div>
          <div className="rounded-xl border border-[#FACC15]/40 bg-[#111827]/70 p-3">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-[#FACC15]">Enhanced prompt</div>
            <div className="mt-2 text-sm text-zinc-100">{enhancedPrompt}</div>
          </div>
        </div>

        {suggestions.length ? (
          <div className="mt-3">
            <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-zinc-400">Quick styles</div>
            <div className="flex flex-wrap gap-2">
              {suggestions.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => onApplySuggestion(s)}
                  className="rounded-full border border-[#1F2937] bg-black/35 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-[#FACC15]/45 hover:text-[#FACC15]"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        <div className="mt-4 flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={onReject}
            className="rounded-full border border-[#1F2937] bg-black/35 px-4 py-2 text-xs font-semibold text-zinc-300 transition hover:border-zinc-500"
          >
            Reject
          </button>
          <button
            type="button"
            onClick={onAccept}
            className="rounded-full border border-[#FACC15]/60 bg-[#FACC15]/15 px-4 py-2 text-xs font-bold text-[#FACC15] transition hover:bg-[#FACC15]/25"
          >
            Accept
          </button>
        </div>
      </div>
    </div>
  );
}

