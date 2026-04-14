/** Iconify HTTP API — same shape as backend `icon_service.iconify_svg_url`. */

export function iconifySvgUrl(iconId: string, width = 40, height = 40): string {
  let s = (iconId || "mdi:lightbulb").trim();
  if (!s.includes(":")) s = `mdi:${s}`;
  const colon = s.indexOf(":");
  const prefix = colon > 0 ? s.slice(0, colon).trim() || "mdi" : "mdi";
  const name = colon >= 0 ? s.slice(colon + 1).trim() || "lightbulb" : "lightbulb";
  return `https://api.iconify.design/${prefix}.svg?icons=${encodeURIComponent(name)}&width=${width}&height=${height}`;
}
