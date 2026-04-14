"use client";

import React, { useMemo } from "react";
import { Icon } from "@iconify/react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const BG = "#0A0A0A";
const GOLD = "#F6CB04";
const WHITE = "#FFFFFF";
const PANEL = "#1A1A1A";
const GRID = "#333333";
const MUTED = "#a1a1aa";
const SENTIMENT_COLORS = ["#2E7D32", "#C62828", "#757575", "#BDB76B"];

const CANVAS_W = 960;
const CANVAS_H = 540;

const ROLE_TO_INDEX: Record<string, number> = {
  cover: 0,
  executive_summary: 1,
  data_views: 2,
  views_volume: 2,
  data_competitive: 3,
  competitive_benchmarking: 3,
  themes: 4,
  top_themes: 4,
  verbatims: 5,
  consumer_verbatims: 5,
};

function resolveSlideIndex(slide: FMOSSlide): number {
  const role = typeof slide.content?.slideRole === "string" ? slide.content.slideRole.toLowerCase() : "";
  if (role && ROLE_TO_INDEX[role] !== undefined) return ROLE_TO_INDEX[role];
  const i = slide.slideIndex;
  if (typeof i === "number" && Number.isFinite(i) && i >= 0 && i < 6) return Math.floor(i);
  return 0;
}

function imgOrPlaceholder(
  url: string | undefined | null,
  style: React.CSSProperties,
  fit: "cover" | "contain" = "cover",
): React.ReactNode {
  const u = typeof url === "string" ? url.trim() : "";
  if (u)
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={u} alt="" style={{ ...style, objectFit: fit }} />
    );
  return <div style={{ ...style, background: PANEL }} />;
}

/** Crime tape stripe — decorative element */
export function CrimeTape({ position = "top" }: { position?: "top" | "bottom" | "diagonal" }) {
  const text = "CRIME SCENE DO NOT CROSS  •  ";
  const repeated = text.repeat(20);
  return (
    <div
      style={{
        background: GOLD,
        color: BG,
        fontSize: 9,
        fontWeight: 700,
        fontFamily: "Arial, sans-serif",
        letterSpacing: 1,
        padding: "3px 0",
        whiteSpace: "nowrap",
        overflow: "hidden",
        transform: position === "diagonal" ? "rotate(-3deg) scaleX(1.1)" : undefined,
        position: "absolute",
        left: 0,
        right: 0,
        zIndex: 10,
        ...(position === "top" ? { top: 0 } : { bottom: 0 }),
      }}
    >
      {repeated}
    </div>
  );
}

export interface FMOSSlide {
  id: string;
  slideIndex: number;
  content: Record<string, unknown>;
  title?: string;
}

export interface FMOSSlideRendererProps {
  slide: FMOSSlide;
  isSelected?: boolean;
  onClick?: () => void;
  scale?: number;
}

function Slide1Cover({ content }: { content: Record<string, unknown> }) {
  const filmTitle =
    String(content.filmTitle || content.reportTitle || content.title || "TRAILER REPORT").toUpperCase();
  const topic = String(content.topic || content.dateRange || content.tagline || "").trim();
  const tagline = String(content.tagline || content.subtitle || "").trim();
  const imageUrl = String(content.imageUrl || content.generatedImageUrl || content.bgImageUrl || "").trim();

  return (
    <div style={{ position: "relative", width: CANVAS_W, height: CANVAS_H, background: BG, overflow: "hidden" }}>
      {imageUrl ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imageUrl}
            alt=""
            style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }}
          />
          <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.7)" }} />
        </>
      ) : (
        <div style={{ position: "absolute", inset: 0, background: BG }} />
      )}
      <CrimeTape position="top" />
      <div
        style={{
          position: "absolute",
          left: 48,
          right: 48,
          bottom: 72,
          textAlign: "center",
        }}
      >
        <div style={{ width: 200, height: 2, background: GOLD, margin: "0 auto 16px" }} />
        <div style={{ fontFamily: "Arial, sans-serif", fontWeight: 700, fontSize: 52, color: GOLD, lineHeight: 1.1 }}>
          {filmTitle}
        </div>
        {topic ? (
          <div style={{ marginTop: 12, fontSize: 20, color: WHITE, fontFamily: "Arial, sans-serif" }}>{topic}</div>
        ) : null}
        {tagline && tagline !== topic ? (
          <div style={{ marginTop: 8, fontSize: 16, color: MUTED, fontFamily: "Arial, sans-serif" }}>{tagline}</div>
        ) : null}
      </div>
      <div
        style={{
          position: "absolute",
          bottom: 8,
          right: 12,
          fontSize: 10,
          color: "rgba(255,255,255,0.6)",
          fontFamily: "Arial, sans-serif",
        }}
      >
        ListenFirst
      </div>
      <div style={{ position: "absolute", bottom: 40, left: -20, right: -20, transform: "rotate(-2deg)" }}>
        <CrimeTape position="bottom" />
      </div>
    </div>
  );
}

function Slide2ExecutiveSummary({ content }: { content: Record<string, unknown> }) {
  const points = Array.isArray(content.summaryPoints)
    ? (content.summaryPoints as string[])
    : Array.isArray(content.bullets)
      ? (content.bullets as string[]).map(String)
      : [];
  const imageUrl = String(content.imageUrl || content.generatedImageUrl || content.rightPanelImageUrl || "").trim();

  return (
    <div style={{ position: "relative", width: CANVAS_W, height: CANVAS_H, background: BG, display: "flex" }}>
      <div style={{ width: "60%", padding: "28px 32px", position: "relative", boxSizing: "border-box" }}>
        <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 2, background: GOLD, marginBottom: 8 }} />
        <div style={{ fontFamily: "Arial, sans-serif", fontWeight: 700, fontSize: 18, color: GOLD, margin: "0 0 8px 0" }}>
          EXECUTIVE SUMMARY
        </div>
        <div style={{ width: 120, height: 2, background: GOLD, marginBottom: 16 }} />
        <ul style={{ margin: 0, padding: 0, listStyle: "none" }}>
          {(points.length ? points : ["—"]).slice(0, 8).map((p, i) => (
            <li
              key={i}
              style={{
                fontFamily: "Arial, sans-serif",
                fontSize: 16,
                color: WHITE,
                lineHeight: 1.55,
                marginBottom: 12,
                paddingLeft: 12,
                borderLeft: `3px solid ${GOLD}`,
              }}
            >
              <span style={{ color: GOLD, marginRight: 8 }}>▶</span>
              {p}
            </li>
          ))}
        </ul>
      </div>
      <div style={{ width: "40%", position: "relative", overflow: "hidden" }}>
        {imgOrPlaceholder(imageUrl, { position: "absolute", inset: 0, width: "100%", height: "100%" }, "contain")}
        <div
          style={{
            position: "absolute",
            top: "20%",
            left: -40,
            width: 120,
            height: 8,
            background: GOLD,
            opacity: 0.6,
            transform: "rotate(-45deg)",
          }}
        />
      </div>
    </div>
  );
}

function Slide3ViewsVolume({ content }: { content: Record<string, unknown> }) {
  const platformIcon = (name: string): string => {
    const s = (name || "").toLowerCase();
    if (s.includes("youtube")) return "mdi:youtube";
    if (s.includes("tiktok")) return "simple-icons:tiktok";
    if (s.includes("insta")) return "mdi:instagram";
    if (s.includes("face")) return "mdi:facebook";
    if (s.includes("reddit")) return "mdi:reddit";
    if (s === "x" || s.includes("twitter")) return "simple-icons:x";
    return "mdi:web";
  };
  const platformColor = (name: string): string => {
    const s = (name || "").toLowerCase();
    if (s.includes("youtube")) return "#FF4D4F";
    if (s.includes("tiktok")) return "#7DF9FF";
    if (s.includes("insta")) return "#E1306C";
    if (s.includes("face")) return "#4C8BF5";
    if (s.includes("reddit")) return "#FF6A33";
    if (s === "x" || s.includes("twitter")) return "#FFFFFF";
    return "#F6CB04";
  };
  const cleanTotal = (v: string, fallback: string) => {
    const m = String(v || "").match(/\d[\d,]*(?:\.\d+)?/);
    return m?.[0] || fallback;
  };
  const cleanPct = (v: string) => {
    const m = String(v || "").match(/\d+(?:\.\d+)?/);
    return m ? `${m[0]}%` : "0%";
  };
  type Plat = { name?: string; pct?: string };
  const vd = content.viewsData as { total?: string; platforms?: Plat[] } | undefined;
  const md = content.mentionsData as { total?: string; platforms?: Plat[] } | undefined;
  const sd = content.sentimentData as
    | { positive?: number; negative?: number; neutral?: number; mixed?: number }
    | undefined;

  const viewPlatforms = useMemo(() => {
    if (vd?.platforms?.length) return vd.platforms.slice(0, 5);
    return [
      { name: "YouTube", pct: "34%" },
      { name: "TikTok", pct: "25%" },
      { name: "Instagram", pct: "23%" },
      { name: "Facebook", pct: "11%" },
      { name: "X", pct: "7%" },
    ];
  }, [vd]);

  const mentionPlatforms = useMemo(() => {
    if (md?.platforms?.length) return md.platforms.slice(0, 6);
    return [
      { name: "Twitter", pct: "37%" },
      { name: "Reddit", pct: "30%" },
      { name: "Instagram", pct: "12%" },
      { name: "Facebook", pct: "11%" },
      { name: "TikTok", pct: "8%" },
      { name: "YouTube", pct: "3%" },
    ];
  }, [md]);

  const viewsTotal = cleanTotal(String(vd?.total || ""), "29,675,913");
  const mentionsTotal = cleanTotal(String(md?.total || ""), "13,527");

  const pieData = useMemo(() => {
    const p = sd?.positive ?? 0.59;
    const n = sd?.negative ?? 0.22;
    const u = sd?.neutral ?? 0.09;
    const m = sd?.mixed ?? 0.1;
    return [
      { name: "Positive", value: Math.round(p * 1000) / 10, fill: SENTIMENT_COLORS[0] },
      { name: "Negative", value: Math.round(n * 1000) / 10, fill: SENTIMENT_COLORS[1] },
      { name: "Neutral", value: Math.round(u * 1000) / 10, fill: SENTIMENT_COLORS[2] },
      { name: "Mixed", value: Math.round(m * 1000) / 10, fill: SENTIMENT_COLORS[3] },
    ];
  }, [sd]);

  const imageUrl = String(content.generatedImageUrl || content.leftPanelImageUrl || "").trim();

  const panel: React.CSSProperties = {
    background: PANEL,
    borderRadius: 2,
    padding: "8px 10px",
    boxSizing: "border-box",
  };

  return (
    <div
      style={{
        position: "relative",
        width: CANVAS_W,
        height: CANVAS_H,
        background: BG,
        display: "flex",
        flexDirection: "column",
        fontFamily: "Arial, sans-serif",
        overflow: "hidden",
      }}
    >
      {/* Row 1 — Views volumes */}
      <div style={{ flex: "0 0 148px", padding: "6px 10px 4px", boxSizing: "border-box" }}>
        <div style={{ fontWeight: 700, fontSize: 15, color: GOLD, marginBottom: 6 }}>VIEWS VOLUMES</div>
        <div style={{ display: "flex", gap: 8, alignItems: "stretch", height: 110 }}>
          <div style={{ ...panel, width: 280, display: "flex", flexDirection: "column", justifyContent: "center" }}>
            <div style={{ fontSize: 10, color: WHITE, letterSpacing: 0.5 }}>GLOBAL VIEWS</div>
            <div style={{ fontSize: 22, fontWeight: 700, color: GOLD, lineHeight: 1.1 }}>{viewsTotal}</div>
          </div>
          <div style={{ ...panel, flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 10, color: WHITE, marginBottom: 6 }}>BY PLATFORM</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10, justifyContent: "space-around" }}>
              {viewPlatforms.map((p, i) => (
                <div key={i} style={{ textAlign: "left", minWidth: 62, display: "flex", alignItems: "center", gap: 6 }}>
                  <Icon
                    icon={platformIcon(String(p.name || ""))}
                    width={22}
                    height={22}
                    style={{ color: platformColor(String(p.name || "")), flex: "0 0 auto" }}
                  />
                  <div style={{ lineHeight: 1 }}>
                    <div style={{ fontSize: 15, fontWeight: 700, color: WHITE }}>{cleanPct(String(p.pct || "")).replace("%", "")}</div>
                    <div style={{ fontSize: 9, color: MUTED }}>%</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Row 2 — Conversation volumes */}
      <div style={{ flex: "0 0 148px", padding: "4px 10px 4px", boxSizing: "border-box" }}>
        <div style={{ fontWeight: 700, fontSize: 15, color: GOLD, marginBottom: 6 }}>CONVERSATION VOLUMES</div>
        <div style={{ display: "flex", gap: 8, alignItems: "stretch", height: 110 }}>
          <div style={{ ...panel, width: 280, display: "flex", flexDirection: "column", justifyContent: "center" }}>
            <div style={{ fontSize: 10, color: WHITE, letterSpacing: 0.5 }}>GLOBAL MENTIONS</div>
            <div style={{ fontSize: 22, fontWeight: 700, color: GOLD, lineHeight: 1.1 }}>{mentionsTotal}</div>
          </div>
          <div style={{ ...panel, flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 10, color: WHITE, marginBottom: 6 }}>BY PLATFORM</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "space-around" }}>
              {mentionPlatforms.map((p, i) => (
                <div key={i} style={{ textAlign: "left", minWidth: 60, display: "flex", alignItems: "center", gap: 6 }}>
                  <Icon
                    icon={platformIcon(String(p.name || ""))}
                    width={21}
                    height={21}
                    style={{ color: platformColor(String(p.name || "")), flex: "0 0 auto" }}
                  />
                  <div style={{ lineHeight: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: WHITE }}>{cleanPct(String(p.pct || "")).replace("%", "")}</div>
                    <div style={{ fontSize: 9, color: MUTED }}>%</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom — scene + sentiment donut (matches export) */}
      <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "row" }}>
        <div style={{ width: "59%", position: "relative", overflow: "hidden", background: PANEL }}>
          {imgOrPlaceholder(imageUrl, { position: "absolute", inset: 0, width: "100%", height: "100%" }, "contain")}
        </div>
        <div
          style={{
            width: "41%",
            padding: "8px 10px",
            boxSizing: "border-box",
            display: "flex",
            flexDirection: "column",
            alignItems: "stretch",
            background: BG,
          }}
        >
          <div style={{ fontWeight: 700, fontSize: 13, color: GOLD, marginBottom: 4, textAlign: "center" }}>
            CONVERSATION SENTIMENT
          </div>
          <div style={{ flex: 1, minHeight: 120, width: "100%" }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={38}
                  outerRadius={68}
                  paddingAngle={2}
                >
                  {pieData.map((entry, i) => (
                    <Cell key={i} fill={entry.fill} stroke="transparent" />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(v) => [`${v}%`, "Share"]}
                  contentStyle={{ background: PANEL, border: `1px solid ${GRID}`, color: WHITE }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "center",
              gap: "6px 10px",
              marginTop: 4,
            }}
          >
            {["POSITIVE", "NEGATIVE", "NEUTRAL", "MIXED"].map((lab, i) => (
              <div key={lab} style={{ display: "flex", alignItems: "center", gap: 4 }}>
                <span style={{ width: 8, height: 8, background: SENTIMENT_COLORS[i], borderRadius: 1 }} />
                <span style={{ fontSize: 9, color: WHITE, fontWeight: 600 }}>{lab}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function Slide4CompetitiveBenchmarking({ content }: { content: Record<string, unknown> }) {
  type Row = { rank: number; title: string; value: string };
  const headline = String(content.headline || "COMPETITIVE BENCHMARKING").trim();
  const filmTitle = String(content.filmTitle || "The Sheep Detectives").trim();
  const highlightTitle = `${filmTitle} T2`.toLowerCase();

  const fromTripleRows = (raw: unknown): Row[] => {
    if (!Array.isArray(raw)) return [];
    return raw
      .map((r: unknown, i) => {
        if (!Array.isArray(r)) return null;
        return {
          rank: Number(r[0]) || i + 1,
          title: String(r[1] ?? "—"),
          value: String(r[2] ?? "0"),
        } as Row;
      })
      .filter((x): x is Row => Boolean(x));
  };

  const videoRowsPrimary = fromTripleRows(content.videoViewsData);
  const videoRowsAlt = fromTripleRows((content as { video_views_data?: unknown }).video_views_data);
  const convRowsPrimary = fromTripleRows(content.convVolumeData);
  const convRowsAlt = fromTripleRows((content as { conv_volume_data?: unknown }).conv_volume_data);

  const fallbackVideo: Row[] = [
    { rank: 1, title: "Mickey 17 T2", value: "37,049,893" },
    { rank: 2, title: `${filmTitle} T2`, value: "29,675,913" },
    { rank: 3, title: `${filmTitle} T1`, value: "26,494,685" },
    { rank: 4, title: "The Long Walk T2", value: "16,699,271" },
    { rank: 5, title: "Trap T2", value: "14,862,810" },
  ];
  const fallbackConv: Row[] = [
    { rank: 1, title: "Mickey 17 T2", value: "71,979" },
    { rank: 2, title: "Civil War T2", value: "35,561" },
    { rank: 3, title: "Trap T2", value: "33,279" },
    { rank: 4, title: "Mercy T1", value: "27,471" },
    { rank: 5, title: `${filmTitle} T2`, value: "13,527" },
  ];

  const leftRows = (videoRowsPrimary.length ? videoRowsPrimary : videoRowsAlt.length ? videoRowsAlt : fallbackVideo).slice(0, 10);
  const rightRows = (convRowsPrimary.length ? convRowsPrimary : convRowsAlt.length ? convRowsAlt : fallbackConv).slice(0, 10);

  const renderTable = (title: string, rows: Row[]) => (
    <div style={{ width: "49%", minWidth: 0 }}>
      <div style={{ color: GOLD, fontSize: 14, fontWeight: 700, marginBottom: 6 }}>{title}</div>
      <div style={{ border: "1px solid #2b2b2b" }}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "44px 1fr 150px",
            background: "#101010",
            color: WHITE,
            fontSize: 11,
            fontWeight: 700,
            borderBottom: "1px solid #2b2b2b",
          }}
        >
          <div style={{ padding: "6px 8px", textAlign: "center" }}>#</div>
          <div style={{ padding: "6px 8px" }}>TITLE</div>
          <div style={{ padding: "6px 8px", textAlign: "right" }}>{title.includes("VIEWS") ? "VIEWS" : "CONV."}</div>
        </div>
        {rows.map((r, idx) => {
          const highlighted = String(r.title).toLowerCase().includes(highlightTitle);
          return (
            <div
              key={`${title}-${idx}-${r.rank}`}
              style={{
                display: "grid",
                gridTemplateColumns: "44px 1fr 150px",
                borderBottom: idx < rows.length - 1 ? "1px solid #242424" : "none",
                background: highlighted ? GOLD : idx % 2 ? "#0e0e0e" : BG,
                color: highlighted ? "#0A0A0A" : WHITE,
                fontSize: 12,
                fontWeight: highlighted ? 700 : 500,
              }}
            >
              <div style={{ padding: "6px 8px", textAlign: "center" }}>{r.rank}</div>
              <div style={{ padding: "6px 8px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.title}</div>
              <div style={{ padding: "6px 8px", textAlign: "right" }}>{r.value}</div>
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <div
      style={{
        position: "relative",
        width: CANVAS_W,
        height: CANVAS_H,
        background: BG,
        padding: "22px 26px",
        boxSizing: "border-box",
        fontFamily: "Arial, sans-serif",
      }}
    >
      <div style={{ color: WHITE, fontWeight: 700, fontSize: 18, marginBottom: 18 }}>{headline}</div>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 14 }}>
        {renderTable("24-HOUR VIDEO VIEWS", leftRows)}
        {renderTable("24-HOUR CONVERSATION VOLUME", rightRows)}
      </div>
    </div>
  );
}

function Slide5TopThemes({ content }: { content: Record<string, unknown> }) {
  const headline = String(content.headline || "TOP CONVERSATION THEMES").trim();
  const raw = content.themes;
  let items: { heading: string; body: string }[] = [];
  if (Array.isArray(raw)) {
    items = raw
      .map((t: unknown) => {
        const o = t as Record<string, unknown>;
        const heading = String(o.heading || o.label || o.title || "").trim();
        const body = String(o.body || o.description || "").trim();
        return { heading, body };
      })
      .filter((x) => x.heading || x.body);
  }
  if (!items.length) {
    items = [
      { heading: "IMPROVED TRAILER RECEPTION", body: "Audience response is positive and highly engaged." },
      { heading: "PROMISING PACING", body: "Viewers describe momentum as energetic and cohesive." },
      { heading: "SUPPORTING TALENT DRAW", body: "Cast discussion drives broad social traction." },
      { heading: "AI STORYLINE INTRIGUE", body: "Fans are curious about mystery and character arcs." },
    ];
  }
  const imageUrl = String(content.imageUrl || content.generatedImageUrl || content.rightPanelImageUrl || "").trim();

  return (
    <div style={{ position: "relative", width: CANVAS_W, height: CANVAS_H, background: GOLD, overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: "70.3%", background: BG }} />
      <div style={{ position: "absolute", right: 0, top: 0, bottom: 0, width: "29.7%", background: PANEL }}>
        {imgOrPlaceholder(imageUrl, { position: "absolute", inset: 0, width: "100%", height: "100%" }, "contain")}
      </div>

      <div style={{ position: "absolute", left: 36, top: 18, right: 302 }}>
        <div style={{ fontFamily: "Arial, sans-serif", fontWeight: 700, fontSize: 18, color: WHITE }}>{headline}</div>
      </div>

      <div style={{ position: "absolute", left: 24, right: 300, top: 62, bottom: 12 }}>
        {items.slice(0, 4).map((it, i) => (
          <div key={i} style={{ display: "flex", alignItems: "flex-start", marginBottom: i < 3 ? 16 : 0, minHeight: 102 }}>
            <div
              style={{
                width: 54,
                fontFamily: "Arial, sans-serif",
                fontSize: 66,
                lineHeight: 0.92,
                color: "#FFFFFF",
                opacity: 0.95,
                textAlign: "center",
                marginRight: 12,
              }}
            >
              {i + 1}
            </div>
            <div style={{ flex: 1, paddingTop: 4 }}>
              <div style={{ fontFamily: "Arial, sans-serif", fontWeight: 700, fontSize: 16, color: GOLD, marginBottom: 4 }}>
                {it.heading.toUpperCase()}
              </div>
              <div style={{ fontFamily: "Arial, sans-serif", fontSize: 13, lineHeight: 1.35, color: WHITE }}>{it.body}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Slide6ConsumerVerbatims({ content }: { content: Record<string, unknown> }) {
  const imageUrl = String(content.imageUrl || content.generatedImageUrl || content.leftImageUrl || "").trim();
  const raw = content.verbatims;
  let quotes: string[] = [];
  if (Array.isArray(raw)) {
    quotes = raw
      .map((v: unknown) => {
        if (typeof v === "string") return v.trim();
        const o = v as Record<string, unknown>;
        return String(o.quote ?? o.text ?? "").trim();
      })
      .filter(Boolean);
  }
  if (!quotes.length) {
    quotes = [
      "This trailer is way better than expected.",
      "Looks great, this might be our favorite.",
      "I'm definitely going to see this opening weekend.",
      "The mystery and cast chemistry really work together.",
      "Visuals are super polished and cinematic.",
      "Pacing feels much stronger than the first trailer.",
    ];
  }

  const GRID_COLS = 3;
  const GRID_ROWS = 4;
  const maxQuotes = GRID_COLS * GRID_ROWS;
  const shown = quotes.slice(0, maxQuotes);

  return (
    <div
      style={{
        position: "relative",
        width: CANVAS_W,
        height: CANVAS_H,
        background: BG,
        overflow: "hidden",
        fontFamily: "Arial, sans-serif",
      }}
    >
      <div style={{ position: "absolute", left: 36, top: 18, color: WHITE, fontWeight: 700, fontSize: 18 }}>CONSUMER VERBATIMS</div>

      {/* Bottom-left image block (matches FMOS export composition) */}
      <div style={{ position: "absolute", left: 0, top: 170, width: 458, height: 370, background: PANEL, overflow: "hidden" }}>
          {imgOrPlaceholder(imageUrl, { position: "absolute", inset: 0, width: "100%", height: "100%" }, "contain")}
      </div>

      {/* Quote grid on the right/top area */}
      <div
        style={{
          position: "absolute",
          left: 490,
          top: 24,
          width: 452,
          height: 500,
          display: "grid",
          gridTemplateColumns: "repeat(3, 1fr)",
          gridTemplateRows: "repeat(4, 1fr)",
          gap: 8,
        }}
      >
        {Array.from({ length: maxQuotes }).map((_, i) => {
          const q = shown[i];
          return (
            <div key={i} style={{ padding: "6px 6px 2px 6px", color: WHITE, fontSize: 12, lineHeight: 1.35 }}>
              {q ? (q.startsWith('"') ? q : `"${q}"`) : ""}
            </div>
          );
        })}
      </div>

      {/* subtle lower rule like template footer area */}
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 2, background: "#111" }} />
    </div>
  );
}

function SlideFallback() {
  return (
    <div
      style={{
        width: CANVAS_W,
        height: CANVAS_H,
        background: BG,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        color: MUTED,
        fontFamily: "Arial, sans-serif",
        fontSize: 14,
      }}
    >
      FMOS slide
    </div>
  );
}

const FMOS_SLIDE_COMPONENTS = [
  Slide1Cover,
  Slide2ExecutiveSummary,
  Slide3ViewsVolume,
  Slide4CompetitiveBenchmarking,
  Slide5TopThemes,
  Slide6ConsumerVerbatims,
];

export function FMOSSlideRenderer({ slide, isSelected, onClick, scale = 1 }: FMOSSlideRendererProps) {
  const index = resolveSlideIndex(slide);
  const SlideComponent = FMOS_SLIDE_COMPONENTS[index] ?? SlideFallback;

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onClick?.();
        }
      }}
      style={{
        width: CANVAS_W * scale,
        height: CANVAS_H * scale,
        position: "relative",
        cursor: onClick ? "pointer" : "default",
        outline: isSelected ? `3px solid ${GOLD}` : "none",
        fontFamily: "Arial, sans-serif",
        overflow: "hidden",
        background: BG,
        borderRadius: 8,
      }}
    >
      <div
        style={{
          width: CANVAS_W,
          height: CANVAS_H,
          transform: `scale(${scale})`,
          transformOrigin: "top left",
        }}
      >
        <React.Suspense fallback={<SlideFallback />}>
          <SlideComponent content={slide.content ?? {}} />
        </React.Suspense>
      </div>
    </div>
  );
}
