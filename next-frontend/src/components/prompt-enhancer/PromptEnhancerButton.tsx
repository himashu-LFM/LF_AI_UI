"use client";

type Props = {
  disabled: boolean;
  loading: boolean;
  onClick: () => void;
};

export function PromptEnhancerButton({ disabled, loading, onClick }: Props) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={[
        "absolute bottom-3 right-14 inline-flex h-10 items-center justify-center gap-1 rounded-2xl border px-2.5 text-[11px] font-semibold transition",
        "border-[#1F2937] bg-black/35 text-zinc-200 hover:border-[#FACC15]/45 hover:text-[#FACC15]",
        loading ? "animate-pulse border-[#FACC15]/70 text-[#FACC15]" : "",
        disabled ? "cursor-not-allowed opacity-50" : "hover:-translate-y-0.5",
      ].join(" ")}
      aria-label={loading ? "Enhancing prompt" : "Enhance prompt with AI"}
      title={loading ? "Enhancing prompt..." : "Improve your prompt using AI"}
    >
      <span aria-hidden>✨</span>
      <span className="hidden sm:inline">{loading ? "Enhancing..." : "Enhance"}</span>
    </button>
  );
}

