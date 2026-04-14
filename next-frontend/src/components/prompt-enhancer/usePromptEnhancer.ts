"use client";

import { useMemo, useState } from "react";

type AdvancedEnhanceResponse = {
  enhancedPrompt: string;
  confidence?: number;
  suggestions?: string[];
  alternatives?: string[];
};

export function usePromptEnhancer() {
  const [loading, setLoading] = useState(false);
  const [enhancedPrompt, setEnhancedPrompt] = useState("");
  const [confidence, setConfidence] = useState<number | null>(null);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [alternatives, setAlternatives] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<string[]>([]);

  const hasResult = useMemo(() => enhancedPrompt.trim().length > 0, [enhancedPrompt]);

  async function run(prompt: string, instructions: string, tone: string) {
    const p = prompt.trim();
    if (!p) {
      setError("Original prompt is required.");
      return null;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/v1/prompt/advanced-enhance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: p, instructions: instructions.trim(), tone }),
      });
      if (!res.ok) {
        const msg = await res.text().catch(() => "");
        throw new Error(msg || `Advanced enhancement failed (${res.status})`);
      }
      const json = (await res.json()) as AdvancedEnhanceResponse;
      const next = String(json.enhancedPrompt ?? "").trim();
      if (!next) throw new Error("AI did not return an enhanced prompt.");
      setEnhancedPrompt(next);
      setConfidence(typeof json.confidence === "number" ? json.confidence : null);
      setSuggestions(Array.isArray(json.suggestions) ? json.suggestions.map(String).filter(Boolean).slice(0, 6) : []);
      setAlternatives(Array.isArray(json.alternatives) ? json.alternatives.map(String).filter(Boolean).slice(0, 3) : []);
      setHistory((prev) => [next, ...prev.filter((x) => x !== next)].slice(0, 8));
      return next;
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      return null;
    } finally {
      setLoading(false);
    }
  }

  function reset() {
    setEnhancedPrompt("");
    setConfidence(null);
    setSuggestions([]);
    setAlternatives([]);
    setError(null);
  }

  return {
    loading,
    enhancedPrompt,
    confidence,
    suggestions,
    alternatives,
    history,
    error,
    hasResult,
    run,
    reset,
  };
}

