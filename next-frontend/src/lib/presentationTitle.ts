const LEADING_TITLE_PATTERNS: RegExp[] = [
  /^\s*(create|make|build|prepare|design|write)\s+(a\s+)?(an\s+)?(professional\s+)?(ppt|slides?|slide\s+deck|presentation|deck)\s+(on|about|for|regarding)\s+/i,
  /^\s*(a\s+)?(ppt|slides?|presentation|deck)\s+(on|about|for|regarding)\s+/i,
  /^\s*i\s+need\s+(a\s+)?(ppt|slides?|presentation|deck)\s+(on|about|for)\s+/i,
];

/**
 * Keeps deck titles readable across UI by trimming prompt-like boilerplate,
 * while preserving the original topic wording as much as possible.
 */
export function presentationDisplayTitle(input: string | null | undefined): string {
  const raw = String(input ?? "").trim();
  if (!raw) return "Untitled Deck";
  let out = raw;
  for (const pattern of LEADING_TITLE_PATTERNS) {
    const next = out.replace(pattern, "").trim();
    if (next !== out) {
      out = next;
      break;
    }
  }
  out = out.replace(/\s+(presentation|deck|ppt)\s*$/i, "").trim();
  out = out.replace(/\s+/g, " ").trim();
  return out || raw;
}

