import type { jsPDF as JsPDF } from "jspdf";
import { cityHref, profileHref, type CityData } from "./city-data";
import { legLabel, type Itinerary, type ItineraryStop } from "./itinerary";

type Rgb = [number, number, number];

const PAGE_W = 595.28;
const PAGE_H = 841.89;
const M = 48;
const W = PAGE_W - M * 2;
const TOP = 56;
const BOTTOM = PAGE_H - 64;
/** The stop's text sits right of its numbered dot. */
const COL = M + 34;
const COL_W = W - 34;

const INK: Rgb = [23, 23, 23];
const MUTED: Rgb = [107, 104, 99];
const PAPER: Rgb = [246, 241, 233];
const LOGO = { src: "/INDI-logo-lockup.png", w: 1012, h: 361 };

/** The PDF's built-in fonts only know Windows-1252: anything else would print as garbage. */
const CP1252_EXTRA = "€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ";
function plain(text: string) {
  return text
    .replace(/→/g, "-")
    .replace(/[^\x00-\xff]/g, (char) => (CP1252_EXTRA.includes(char) ? char : ""));
}

let probe: CanvasRenderingContext2D | null = null;
const colors = new Map<string, Rgb>();

/** Locals' colors are oklch; the PDF wants sRGB, so the browser converts them. */
function rgbOf(color: string, fallback: Rgb): Rgb {
  const known = colors.get(color);
  if (known) return known;
  probe ??= document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  if (!probe) return fallback;
  probe.fillStyle = "#010203";
  probe.fillStyle = color;
  if (probe.fillStyle === "#010203") return fallback;
  probe.clearRect(0, 0, 1, 1);
  probe.fillRect(0, 0, 1, 1);
  const [r, g, b] = probe.getImageData(0, 0, 1, 1).data;
  const rgb: Rgb = [r, g, b];
  colors.set(color, rgb);
  return rgb;
}

let assets: Promise<[typeof import("jspdf"), Uint8Array | null]> | null = null;

/** Starts fetching the library and the logo, so the PDF is quick once the email is in. */
export function preloadItineraryPdf() {
  assets ??= Promise.all([
    import("jspdf"),
    fetch(LOGO.src)
      .then((res) => (res.ok ? res.arrayBuffer() : null))
      .then((buf) => (buf ? new Uint8Array(buf) : null))
      .catch(() => null),
  ]);
  assets.catch(() => {
    assets = null;
  });
  return assets;
}

export function itineraryFileName(city: CityData) {
  return `INDI-itinerario-${city.slug}.pdf`;
}

export async function downloadItineraryPdf(city: CityData, it: Itinerary, summary: string) {
  const [{ jsPDF }, logo] = await preloadItineraryPdf();
  const doc = new jsPDF({ unit: "pt", format: "a4", compress: true });
  doc.setProperties({ title: `Il tuo itinerario · INDI ${city.name}`, author: "INDI", subject: summary });
  const origin = window.location.origin;

  let y = header(doc, city, summary, logo);
  for (const stop of it.stops) {
    const h = stopBlock(doc, stop, y, false);
    if (y + h > BOTTOM) {
      doc.addPage();
      y = TOP;
    }
    y += stopBlock(doc, stop, y, true);
  }

  if (it.locals.length) {
    const headingAndFirstRow = 28 + 22 + 26 + 36;
    if (y + headingAndFirstRow > BOTTOM) {
      doc.addPage();
      y = TOP;
    } else y += 28;
    font(doc, 15, "bold", INK);
    doc.text("I locals dietro le tue tappe", M, y, { baseline: "top" });
    y += 22;
    font(doc, 10, "normal", MUTED);
    doc.text("Puoi fare il giro da solo, o chiedere a uno di loro di accompagnarti.", M, y, { baseline: "top" });
    y += 26;
    for (const { local, profile, stops } of it.locals) {
      if (y + 34 > BOTTOM) {
        doc.addPage();
        y = TOP;
      }
      const tint = rgbOf(local.tint, PAPER);
      const ink = rgbOf(local.ink, INK);
      doc.setFillColor(...tint);
      doc.circle(M + 13, y + 13, 13, "F");
      font(doc, 11, "bold", ink);
      doc.text(plain(local.name[0] ?? ""), M + 13, y + 13, { align: "center", baseline: "middle" });

      const where = `${stops.length === 1 ? "Tappa" : "Tappe"} ${stops.map((s) => s.number).join(", ")}`;
      font(doc, 9, "normal", MUTED);
      const whereW = doc.getTextWidth(where);
      doc.text(where, M + W, y + 13, { align: "right", baseline: "middle" });

      font(doc, 11, "bold", INK);
      doc.text(plain(local.name), COL, y + 2, { baseline: "top" });
      if (profile) doc.link(COL, y, W - 34 - whereW - 12, 26, { url: origin + profileHref(local) });
      font(doc, 9, "normal", MUTED);
      const theme = doc.splitTextToSize(plain(`«${local.theme}»`), W - 34 - whereW - 12) as string[];
      doc.text(theme[0] ?? "", COL, y + 16, { baseline: "top" });
      y += 36;
    }
  }

  footer(doc, origin + cityHref(city.slug) + "/itinerario");
  doc.save(itineraryFileName(city));
}

function font(doc: JsPDF, size: number, style: "normal" | "bold", color: Rgb) {
  doc.setFont("helvetica", style);
  doc.setFontSize(size);
  doc.setTextColor(...color);
}

function wrap(doc: JsPDF, text: string, size: number, style: "normal" | "bold", width: number) {
  doc.setFont("helvetica", style);
  doc.setFontSize(size);
  return doc.splitTextToSize(plain(text), width) as string[];
}

/** Writes wrapped lines from the top and returns the height they took. */
function para(doc: JsPDF, lines: string[], x: number, y: number, size: number, style: "normal" | "bold", color: Rgb, draw: boolean, lh = 1.4) {
  if (draw && lines.length) {
    font(doc, size, style, color);
    doc.text(lines, x, y, { baseline: "top", lineHeightFactor: lh });
  }
  return lines.length * size * lh;
}

function header(doc: JsPDF, city: CityData, summary: string, logo: Uint8Array | null) {
  const logoH = 30;
  if (logo) {
    doc.addImage(logo, "PNG", M, 40, (logoH * LOGO.w) / LOGO.h, logoH);
  } else {
    font(doc, 18, "bold", INK);
    doc.text("INDI", M, 40, { baseline: "top" });
  }
  font(doc, 8, "bold", MUTED);
  doc.text(plain(`${city.name} · Itinerario`).toUpperCase(), M + W, 40 + logoH / 2, { align: "right", baseline: "middle", charSpace: 0.6 });

  let y = 40 + logoH + 32;
  font(doc, 26, "bold", INK);
  doc.text("Il tuo itinerario", M, y, { baseline: "top" });
  y += 36;
  y += para(doc, wrap(doc, summary, 10, "normal", W), M, y, 10, "normal", MUTED, true);
  y += 18;
  doc.setDrawColor(225, 221, 214);
  doc.setLineWidth(0.75);
  doc.line(M, y, M + W, y);
  return y + 20;
}

/** One stop with the way there. Measures without drawing when `draw` is false, so it never splits across pages. */
function stopBlock(doc: JsPDF, stop: ItineraryStop, top: number, draw: boolean) {
  let y = top;
  const dotX = M + 11;

  if (stop.leg) {
    if (draw) {
      doc.setDrawColor(...MUTED);
      doc.setLineWidth(0.75);
      doc.setLineDashPattern([1.5, 3], 0);
      doc.line(dotX, y - 8, dotX, y + 18);
      doc.setLineDashPattern([], 0);
      font(doc, 9, "normal", MUTED);
      doc.text(plain(legLabel(stop.leg)), COL, y + 5, { baseline: "middle" });
    }
    y += 26;
  }

  if (draw) {
    doc.setFillColor(...rgbOf(stop.local.tint, PAPER));
    doc.circle(dotX, y + 9, 11, "F");
    font(doc, 9, "bold", rgbOf(stop.local.ink, INK));
    doc.text(String(stop.number), dotX, y + 9, { align: "center", baseline: "middle" });
  }

  y += para(doc, wrap(doc, stop.name, 13, "bold", COL_W), COL, y + 1, 13, "bold", INK, draw, 1.3);
  if (stop.tagline) {
    y += 3;
    y += para(doc, wrap(doc, stop.tagline, 8, "normal", COL_W), COL, y, 8, "normal", MUTED, draw);
  }
  y += 6;
  y += para(doc, wrap(doc, stop.place.body, 10, "normal", COL_W), COL, y, 10, "normal", MUTED, draw);

  y += 8;
  const chip = plain(`Scelto da ${stop.local.name}`);
  font(doc, 8.5, "bold", INK);
  const chipW = Math.min(COL_W, doc.getTextWidth(chip) + 20);
  if (draw) {
    doc.setFillColor(...rgbOf(stop.local.tint, PAPER));
    doc.roundedRect(COL, y, chipW, 18, 9, 9, "F");
    font(doc, 8.5, "bold", rgbOf(stop.local.ink, INK));
    doc.text(chip, COL + 10, y + 9, { baseline: "middle" });
  }
  y += 18;

  if (stop.tip) {
    y += 10;
    const pad = 12;
    const inner = COL_W - pad * 2;
    const label = wrap(doc, `Il consiglio di ${stop.local.name} · ${stop.tip.when}`.toUpperCase(), 7.5, "bold", inner);
    const note = wrap(doc, `“${stop.tip.note}”`, 10, "normal", inner);
    const heads = stop.tip.heads ? wrap(doc, stop.tip.heads, 10, "normal", inner) : [];
    const h = pad * 2 + label.length * 7.5 * 1.4 + 4 + note.length * 14 + (heads.length ? 10 + 7.5 * 1.4 + 2 + heads.length * 14 : 0);
    if (draw) {
      doc.setFillColor(...PAPER);
      doc.roundedRect(COL, y, COL_W, h, 10, 10, "F");
      let ty = y + pad;
      ty += para(doc, label, COL + pad, ty, 7.5, "bold", MUTED, true) + 4;
      ty += para(doc, note, COL + pad, ty, 10, "normal", INK, true);
      if (heads.length) {
        ty += 10;
        ty += para(doc, ["DA SAPERE"], COL + pad, ty, 7.5, "bold", MUTED, true) + 2;
        para(doc, heads, COL + pad, ty, 10, "normal", INK, true);
      }
    }
    y += h;
  }

  return y - top + 14;
}

function footer(doc: JsPDF, url: string) {
  const pages = doc.getNumberOfPages();
  for (let page = 1; page <= pages; page++) {
    doc.setPage(page);
    font(doc, 8, "normal", MUTED);
    const label = `INDI · ${url.replace(/^https?:\/\//, "")}`;
    doc.text(label, M, PAGE_H - 32, { baseline: "middle" });
    doc.link(M, PAGE_H - 40, doc.getTextWidth(label), 16, { url });
    if (pages > 1) doc.text(`${page} / ${pages}`, M + W, PAGE_H - 32, { align: "right", baseline: "middle" });
  }
}
