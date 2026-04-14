"use client";

import type { CSSProperties, ReactNode } from "react";
import { useEffect, useId, useMemo, useState } from "react";
import type { ApiSlide, SlideContent } from "@/lib/types";
import type { GammaSlideStyle } from "@/lib/gammaTypes";
import { getMergedGammaStyle, normalizeGammaLayoutPreset } from "@/lib/gammaDefaults";
import { iconifySvgUrl } from "@/lib/slideIcon";
import { ChartRenderer, type ChartPayload } from "@/components/charts/ChartRenderer";
import { plainToRuns, runsToPlain, type RichTextRun } from "@/lib/richText";
import { RichTextBlock } from "@/components/gamma/RichTextBlock";
import { DeckRichFormattingToolbar } from "@/components/gamma/DeckRichFormattingToolbar";
import { SlideChartOverlay } from "@/components/gamma/SlideChartOverlay";
import { normalizeChartPlacement, type ChartPlacement } from "@/lib/chartPlacement";

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Bold emphasis words from Slide Quality Enhancement (case-insensitive). */
function renderWithEmphasis(text: string, words: string[]): ReactNode {
  const trimmed = words.map((w) => w.trim()).filter(Boolean);
  if (!trimmed.length || !text) return text;
  const pattern = new RegExp(`(${trimmed.map(escapeRegExp).join("|")})`, "gi");
  const parts: ReactNode[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  const copy = text;
  while ((m = pattern.exec(copy)) !== null) {
    if (m.index > last) parts.push(copy.slice(last, m.index));
    parts.push(
      <strong key={`${m.index}-${m[0]}`} className="font-semibold">
        {m[0]}
      </strong>,
    );
    last = m.index + m[0].length;
  }
  if (last < copy.length) parts.push(copy.slice(last));
  return parts.length ? <>{parts}</> : text;
}

function hexToRgba(hex: string, alpha: number) {
  const raw = hex.replace("#", "").trim();
  const full =
    raw.length === 3
      ? raw
          .split("")
          .map((c) => c + c)
          .join("")
      : raw;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function hashOf(text: string): number {
  return text.split("").reduce((acc, ch, i) => (acc + ch.charCodeAt(0) * (i + 1)) % 2147483647, 0);
}

/** stats_split: `BIG|LABEL|BODY` or legacy numeric line */
function parseStatBulletLine(raw: string, fallbackBody: string): { big: string; label: string; body: string } {
  const s = String(raw ?? "").trim();
  if (!s) return { big: "—", label: "Metric", body: fallbackBody };
  const parts = s.split("|").map((p) => p.trim()).filter(Boolean);
  if (parts.length >= 3) return { big: parts[0], label: parts[1], body: parts.slice(2).join(" ") };
  if (parts.length === 2) return { big: parts[0], label: parts[1], body: fallbackBody };
  const m = s.match(/^([\d,+.\s]+%?|[\d.]+\+?)\s+(.+)$/);
  if (m) {
    const rest = m[2].trim();
    const cut = rest.search(/[.!?]\s+/);
    if (cut > 8 && cut < 90) {
      return { big: m[1].trim(), label: rest.slice(0, cut).trim(), body: rest.slice(cut + 1).trim() };
    }
    return { big: m[1].trim(), label: rest, body: fallbackBody };
  }
  return { big: "—", label: s, body: fallbackBody || "" };
}

type CardParsed = { iconKey: string; heading: string; body: string; imageUrl?: string };

/** Heuristic split when the model returns one long line without pipes. */
function splitPlainCardLine(s: string, idx: number): CardParsed {
  const t = s.trim();
  if (!t) return { iconKey: ["handshake", "heart", "flame"][idx % 3], heading: "—", body: "" };
  const em = t.indexOf(" — ");
  if (em > 12 && em < 180) {
    return {
      iconKey: ["handshake", "heart", "flame"][idx % 3],
      heading: t.slice(0, em).trim(),
      body: t.slice(em + 3).trim(),
    };
  }
  const two = t.match(/^(.+?[.!?])\s+(.{8,})$/);
  if (two && two[1].length < 140) {
    return {
      iconKey: ["handshake", "heart", "flame"][idx % 3],
      heading: two[1].trim(),
      body: two[2].trim(),
    };
  }
  return { iconKey: ["handshake", "heart", "flame"][idx % 3], heading: t, body: "" };
}

/** three_cards: `ICON|HEADING|BODY`, optional `https://...|HEADING|BODY`, or `Heading: Body` */
function parseCardBulletLine(raw: string, idx: number): CardParsed {
  const s = String(raw ?? "").trim();
  const parts = s.split("|").map((p) => p.trim());
  if (parts.length >= 3) {
    const a = parts[0];
    if (/^https?:\/\//i.test(a)) {
      return { iconKey: "handshake", heading: parts[1], body: parts.slice(2).join(" | "), imageUrl: a };
    }
    return { iconKey: (a || "handshake").toLowerCase(), heading: parts[1], body: parts.slice(2).join(" | ") };
  }
  const colon = s.indexOf(":");
  if (colon > 0 && colon < s.length - 2) {
    return {
      iconKey: ["handshake", "heart", "flame"][idx % 3],
      heading: s.slice(0, colon).trim(),
      body: s.slice(colon + 1).trim(),
    };
  }
  return splitPlainCardLine(s, idx);
}

function SlideTopicIcon({
  url,
  accent,
  position = "tl",
}: {
  url: string;
  accent: string;
  position?: "tl" | "tc";
}) {
  const pos =
    position === "tc" ? "left-1/2 top-4 z-[5] -translate-x-1/2" : "left-3 top-3 z-[5] sm:left-4 sm:top-4";
  return (
    <div
      className={`pointer-events-none absolute flex h-9 w-9 items-center justify-center rounded-lg border border-white/12 bg-black/20 p-1.5 shadow-sm backdrop-blur-md sm:h-10 sm:w-10 ${pos}`}
      style={{ borderColor: hexToRgba(accent, 0.35) }}
      aria-hidden
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url} alt="" className="h-6 w-6 object-contain opacity-95 sm:h-7 sm:w-7" />
    </div>
  );
}

function isGammaPlaceholderBody(text: string): boolean {
  const t = String(text ?? "")
    .trim()
    .toLowerCase();
  if (!t) return false;
  return (
    t.includes("add one short evidence line") ||
    t.includes("keep this point concise") ||
    t.includes("keep the metric context practical") ||
    t === "keep this point concise, specific, and useful."
  );
}

function normalizeCardIconKey(name: string, idx: number): string {
  const k = (name || "").toLowerCase().trim();
  const map: Record<string, string> = {
    handshake: "handshake",
    partners: "handshake",
    trust: "handshake",
    heart: "heart",
    care: "heart",
    philanthropy: "heart",
    flame: "flame",
    energy: "flame",
    passion: "flame",
    globe: "globe",
    global: "globe",
    world: "globe",
    spark: "spark",
    idea: "spark",
    innovation: "spark",
    target: "target",
    goal: "target",
    focus: "target",
  };
  return map[k] || ["handshake", "heart", "flame", "globe", "spark", "target"][idx % 6];
}

function CardGlyphIcon({ name, fallbackIdx = 0 }: { name: string; fallbackIdx?: number }) {
  const gid = useId().replace(/:/g, "");
  const stroke = `url(#${gid})`;
  const k = normalizeCardIconKey(name, fallbackIdx);
  return (
    <svg className="h-11 w-11" viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#67e8f9" />
          <stop offset="100%" stopColor="#f472b6" />
        </linearGradient>
      </defs>
      {k === "heart" ? (
        <path d="M12 20s-6.5-4.35-8.5-9.2A5.3 5.3 0 0 1 12 5.5a5.3 5.3 0 0 1 8.5 5.3C18.5 15.65 12 20 12 20z" />
      ) : k === "flame" ? (
        <path d="M12 2c1 3 4 4 4 8 0 3-2 5-4 6-2-1-4-3-4-6 0-4 3-5 4-8z" />
      ) : k === "globe" ? (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" />
        </>
      ) : k === "spark" ? (
        <path d="M13 2L3 14h8l-1 8 10-12h-8l1-8z" />
      ) : k === "target" ? (
        <>
          <circle cx="12" cy="12" r="9" />
          <circle cx="12" cy="12" r="5" />
          <circle cx="12" cy="12" r="2" />
        </>
      ) : (
        <path d="M8 11a4 4 0 0 1 8 0v1H8v-1z M6 12h12v2a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4v-2z" />
      )}
    </svg>
  );
}

/** AI-styled overlay actions: hover/focus on desktop; always visible when primary input has no hover (touch). */
function DeckImageAiControls({
  onEdit,
  onRemove,
}: {
  onEdit?: () => void;
  onRemove?: () => void;
}) {
  if (!onEdit && !onRemove) return null;
  return (
    <div
      className="pointer-events-none absolute right-1.5 top-1.5 z-30 flex flex-col gap-1 opacity-0 transition-opacity duration-200 group-hover/image:pointer-events-auto group-hover/image:opacity-100 group-focus-within/image:pointer-events-auto group-focus-within/image:opacity-100 [@media(hover:none)]:pointer-events-auto [@media(hover:none)]:opacity-100 sm:right-2 sm:top-2 sm:flex-row sm:items-stretch"
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
    >
      {onEdit ? (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onEdit();
          }}
          className="flex items-center justify-center gap-1 rounded-lg border border-violet-400/50 bg-gradient-to-r from-violet-600 via-fuchsia-600 to-violet-600 px-2 py-1.5 text-[10px] font-bold uppercase tracking-wide text-white shadow-lg shadow-violet-600/30 transition hover:brightness-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/90 sm:px-2.5"
          title="Open AI image tools"
        >
          <span className="text-[11px]" aria-hidden>
            ✦
          </span>
          <span className="hidden sm:inline">AI image</span>
        </button>
      ) : null}
      {onRemove ? (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
          className="flex items-center justify-center gap-1 rounded-lg border border-rose-400/45 bg-gradient-to-br from-rose-950/95 to-zinc-950/90 px-2 py-1.5 text-[10px] font-bold uppercase tracking-wide text-rose-100 shadow-md shadow-rose-900/40 transition hover:from-rose-900/95 hover:to-zinc-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/80 sm:px-2.5"
          title="Remove image from slide"
        >
          <span className="text-[11px] leading-none" aria-hidden>
            ✕
          </span>
          <span className="hidden sm:inline">Remove</span>
        </button>
      ) : null}
    </div>
  );
}

type Theme = {
  pageBg: string;
  cardBg: string;
  accent: string;
  body: string;
  titleGradientFrom: string;
  titleGradientTo: string;
  /** Plain title color when `gradientTitle` is off (matches template title color). */
  titleColor?: string;
  /** Muted line for key message (optional). */
  keyMuted?: string;
};

type Props = {
  slide: ApiSlide;
  theme: Theme;
  isSelected: boolean;
  onSelect: () => void;
  showChrome?: boolean;
  onCustomize?: () => void;
  onAiEdit?: () => void;
  onImageEdit?: () => void;
  /** Clear slide image (deck preview). */
  onImageRemove?: () => void;
  /** Remove slide chart + export snapshot (deck preview; hover control on chart). */
  onChartRemove?: () => void;
  /** When set, slide chart is free-positioned; commits placement + optional new PNG snapshot after drag/resize. */
  onChartPlacementCommit?: (slideId: string, placement: ChartPlacement, snapshotUrl: string) => void | Promise<void>;
  /** When set, title/bullets support inline formatting and persist to slide.content. */
  onRichContentPatch?: (slideId: string, patch: Partial<SlideContent>) => void | Promise<void>;
  /** Live stream / large preview: full container width, slightly larger type. */
  streamLargePreview?: boolean;
};

/**
 * Deck preview uses structured layouts only.
 * We do NOT map PPTX visualPlan (inch coords → %) here — that caused overlapping title/bullets at preview size.
 * PPTX export uses the same layout presets (see backend `gamma-export-pptx.ts`).
 */
export function GammaSlideRenderer({
  slide,
  theme,
  isSelected,
  onSelect,
  showChrome = true,
  onCustomize,
  onAiEdit,
  onImageEdit,
  onImageRemove,
  onChartRemove,
  onChartPlacementCommit,
  onRichContentPatch,
  streamLargePreview = false,
}: Props) {
  const [richToolbarActive, setRichToolbarActive] = useState(false);
  /** If the deck image URL 404s (e.g. deprecated hotlink), swap to deterministic Picsum. */
  const [imageLoadFailed, setImageLoadFailed] = useState(false);
  useEffect(() => {
    setImageLoadFailed(false);
  }, [slide.id, slide.content.generatedImageUrl]);

  const g = getMergedGammaStyle(slide) as GammaSlideStyle & {
    layoutPreset: NonNullable<GammaSlideStyle["layoutPreset"]>;
    fontSize: number;
    fontWeight: number;
  };
  const rawLayoutPreset = g.layoutPreset;
  const layoutPreset = normalizeGammaLayoutPreset(g.layoutPreset);
  const lineSpacing =
    typeof g.lineSpacing === "number" && Number.isFinite(g.lineSpacing) && g.lineSpacing > 0 ? g.lineSpacing : null;
  const paraAfterPt =
    typeof g.paraSpaceAfterPt === "number" && Number.isFinite(g.paraSpaceAfterPt) && g.paraSpaceAfterPt >= 0
      ? g.paraSpaceAfterPt
      : 8;
  const bodyAlign = g.textAlign ?? "left";
  // Legacy support: map old “lineHeight” to an approximate multiplier.
  const legacyLineHeightPt =
    typeof g.lineHeightPt === "number" && Number.isFinite(g.lineHeightPt) ? g.lineHeightPt : null;
  const legacyLineHeightPx =
    legacyLineHeightPt == null && typeof g.lineHeightPx === "number" && Number.isFinite(g.lineHeightPx) ? g.lineHeightPx : null;
  const bullets = Array.isArray(slide.content.bullets) ? (slide.content.bullets as string[]) : [];
  const maxBullets = layoutPreset === "three_cards" || layoutPreset === "stats_split" ? 3 : g.textPrimary ? 24 : 20;
  const bulletsDisplay = bullets.slice(0, maxBullets);
  const refs = Array.isArray(slide.content.references) ? (slide.content.references as string[]) : [];
  const keyMessage = typeof slide.content.keyMessage === "string" ? slide.content.keyMessage : "";
  const subtitle =
    typeof slide.content.subtitle === "string" && slide.content.subtitle.trim().length > 0
      ? slide.content.subtitle.trim()
      : "";
  const highlightLine =
    (typeof slide.content.highlight === "string" && slide.content.highlight.trim().length > 0
      ? slide.content.highlight.trim()
      : "") || keyMessage;
  /** Bottom takeaway line (key message first, else highlight). */
  const footerLine =
    keyMessage.trim() ||
    (typeof slide.content.highlight === "string" && slide.content.highlight.trim()
      ? slide.content.highlight.trim()
      : "");
  /** Full-width chrome (one line each): header = scope, footer = takeaway — with sensible fallbacks. */
  const rawHighlight = typeof slide.content.highlight === "string" ? slide.content.highlight.trim() : "";
  const chromeHeaderLine =
    subtitle ||
    (slide.title.length > 105 ? `${slide.title.slice(0, 102)}…` : slide.title);
  const chromeFooterLine =
    keyMessage.trim() ||
    rawHighlight ||
    (bulletsDisplay[0]
      ? bulletsDisplay[0].length > 110
        ? `${bulletsDisplay[0].slice(0, 107)}…`
        : bulletsDisplay[0]
      : "") ||
    chromeHeaderLine;
  /** Avoid duplicating the same line as the top chrome strip under the main title. */
  const showSubtitleBelowTitle = Boolean(subtitle && (!showChrome || subtitle.trim() !== chromeHeaderLine.trim()));
  const qualityScore =
    typeof slide.content.qualityScore === "number" && !Number.isNaN(slide.content.qualityScore)
      ? slide.content.qualityScore
      : undefined;
  const emphasisWords = g.emphasisWords ?? [];
  const bulletMarker = g.bulletMarker ?? "circle";
  const chart = (slide.content.chart ?? null) as ChartPayload | null;
  const chartSnapshotUrl =
    typeof slide.content.chartSnapshotUrl === "string" ? slide.content.chartSnapshotUrl.trim() : "";
  const floatingChart = Boolean(chart && chartSnapshotUrl);
  const chartInteractive = Boolean(onChartPlacementCommit);
  const generatedImageUrl = typeof slide.content.generatedImageUrl === "string" ? slide.content.generatedImageUrl : "";
  const generatedImageOptions = Array.isArray(slide.content.generatedImageOptions)
    ? (slide.content.generatedImageOptions as Array<{ imageUrl?: string }>)
    : [];
  const displayImageUrl = useMemo(() => {
    if (!generatedImageUrl) return "";
    if (imageLoadFailed) {
      const seed = Math.abs(hashOf(`${slide.id}:${generatedImageUrl}`)).toString(16).padStart(8, "0").slice(0, 24);
      return `https://picsum.photos/seed/${seed}/1280/720`;
    }
    return generatedImageUrl;
  }, [generatedImageUrl, imageLoadFailed, slide.id]);
  const slideIconMeta = slide.content.slideIcon as { url?: string; id?: string } | undefined;
  const slideIconUrlRaw =
    typeof slideIconMeta?.url === "string" && /^https?:\/\//i.test(slideIconMeta.url.trim())
      ? slideIconMeta.url.trim()
      : "";
  const slideIconUrlFromMeta =
    slideIconUrlRaw ||
    (typeof slideIconMeta?.id === "string" && slideIconMeta.id.trim()
      ? iconifySvgUrl(slideIconMeta.id.trim())
      : "");
  /** Older payloads / streaming gaps: no usable slideIcon — default glyph so preview still shows a topic badge. */
  const slideIconUrl =
    slideIconUrlFromMeta || (slide.title?.trim() ? iconifySvgUrl("mdi:lightbulb") : "");
  const showLayoutIcon = Boolean(slideIconUrl);
  const cardImageUrls = useMemo(() => {
    const urls = generatedImageOptions
      .map((o) => (typeof o?.imageUrl === "string" ? o.imageUrl.trim() : ""))
      .filter(Boolean);
    if (!urls.length && displayImageUrl) return [displayImageUrl, displayImageUrl, displayImageUrl];
    return urls.slice(0, 6);
  }, [generatedImageOptions, displayImageUrl]);
  const splitTitleSizeClass =
    slide.title.length > 78
      ? "text-base sm:text-lg md:text-xl"
      : slide.title.length > 52
        ? "text-lg sm:text-xl md:text-2xl"
        : "text-xl sm:text-2xl md:text-3xl";

  const cardBg = g.cardColor ?? theme.cardBg;
  const align =
    g.contentAlign === "top" ? "justify-start" : g.contentAlign === "bottom" ? "justify-end" : "justify-center";
  const maxW = streamLargePreview ? "max-w-none" : g.cardWidth === "M" ? "max-w-3xl" : "max-w-5xl";

  const titleClass = g.gradientTitle
    ? "bg-gradient-to-r from-rose-200 via-orange-200 to-amber-200 bg-clip-text text-transparent"
    : "";
  const plainTitleColor = theme.titleColor ?? theme.accent;
  const titleStyle =
    g.gradientTitle === true
      ? { wordBreak: "break-word" as const }
      : { wordBreak: "break-word" as const, color: plainTitleColor };

  const bodyPt = Math.min(24, Math.max(13, Math.round(g.fontSize * (streamLargePreview ? 1.16 : 1.02))));
  const derivedLineSpacing =
    lineSpacing != null
      ? Math.max(1.0, Math.min(2.2, lineSpacing))
      : legacyLineHeightPt != null
        ? Math.max(1.0, Math.min(2.2, legacyLineHeightPt / bodyPt))
        : legacyLineHeightPx != null
          ? Math.max(1.0, Math.min(2.2, legacyLineHeightPx / (bodyPt * 1.333)))
          : 1.25;
  // Prevent user-selected large font sizes from making the title collide with bullets.
  const titlePtCap = (layoutPreset === "hero_split" || layoutPreset === "two_column" ? 34 : 28) + (streamLargePreview ? 4 : 0);
  const titlePt = Math.min(titlePtCap, Math.max(bodyPt + 3, Math.round(bodyPt * 1.08)));
  const typoBody: CSSProperties = {
    fontFamily: g.fontFamily,
    fontWeight: g.fontWeight,
    fontSize: `${bodyPt}pt`,
  };
  const typoTitle: CSSProperties = {
    fontFamily: g.fontFamily,
    fontWeight: Math.max(g.fontWeight, 500),
    fontSize: `${titlePt}pt`,
  };
  const titleRuns = Array.isArray(slide.content.titleRuns) ? (slide.content.titleRuns as RichTextRun[]) : undefined;
  const bulletRuns = Array.isArray(slide.content.bulletRuns)
    ? (slide.content.bulletRuns as RichTextRun[][])
    : undefined;
  const richEdit = Boolean(onRichContentPatch);
  const titleFontClass = g.fontFamily ? "" : "font-display";

  const patchTitle = (runs: RichTextRun[]) => {
    void onRichContentPatch?.(slide.id, { titleRuns: runs, title: runsToPlain(runs) });
  };
  const patchBulletLine = (index: number, runs: RichTextRun[]) => {
    const nextBullets = bullets.slice();
    nextBullets[index] = runsToPlain(runs);
    const nextRuns: RichTextRun[][] = bullets.map((_, i) => {
      if (i === index) return runs;
      return bulletRuns?.[i]?.length ? bulletRuns[i]! : plainToRuns(bullets[i] ?? "");
    });
    void onRichContentPatch?.(slide.id, { bullets: nextBullets, bulletRuns: nextRuns });
  };

  return (
    <div
      className={[
        "group relative mx-auto w-full scroll-mt-24 transition-[box-shadow,transform] duration-200",
        maxW,
        streamLargePreview || g.fullBleed ? "px-0" : "px-2",
      ].join(" ")}
    >
      <div
        role="button"
        tabIndex={0}
        data-slide-preview-id={slide.id}
        onClick={onSelect}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onSelect();
          }
        }}
        className={[
          "relative flex w-full min-h-0 cursor-pointer flex-col overflow-hidden rounded-2xl border text-left shadow-2xl ring-offset-2 transition",
          "aspect-[16/9] focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/80",
          isSelected ? "ring-2 ring-amber-400/90" : "ring-transparent",
        ].join(" ")}
        style={{
          background: theme.pageBg,
          borderColor: hexToRgba(theme.accent, 0.22),
        }}
      >
        {qualityScore != null ? (
          <span
            className="pointer-events-none absolute right-2 top-2 z-20 rounded-full border px-2 py-0.5 text-[10px] font-semibold tabular-nums sm:right-3 sm:top-3 sm:text-[11px]"
            style={{
              borderColor: hexToRgba(theme.accent, 0.45),
              background: hexToRgba(cardBg, 0.92),
              color: hexToRgba(theme.body, 0.95),
            }}
            title="Slide quality score"
          >
            {qualityScore.toFixed(1)}
          </span>
        ) : null}
        {showChrome && chromeHeaderLine ? (
          <div
            className="pointer-events-none z-[4] shrink-0 border-b px-3 py-1.5 text-center text-[10px] font-medium leading-tight sm:px-4 sm:text-[11px]"
            style={{
              borderColor: hexToRgba(theme.accent, 0.22),
              background: hexToRgba(cardBg, 0.88),
              color: hexToRgba(theme.body, 0.82),
            }}
          >
            <span className="line-clamp-2 sm:line-clamp-1">{renderWithEmphasis(chromeHeaderLine, emphasisWords)}</span>
          </div>
        ) : null}
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        {rawLayoutPreset === "lf_movie_series" ? (
          <div className="relative min-h-0 flex-1 w-full overflow-hidden">
            {generatedImageUrl ? (
              <img
                src={displayImageUrl}
                alt="Cover background"
                className="absolute inset-0 h-full w-full object-cover object-center"
                onError={() => setImageLoadFailed(true)}
              />
            ) : (
              <div
                className="absolute inset-0"
                style={{
                  backgroundImage: `linear-gradient(145deg, ${hexToRgba(theme.accent, 0.35)}, ${hexToRgba(
                    theme.titleGradientTo,
                    0.15,
                  )} 60%, transparent)`,
                }}
              />
            )}
            <div className="absolute inset-0 bg-black/35" />
            <div className="relative z-10 flex h-full w-full flex-col items-center justify-center px-8 text-center">
              <h2
                className={`max-w-5xl text-[clamp(1.5rem,4vw,3.2rem)] font-semibold leading-tight text-white ${titleFontClass}`}
                style={{ ...typoTitle }}
              >
                {renderWithEmphasis(slide.title, emphasisWords)}
              </h2>
              {showSubtitleBelowTitle ? (
                <p className="mt-3 max-w-3xl text-sm font-medium text-white/85 sm:text-base">
                  {renderWithEmphasis(subtitle, emphasisWords)}
                </p>
              ) : null}
            </div>
          </div>
        ) : layoutPreset === "hero_split" || layoutPreset === "two_column" ? (
          <div
            className={`flex min-h-0 flex-1 w-full flex-row ${align} ${g.imagePlacement === "right" ? "flex-row-reverse" : ""}`}
          >
            {/* Visual column */}
            <div
              className={`relative h-full w-[38%] shrink-0 overflow-hidden rounded-2xl sm:w-[40%] ${g.imagePlacement === "right" ? "border-l" : "border-r"}`}
              style={
                g.imagePlacement === "right"
                  ? { borderLeftColor: hexToRgba(theme.accent, 0.28) }
                  : { borderRightColor: hexToRgba(theme.accent, 0.28) }
              }
            >
              {generatedImageUrl ? (
                <div className="group/image absolute inset-0 overflow-hidden rounded-2xl">
                  <img
                    src={displayImageUrl}
                    alt="Slide visual"
                    className="absolute inset-0 h-full w-full object-cover object-center"
                    onError={() => setImageLoadFailed(true)}
                  />
                  <DeckImageAiControls onEdit={onImageEdit} onRemove={onImageRemove} />
                </div>
              ) : (
                <>
                  <div
                    className="absolute inset-0"
                    style={{
                      backgroundImage: `linear-gradient(145deg, ${hexToRgba(theme.accent, 0.35)}, ${hexToRgba(
                        theme.titleGradientTo,
                        0.15,
                      )} 60%, transparent)`,
                    }}
                  />
                  <div className="absolute inset-0 flex items-center justify-center p-3">
                    <div
                      className="max-h-[85%] max-w-[90%] rounded-2xl opacity-80"
                      style={{
                        aspectRatio: "4/3",
                        background: `radial-gradient(circle at 30% 30%, ${hexToRgba(theme.accent, 0.5)}, transparent 70%)`,
                        boxShadow: `0 0 60px ${hexToRgba(theme.accent, 0.25)}`,
                      }}
                    />
                  </div>
                </>
              )}
              {refs[0] ? (
                <div
                  className="absolute bottom-2 left-2 right-2 line-clamp-2 text-center text-[9px] font-medium leading-tight sm:text-[10px]"
                  style={{ color: hexToRgba(theme.body, 0.55) }}
                >
                  {refs[0]}
                </div>
              ) : null}
            </div>

            {/* Copy column: flex stack so title never overlaps bullets */}
            <div
              className={[
                "relative flex min-h-0 min-w-0 flex-1 flex-col px-4 py-4 sm:px-6 sm:py-5",
                showLayoutIcon ? "pl-[3.25rem] sm:pl-14" : "",
              ].join(" ")}
              style={{ background: hexToRgba(cardBg, 0.94) }}
            >
              {showLayoutIcon ? <SlideTopicIcon url={slideIconUrl} accent={theme.accent} /> : null}
              {richEdit ? (
                <RichTextBlock
                  runs={titleRuns}
                  plain={slide.title}
                  className={`line-clamp-4 shrink-0 leading-snug ${splitTitleSizeClass} ${titleClass} ${titleFontClass} font-semibold`}
                  style={{ ...titleStyle, ...typoTitle }}
                  emphasisWords={titleRuns?.length ? [] : emphasisWords}
                  editable
                  onPatchRuns={patchTitle}
                  onRichUiChange={setRichToolbarActive}
                />
              ) : titleRuns?.length ? (
                <RichTextBlock
                  runs={titleRuns}
                  plain={slide.title}
                  className={`line-clamp-4 shrink-0 leading-snug ${splitTitleSizeClass} ${titleClass} ${titleFontClass} font-semibold`}
                  style={{ ...titleStyle, ...typoTitle }}
                  emphasisWords={emphasisWords}
                />
              ) : (
                <h2
                  className={`line-clamp-4 shrink-0 font-semibold leading-snug ${splitTitleSizeClass} ${titleClass} ${titleFontClass}`}
                  style={{ ...titleStyle, ...typoTitle }}
                >
                  {renderWithEmphasis(slide.title, emphasisWords)}
                </h2>
              )}
              {showSubtitleBelowTitle ? (
                <p
                  className="mt-1 line-clamp-2 shrink-0 text-[11px] font-medium leading-snug sm:text-xs"
                  style={{ color: hexToRgba(theme.body, 0.78) }}
                >
                  {renderWithEmphasis(subtitle, emphasisWords)}
                </p>
              ) : null}
              <div className="mt-2 min-h-0 flex-1 overflow-y-auto pr-1 [scrollbar-width:thin]">
                <ul
                  className="flex flex-col text-left leading-snug sm:leading-relaxed"
                  style={{
                    lineHeight: derivedLineSpacing,
                    gap: `${Math.max(0, Math.round(paraAfterPt * 1.333))}px`,
                    textAlign: bodyAlign as any,
                  }}
                >
                  {bulletsDisplay.map((b, i) => (
                    <li key={i} className="flex gap-2">
                      {bulletMarker === "circle" ? (
                        <span
                          className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full"
                          style={
                            g.gradientTitle
                              ? {
                                  backgroundImage:
                                    "linear-gradient(to bottom right, rgb(252 165 165), rgb(253 186 116))",
                                }
                              : { background: theme.accent }
                          }
                        />
                      ) : bulletMarker === "square" ? (
                        <span
                          className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-[2px]"
                          style={
                            g.gradientTitle
                              ? {
                                  backgroundImage:
                                    "linear-gradient(to bottom right, rgb(252 165 165), rgb(253 186 116))",
                                }
                              : { background: theme.accent }
                          }
                        />
                      ) : bulletMarker === "check" ? (
                        <span className="mt-0.5 shrink-0 text-[12px] font-bold leading-none" style={{ color: theme.accent }}>
                          ✓
                        </span>
                      ) : (
                        <span className="mt-0.5 shrink-0 text-[12px] font-bold leading-none" style={{ color: theme.accent }}>
                          →
                        </span>
                      )}
                      <RichTextBlock
                        runs={bulletRuns?.[i]}
                        plain={b}
                        className="min-w-0 text-[13px] sm:text-[14px]"
                        style={{ color: theme.body, ...typoBody, lineHeight: derivedLineSpacing, textAlign: bodyAlign as any }}
                        emphasisWords={bulletRuns?.[i]?.length ? [] : emphasisWords}
                        editable={richEdit}
                        onPatchRuns={richEdit ? (r) => patchBulletLine(i, r) : undefined}
                        onRichUiChange={setRichToolbarActive}
                      />
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        ) : layoutPreset === "three_cards" ? (
          <div className={`relative flex min-h-0 flex-1 flex-col overflow-hidden ${align}`}>
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#050a14] via-[#0a1022] to-[#020308]" />
            <div className="pointer-events-none absolute -left-[20%] top-[-10%] h-[55%] w-[75%] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(34,211,238,0.14),transparent_68%)] blur-3xl" />
            <div className="pointer-events-none absolute -right-[15%] bottom-[-5%] h-[50%] w-[60%] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(168,85,247,0.11),transparent_62%)] blur-3xl" />
            <div
              className="pointer-events-none absolute inset-0 opacity-[0.04]"
              style={{
                backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.55'/%3E%3C/svg%3E")`,
              }}
            />
            <div className="pointer-events-none absolute inset-0 shadow-[inset_0_0_100px_rgba(0,0,0,0.55)]" />
            <div className="relative z-10 flex min-h-0 flex-1 flex-col px-6 pb-5 pt-7 sm:px-10 sm:pb-6 sm:pt-8 md:px-16 md:pt-10">
              <h2
                className={`mx-auto max-w-[95%] shrink-0 text-center text-[clamp(1.35rem,3.6vw,2.75rem)] font-semibold leading-[1.12] tracking-tight text-white ${titleClass} ${titleFontClass}`}
                style={{ ...titleStyle, ...typoTitle }}
              >
                {renderWithEmphasis(slide.title, emphasisWords)}
              </h2>
              <div className="mt-8 grid min-h-0 flex-1 grid-cols-12 gap-6 md:mt-10 md:gap-8">
                {[0, 1, 2].map((i) => {
                  const line = bullets[i] ?? bullets[0] ?? "—";
                  const parsed = parseCardBulletLine(String(line), i);
                  const img = parsed.imageUrl || cardImageUrls[i];
                  const heading = (parsed.heading || "—").trim();
                  let body =
                    (parsed.body || "").trim() ||
                    highlightLine ||
                    (typeof slide.content.description === "string" ? slide.content.description : "") ||
                    "";
                  if (isGammaPlaceholderBody(body)) body = "";
                  const showBody = Boolean(body);
                  return (
                    <div
                      key={i}
                      className="group gamma-premium-card-enter relative col-span-12 flex min-h-0 flex-col overflow-hidden rounded-2xl border border-white/12 bg-white/[0.06] px-5 py-7 text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.1),0_14px_44px_rgba(0,0,0,0.42)] backdrop-blur-xl transition duration-300 ease-out sm:col-span-4 sm:px-6 sm:py-8 hover:z-[2] hover:scale-[1.02] hover:border-cyan-400/30 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_0_0_1px_rgba(34,211,238,0.12),0_20px_56px_rgba(0,0,0,0.5)]"
                    >
                      <div className="absolute left-0 top-0 h-[3px] w-full bg-gradient-to-r from-cyan-400/70 via-sky-400/50 to-fuchsia-500/60 opacity-90" />
                      <div className="pointer-events-none absolute inset-0 rounded-2xl bg-gradient-to-br from-white/[0.06] via-transparent to-fuchsia-500/[0.04] opacity-80" />
                      <div className="relative z-10 flex min-h-0 flex-1 flex-col items-center justify-center gap-1">
                        <div className="relative mb-5 flex h-[4.5rem] w-[4.5rem] shrink-0 items-center justify-center rounded-full border border-cyan-400/25 bg-gradient-to-br from-white/[0.08] to-white/[0.02] shadow-[0_0_28px_rgba(34,211,238,0.22),inset_0_1px_0_rgba(255,255,255,0.12)] transition duration-300 group-hover:scale-105 group-hover:shadow-[0_0_36px_rgba(34,211,238,0.38)]">
                          {img ? (
                            <img src={img} alt="" className="h-full w-full rounded-full object-cover object-center" />
                          ) : (
                            <span className="transition duration-300 group-hover:scale-110">
                              <CardGlyphIcon name={parsed.iconKey} fallbackIdx={i} />
                            </span>
                          )}
                        </div>
                        <h3
                          className={`line-clamp-3 max-w-[17rem] text-pretty text-[clamp(1.05rem,2.1vw,1.45rem)] font-semibold leading-snug text-white ${titleFontClass}`}
                        >
                          {renderWithEmphasis(heading, emphasisWords)}
                        </h3>
                        {showBody ? (
                          <>
                            <div className="mx-auto my-3 h-px w-12 bg-gradient-to-r from-transparent via-white/25 to-transparent" />
                            <p className="line-clamp-4 max-w-[18rem] text-pretty text-left text-[0.875rem] leading-relaxed text-slate-400 sm:text-[0.9375rem]">
                              {renderWithEmphasis(body, emphasisWords)}
                            </p>
                          </>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : layoutPreset === "stats_split" ? (
          <div className={`relative flex min-h-0 flex-1 flex-col overflow-hidden ${align}`}>
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#050a14] via-[#0a1022] to-[#020308]" />
            <div className="pointer-events-none absolute -left-[18%] top-[-8%] h-[52%] w-[70%] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(34,211,238,0.15),transparent_65%)] blur-3xl" />
            <div className="pointer-events-none absolute -right-[12%] bottom-[-8%] h-[48%] w-[58%] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(236,72,153,0.09),transparent_60%)] blur-3xl" />
            <div
              className="pointer-events-none absolute inset-0 opacity-[0.035]"
              style={{
                backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.5'/%3E%3C/svg%3E")`,
              }}
            />
            <div className="pointer-events-none absolute inset-0 shadow-[inset_0_0_100px_rgba(0,0,0,0.55)]" />
            <div className="relative z-10 flex min-h-0 flex-1 flex-col px-6 pb-5 pt-7 sm:px-10 sm:pb-6 sm:pt-8 md:px-16 md:pt-10">
              <h2
                className={`mx-auto mb-8 max-w-[95%] shrink-0 text-center text-[clamp(1.35rem,3.6vw,2.75rem)] font-semibold leading-[1.12] tracking-tight text-white sm:mb-10 ${titleClass} ${titleFontClass}`}
                style={{ ...titleStyle, ...typoTitle }}
              >
                {renderWithEmphasis(slide.title, emphasisWords)}
              </h2>
              <div className="grid min-h-0 flex-1 grid-cols-12 gap-6 md:gap-8">
                {[0, 1, 2].map((i) => {
                  const rawLine = bullets[i] ?? bulletsDisplay[i] ?? "—";
                  const fb =
                    (typeof slide.content.description === "string" ? slide.content.description : "") ||
                    highlightLine ||
                    "";
                  const { big, label, body } = parseStatBulletLine(String(rawLine), fb);
                  let sub = (body || "").trim() || (fb || "").trim();
                  if (isGammaPlaceholderBody(sub)) sub = "";
                  const showSub = Boolean(sub);
                  return (
                    <div
                      key={i}
                      className="group gamma-premium-card-enter relative col-span-12 flex min-h-0 flex-col overflow-hidden rounded-2xl border border-white/12 bg-white/[0.06] px-5 py-7 text-left shadow-[inset_0_1px_0_rgba(255,255,255,0.1),0_14px_44px_rgba(0,0,0,0.42)] backdrop-blur-xl transition duration-300 ease-out sm:col-span-4 sm:px-6 sm:py-8 hover:z-[2] hover:scale-[1.02] hover:border-cyan-400/28 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_0_0_1px_rgba(34,211,238,0.12),0_20px_56px_rgba(0,0,0,0.5)]"
                    >
                      <div className="absolute left-0 top-0 h-[3px] w-full bg-gradient-to-r from-cyan-400/75 via-sky-400/45 to-fuchsia-500/55" />
                      <div className="pointer-events-none absolute -left-2 -top-4 select-none font-bold tabular-nums leading-none text-transparent opacity-[0.14] sm:-left-1 sm:-top-6">
                        <span className="bg-gradient-to-br from-cyan-200/90 via-sky-300/80 to-fuchsia-400/70 bg-clip-text text-[4.5rem] sm:text-[5.5rem]">{big}</span>
                      </div>
                      <div className="relative z-10 pt-2">
                        <p
                          className={`text-pretty text-[clamp(1.05rem,2.2vw,1.5rem)] font-semibold leading-snug text-white ${titleFontClass}`}
                        >
                          {renderWithEmphasis(label, emphasisWords)}
                        </p>
                        {showSub ? (
                          <>
                            <div className="my-4 h-px w-full max-w-[14rem] bg-gradient-to-r from-cyan-400/35 via-white/15 to-transparent" />
                            <p className="line-clamp-4 text-pretty text-[0.875rem] leading-relaxed text-slate-400 sm:text-[0.9375rem]">
                              {renderWithEmphasis(sub, emphasisWords)}
                            </p>
                          </>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : bullets.length === 0 &&
          (slide.content as { layoutType?: string }).layoutType === "section_break" ? (
          <div
            className={[
              "relative flex min-h-0 flex-1 flex-col items-center justify-center px-8 py-10",
              showLayoutIcon ? "pt-14 sm:pt-16" : "",
            ].join(" ")}
            style={{ background: hexToRgba(cardBg, 0.95) }}
          >
            {showLayoutIcon ? <SlideTopicIcon url={slideIconUrl} accent={theme.accent} position="tc" /> : null}
            <h2
              className={`max-w-[95%] text-center text-2xl font-semibold leading-tight sm:text-4xl ${titleClass} ${titleFontClass}`}
              style={{ ...titleStyle, ...typoTitle }}
            >
              {renderWithEmphasis(slide.title, emphasisWords)}
            </h2>
            {subtitle ? (
              <p className="mt-3 max-w-xl text-center text-sm font-medium" style={{ color: hexToRgba(theme.body, 0.75) }}>
                {renderWithEmphasis(subtitle, emphasisWords)}
              </p>
            ) : null}
          </div>
        ) : (
          <div
            className={[
              `relative flex min-h-0 flex-1 flex-col overflow-hidden px-5 py-6 sm:px-10 sm:py-8 ${align}`,
              showLayoutIcon ? "pt-14 sm:pt-16" : "",
            ].join(" ")}
            style={{ background: hexToRgba(cardBg, 0.95) }}
          >
            {showLayoutIcon ? <SlideTopicIcon url={slideIconUrl} accent={theme.accent} position="tc" /> : null}
            {richEdit ? (
              <RichTextBlock
                runs={titleRuns}
                plain={slide.title}
                className={`${
                  g.textPrimary ? "line-clamp-4" : "line-clamp-3"
                } shrink-0 text-center leading-snug ${titleClass} ${titleFontClass} font-semibold`}
                style={{ ...titleStyle, ...typoTitle }}
                emphasisWords={titleRuns?.length ? [] : emphasisWords}
                editable
                onPatchRuns={patchTitle}
                onRichUiChange={setRichToolbarActive}
              />
            ) : titleRuns?.length ? (
              <RichTextBlock
                runs={titleRuns}
                plain={slide.title}
                className={`${
                  g.textPrimary ? "line-clamp-4" : "line-clamp-3"
                } shrink-0 text-center leading-snug ${titleClass} ${titleFontClass} font-semibold`}
                style={{ ...titleStyle, ...typoTitle }}
                emphasisWords={emphasisWords}
              />
              ) : (
              <h2
                className={`${
                  g.textPrimary ? "line-clamp-4" : "line-clamp-3"
                } shrink-0 text-center text-lg font-semibold leading-snug sm:text-2xl md:text-3xl ${titleClass} ${titleFontClass}`}
                style={{ ...titleStyle, ...typoTitle }}
              >
                {renderWithEmphasis(slide.title, emphasisWords)}
              </h2>
            )}
            {showSubtitleBelowTitle ? (
              <p
                className="mx-auto mt-2 max-w-4xl shrink-0 text-center text-xs font-medium leading-snug sm:text-sm"
                style={{ color: hexToRgba(theme.body, 0.78) }}
              >
                {renderWithEmphasis(subtitle, emphasisWords)}
              </p>
            ) : null}
            <div
              className={[
                "mx-auto min-h-0 w-full flex-1 overflow-y-auto px-1 [scrollbar-width:thin]",
                showSubtitleBelowTitle ? "mt-4" : "mt-5",
                streamLargePreview ? "max-w-none" : "max-w-5xl",
              ].join(" ")}
            >
              {(() => {
                const slideType = typeof slide.content.slideType === "string" ? slide.content.slideType.toLowerCase() : "";
                const visualPriority =
                  slide.content.visualPriority === "low" ||
                  slide.content.visualPriority === "medium" ||
                  slide.content.visualPriority === "high"
                    ? slide.content.visualPriority
                    : "medium";
                const contentDensity =
                  slide.content.contentDensity === "low" ||
                  slide.content.contentDensity === "medium" ||
                  slide.content.contentDensity === "high"
                    ? slide.content.contentDensity
                    : "medium";
                const premium = Boolean((slide.content as { premiumDeckIntent?: boolean }).premiumDeckIntent);
                const textPrimary = g.textPrimary === true;
                const shouldUseSupportImage = premium
                  ? !textPrimary && Boolean(generatedImageUrl)
                  : visualPriority === "high"
                    ? true
                    : slideType === "visual" || slideType === "hero" || slideType === "comparison" || slideType === "timeline"
                      ? true
                      : contentDensity === "high" || bulletsDisplay.length >= 6
                        ? false
                        : hashOf(`${slide.title}|${highlightLine}|${bulletsDisplay.join("|")}`) % 3 === 0;
                const hasImage = Boolean(generatedImageUrl) && shouldUseSupportImage;
                const imageOnLeft = g.imagePlacement
                  ? g.imagePlacement === "left"
                  : hashOf(`${slide.title}|${highlightLine}`) % 2 === 0;
                return (
                  <div
                    className={`grid min-h-0 items-stretch gap-4 sm:gap-5 ${hasImage ? "grid-cols-[minmax(0,34%)_minmax(0,1fr)]" : "grid-cols-1"}`}
                  >
                    {hasImage && imageOnLeft ? (
                      <div className="group/image relative min-h-36 w-full sm:min-h-40">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onImageEdit?.();
                          }}
                          className="block h-full min-h-36 w-full rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-400/80 sm:min-h-40"
                          title="Open AI image tools"
                        >
                          <img
                            src={displayImageUrl}
                            alt="Slide visual"
                            className="h-full min-h-36 w-full rounded-xl border border-white/10 object-cover object-center sm:min-h-40"
                            onError={() => setImageLoadFailed(true)}
                          />
                        </button>
                        <DeckImageAiControls onEdit={onImageEdit} onRemove={onImageRemove} />
                      </div>
                    ) : null}

                    <div className="flex min-h-0 min-w-0 flex-col justify-start">
                      {chart && !floatingChart ? (
                        <ChartRenderer
                          chart={chart}
                          className="mb-4"
                          chartContext={{
                            slideTitle: slide.title,
                            bullets: bulletsDisplay,
                            description:
                              typeof slide.content.description === "string" ? slide.content.description : undefined,
                          }}
                          actions={
                            onChartRemove
                              ? {
                                  onDelete: () => {
                                    void onChartRemove();
                                  },
                                }
                              : undefined
                          }
                        />
                      ) : null}
                      <ul
                        className="flex flex-col text-left leading-relaxed"
                        style={{
                          lineHeight: derivedLineSpacing,
                          gap: `${Math.max(0, Math.round(paraAfterPt * 1.333))}px`,
                          textAlign: bodyAlign as any,
                        }}
                      >
                        {bulletsDisplay.map((b, i) => (
                          <li key={i} className="flex gap-3">
                            {/* Bullet marker icon (replaces hardcoded 01/02/03 numbering). */}
                            {bulletMarker === "circle" ? (
                              <span
                                className="mt-1.5 shrink-0 h-2.5 w-2.5 rounded-full"
                                style={{ background: hexToRgba(theme.accent, 0.85) }}
                              />
                            ) : bulletMarker === "square" ? (
                              <span
                                className="mt-1.5 shrink-0 h-2.5 w-2.5 rounded-sm"
                                style={{ background: hexToRgba(theme.accent, 0.85) }}
                              />
                            ) : bulletMarker === "check" ? (
                              <span
                                className="mt-0.5 shrink-0 text-[12px] font-bold leading-none"
                                style={{ color: hexToRgba(theme.accent, 0.9) }}
                              >
                                ✓
                              </span>
                            ) : (
                              <span
                                className="mt-0.5 shrink-0 text-[12px] font-bold leading-none"
                                style={{ color: hexToRgba(theme.accent, 0.9) }}
                              >
                                →
                              </span>
                            )}
                            <RichTextBlock
                              runs={bulletRuns?.[i]}
                              plain={b}
                              className="min-w-0 text-sm sm:text-base"
                              style={{ color: theme.body, ...typoBody, lineHeight: derivedLineSpacing, textAlign: bodyAlign as any }}
                              emphasisWords={bulletRuns?.[i]?.length ? [] : emphasisWords}
                              editable={richEdit}
                              onPatchRuns={richEdit ? (r) => patchBulletLine(i, r) : undefined}
                              onRichUiChange={setRichToolbarActive}
                            />
                          </li>
                        ))}
                      </ul>
                    </div>

                    {hasImage && !imageOnLeft ? (
                      <div className="group/image relative min-h-36 w-full sm:min-h-40">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onImageEdit?.();
                          }}
                          className="block h-full min-h-36 w-full rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-400/80 sm:min-h-40"
                          title="Open AI image tools"
                        >
                          <img
                            src={displayImageUrl}
                            alt="Slide visual"
                            className="h-full min-h-36 w-full rounded-xl border border-white/10 object-cover object-center sm:min-h-40"
                            onError={() => setImageLoadFailed(true)}
                          />
                        </button>
                        <DeckImageAiControls onEdit={onImageEdit} onRemove={onImageRemove} />
                      </div>
                    ) : null}
                  </div>
                );
              })()}
            </div>
          </div>
        )}
        </div>
        {showChrome && chromeFooterLine ? (
          <div
            className="pointer-events-none z-20 shrink-0 border-t px-3 py-1.5 text-center text-[10px] font-semibold leading-tight sm:px-4 sm:text-[11px]"
            style={{
              borderColor: hexToRgba(theme.accent, 0.25),
              background: hexToRgba(cardBg, 0.9),
              color: theme.keyMuted ?? hexToRgba(theme.body, 0.92),
            }}
          >
            <span className="line-clamp-3 sm:line-clamp-2 md:line-clamp-1">{renderWithEmphasis(chromeFooterLine, emphasisWords)}</span>
          </div>
        ) : null}
        {floatingChart && chart ? (
          <SlideChartOverlay
            slideId={slide.id}
            chart={chart}
            placementProp={normalizeChartPlacement(slide.content.chartPlacement)}
            chartContext={{
              slideTitle: slide.title,
              bullets: bulletsDisplay,
              description: typeof slide.content.description === "string" ? slide.content.description : undefined,
            }}
            interactive={chartInteractive}
            accentRgba={hexToRgba(theme.accent, 0.55)}
            onCommit={(placement, snapshotUrl) => void onChartPlacementCommit?.(slide.id, placement, snapshotUrl)}
            onRemove={chartInteractive && onChartRemove ? () => void onChartRemove() : undefined}
          />
        ) : null}
      </div>

      {showChrome ? (
        <div className="pointer-events-none absolute -bottom-10 left-1/2 z-10 flex -translate-x-1/2 gap-2 opacity-0 transition group-hover:pointer-events-auto group-hover:opacity-100">
          <ToolbarBtn icon="+" title="Add block" onClick={() => {}} />
          <ToolbarBtn icon="✦" title="AI" onClick={onAiEdit} />
          <ToolbarBtn icon="▦" title="Layout" onClick={onCustomize} />
        </div>
      ) : null}
      <DeckRichFormattingToolbar active={richToolbarActive && !!onRichContentPatch} />
    </div>
  );
}

function ToolbarBtn({ icon, title, onClick }: { icon: string; title: string; onClick?: () => void }) {
  return (
    <button
      type="button"
      title={title}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.();
      }}
      className="pointer-events-auto flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-zinc-900/95 text-sm text-zinc-200 shadow-lg backdrop-blur hover:bg-zinc-800"
    >
      {icon}
    </button>
  );
}
