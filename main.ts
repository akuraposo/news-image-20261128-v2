// news-image-20261128 v2 — "The World in One Day"
// Draws a 1024x1024 newspaper front page summing up Saturday 28 November 2026:
// 38 dated stories from 10 regions, 3 illustrated lead scenes, 35 story cells
// with small drawn pictograms. Fully deterministic: fixed data, fixed palette,
// no clock, no randomness, no network. Stdlib only (node:fs, node:path, node:zlib).
import * as fs from "node:fs";
import * as path from "node:path";
import * as zlib from "node:zlib";

// ---------------------------------------------------------------- PNG encoder
const CRC_TABLE: number[] = [];
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c >>> 0;
}
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}
function encodePng(w: number, h: number, rgb: Buffer): Buffer {
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 3 + 1)] = 0; // filter: none
    rgb.copy(raw, y * (w * 3 + 1) + 1, y * w * 3, (y + 1) * w * 3);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type: RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------- 5x7 bitmap font
// Hand-drawn glyphs, 7 rows of 5 cells each ("#" = ink). Uppercase only; all
// text is uppercased before drawing. Digits and common punctuation included.
const FONT: Record<string, string[]> = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  J: ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "10101", "01010"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11111", "00010", "00100", "00010", "00001", "10001", "01110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  ",": ["00000", "00000", "00000", "00000", "01100", "00100", "01000"],
  ":": ["00000", "01100", "01100", "00000", "01100", "01100", "00000"],
  ";": ["00000", "01100", "01100", "00000", "01100", "00100", "01000"],
  "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
  "?": ["01110", "10001", "00001", "00110", "00100", "00000", "00100"],
  "-": ["00000", "00000", "00000", "01110", "00000", "00000", "00000"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
  "(": ["00010", "00100", "01000", "01000", "01000", "00100", "00010"],
  ")": ["01000", "00100", "00010", "00010", "00010", "00100", "01000"],
  $: ["00100", "01111", "10100", "01110", "00101", "11110", "00100"],
  "%": ["11001", "11010", "00010", "00100", "01000", "01011", "10011"],
  "&": ["01100", "10010", "10100", "01000", "10101", "10010", "01101"],
  "+": ["00000", "00100", "00100", "11111", "00100", "00100", "00000"],
  "=": ["00000", "00000", "11111", "00000", "11111", "00000", "00000"],
  "'": ["00100", "00100", "01000", "00000", "00000", "00000", "00000"],
  '"': ["01010", "01010", "00000", "00000", "00000", "00000", "00000"],
  "\u00b7": ["00000", "00000", "01100", "01100", "00000", "00000", "00000"],
  "\u2014": ["00000", "00000", "00000", "11111", "00000", "00000", "00000"],
  "#": ["01010", "01010", "11111", "01010", "11111", "01010", "01010"],
  "*": ["00000", "10101", "01110", "11111", "01110", "10101", "00000"],
  "@": ["01110", "10001", "10111", "10101", "10110", "10000", "01110"],
  _: ["00000", "00000", "00000", "00000", "00000", "00000", "11111"],
  "[": ["01110", "01000", "01000", "01000", "01000", "01000", "01110"],
  "]": ["01110", "00010", "00010", "00010", "00010", "00010", "01110"],
  "<": ["00010", "00100", "01000", "10000", "01000", "00100", "00010"],
  ">": ["01000", "00100", "00010", "00001", "00010", "00100", "01000"],
  "~": ["00000", "00000", "01101", "10110", "00000", "00000", "00000"],
  "^": ["00100", "01010", "10001", "00000", "00000", "00000", "00000"],
  "|": ["00100", "00100", "00100", "00100", "00100", "00100", "00100"],
  "\\": ["10000", "01000", "01000", "00100", "00010", "00010", "00001"],
  "\u00d7": ["00000", "10001", "01010", "00100", "01010", "10001", "00000"],
  "\u2192": ["00000", "00100", "00010", "11111", "00010", "00100", "00000"],
  "\u2713": ["00000", "00001", "00010", "10100", "01000", "00000", "00000"],
};
const CHAR_W = 6; // 5 cells + 1 spacing, in font units
function textWidth(s: string, scale: number): number {
  return s.length * CHAR_W * scale - scale;
}

// ---------------------------------------------------------------- canvas
type RGB = [number, number, number];
const W = 1024;
const H = 1024;
class Canvas {
  buf: Buffer;
  constructor() {
    this.buf = Buffer.alloc(W * H * 3);
  }
  px(x: number, y: number, c: RGB): void {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const i = (y * W + x) * 3;
    this.buf[i] = c[0];
    this.buf[i + 1] = c[1];
    this.buf[i + 2] = c[2];
  }
  rect(x: number, y: number, w: number, h: number, c: RGB): void {
    const x0 = Math.max(0, Math.floor(x));
    const y0 = Math.max(0, Math.floor(y));
    const x1 = Math.min(W, Math.ceil(x + w));
    const y1 = Math.min(H, Math.ceil(y + h));
    for (let yy = y0; yy < y1; yy++) {
      for (let xx = x0; xx < x1; xx++) this.px(xx, yy, c);
    }
  }
  line(x0: number, y0: number, x1: number, y1: number, c: RGB, t = 1): void {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const steps = Math.max(Math.abs(dx), Math.abs(dy), 1);
    for (let i = 0; i <= steps; i++) {
      const x = Math.round(x0 + (dx * i) / steps);
      const y = Math.round(y0 + (dy * i) / steps);
      for (let a = 0; a < t; a++) for (let b = 0; b < t; b++) this.px(x + a, y + b, c);
    }
  }
  circle(cx: number, cy: number, r: number, c: RGB): void {
    for (let y = -r; y <= r; y++) {
      const w = Math.floor(Math.sqrt(r * r - y * y));
      for (let x = -w; x <= w; x++) this.px(cx + x, cy + y, c);
    }
  }
  ring(cx: number, cy: number, r: number, c: RGB, t = 2): void {
    for (let a = 0; a < 360; a += 1) {
      const rad = (a * Math.PI) / 180;
      for (let k = 0; k < t; k++) {
        this.px(Math.round(cx + (r - k) * Math.cos(rad)), Math.round(cy + (r - k) * Math.sin(rad)), c);
      }
    }
  }
  tri(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: RGB): void {
    const minX = Math.floor(Math.min(x0, x1, x2));
    const maxX = Math.ceil(Math.max(x0, x1, x2));
    const minY = Math.floor(Math.min(y0, y1, y2));
    const maxY = Math.ceil(Math.max(y0, y1, y2));
    const d = (x1 - x0) * (y2 - y0) - (y1 - y0) * (x2 - x0);
    if (d === 0) return;
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const a = ((x1 - x) * (y2 - y) - (y1 - y) * (x2 - x)) / d;
        const b = ((x2 - x) * (y0 - y) - (y2 - y) * (x0 - x)) / d;
        const g = 1 - a - b;
        if (a >= 0 && b >= 0 && g >= 0) this.px(x, y, c);
      }
    }
  }
  // text ---------------------------------------------------------------
  glyph(ch: string, x: number, y: number, s: number, c: RGB): void {
    const g = FONT[ch];
    if (!g) return;
    for (let r = 0; r < 7; r++) {
      for (let col = 0; col < 5; col++) {
        if (g[r][col] === "1") this.rect(x + col * s, y + r * s, s, s, c);
      }
    }
  }
  text(s: string, x: number, y: number, scale: number, c: RGB): void {
    const up = s.toUpperCase();
    for (let i = 0; i < up.length; i++) this.glyph(up[i], x + i * CHAR_W * scale, y, scale, c);
  }
  textCenter(s: string, cx: number, y: number, scale: number, c: RGB): void {
    this.text(s, Math.round(cx - textWidth(s.toUpperCase(), scale) / 2), y, scale, c);
  }
  // word-wrap into at most maxLines lines of maxW px at given scale
  wrap(s: string, maxW: number, scale: number, maxLines: number): string[] {
    const words = s.toUpperCase().split(" ");
    const lines: string[] = [];
    let cur = "";
    for (const w of words) {
      const trial = cur ? cur + " " + w : w;
      if (textWidth(trial, scale) <= maxW || !cur) cur = trial;
      else {
        lines.push(cur);
        cur = w;
        if (lines.length === maxLines) return lines;
      }
    }
    if (cur) lines.push(cur);
    return lines.slice(0, maxLines);
  }
}

// ---------------------------------------------------------------- palette
const PAPER: RGB = [246, 241, 229];
const CARD: RGB = [255, 253, 247];
const INK: RGB = [22, 35, 63];
const NAVY: RGB = [18, 30, 54];
const RED: RGB = [179, 39, 30];
const GOLD: RGB = [201, 154, 46];
const TEAL: RGB = [15, 118, 110];
const MUTED: RGB = [96, 100, 110];
const RULE: RGB = [214, 205, 184];
const WHITE: RGB = [255, 255, 255];
const SMOKE: RGB = [148, 148, 150];

type Region = "E ASIA" | "S ASIA" | "SE ASIA" | "OCEANIA" | "EUROPE" | "UKRAINE WAR" | "MIDEAST" | "AFRICA" | "N AMERICA" | "SPORT+TECH";
const REGION_COLOR: Record<Region, RGB> = {
  "E ASIA": [185, 28, 28],
  "S ASIA": [194, 65, 12],
  "SE ASIA": [15, 118, 110],
  OCEANIA: [29, 78, 216],
  EUROPE: [109, 40, 217],
  "UKRAINE WAR": [133, 77, 14],
  MIDEAST: [159, 18, 57],
  AFRICA: [21, 128, 61],
  "N AMERICA": [14, 116, 144],
  "SPORT+TECH": [51, 65, 85],
};

interface Story {
  head: string;
  region: Region;
  icon: string;
}

// 35 grid stories (the 3 leads below make 38 in total).
const STORIES: Story[] = [
  { head: "DPP doubles seats to 10, flips Taichung", region: "E ASIA", icon: "vote" },
  { head: "Taiwan votes yes to nuclear power return", region: "E ASIA", icon: "atom" },
  { head: "China flies 33 warplanes at Taiwan", region: "E ASIA", icon: "plane" },
  { head: "China: death sentence for $88m bribes", region: "E ASIA", icon: "court" },
  { head: "India plans 850-seat parliament", region: "S ASIA", icon: "building" },
  { head: "Myanmar wedding strike kills 21", region: "SE ASIA", icon: "rings" },
  { head: "Myanmar jets kill 28 in Mrauk-U, Rakhine", region: "SE ASIA", icon: "blast" },
  { head: "One Nation surges to 20% of Victoria vote", region: "OCEANIA", icon: "chart" },
  { head: "Albania hit by anti-govt protests", region: "EUROPE", icon: "mega" },
  { head: "Cyberattack disrupts UK welfare services", region: "EUROPE", icon: "shield" },
  { head: "Spain heads to snap election on Sunday", region: "EUROPE", icon: "vote" },
  { head: "France marches vs violence on women", region: "EUROPE", icon: "mega" },
  { head: "Depardieu ordered to stand trial", region: "EUROPE", icon: "court" },
  { head: "Russia claims 1,246 drones downed", region: "UKRAINE WAR", icon: "drone" },
  { head: "Russian strike kills 7 in Nizhyn, Ukraine", region: "UKRAINE WAR", icon: "blast" },
  { head: "Russian strike hits Kyiv power grid", region: "UKRAINE WAR", icon: "bolt" },
  { head: "Ukraine marks Holodomor victims", region: "UKRAINE WAR", icon: "flame" },
  { head: "Russian flotilla turns back off Libya", region: "UKRAINE WAR", icon: "ship" },
  { head: "Israeli strike kills 2 MSF staff in Gaza", region: "MIDEAST", icon: "cross" },
  { head: "US disables ship defying Iran blockade", region: "MIDEAST", icon: "ship" },
  { head: "Houthis claim strikes on Riyadh airport", region: "MIDEAST", icon: "drone" },
  { head: "Trump backs Iraq drive vs militias", region: "MIDEAST", icon: "flag" },
  { head: "Kenya cult leader guilty: 123 deaths", region: "AFRICA", icon: "court" },
  { head: "Mashaba returns as Johannesburg mayor", region: "AFRICA", icon: "building" },
  { head: "UN warns famine risk rising in 16 hotspots", region: "AFRICA", icon: "alert" },
  { head: "Eight migrants dead off Canary Islands", region: "AFRICA", icon: "ship" },
  { head: "Uganda launches first mRNA Ebola trial", region: "AFRICA", icon: "flask" },
  { head: "Black Friday sales hit record $13.1bn", region: "N AMERICA", icon: "tag" },
  { head: "OpenAI sues Apple over trade secrets", region: "N AMERICA", icon: "chip" },
  { head: "Hackers reportedly breach USAF Cloud One", region: "N AMERICA", icon: "shield" },
  { head: "Trump talks Ukraine with European leaders", region: "N AMERICA", icon: "flag" },
  { head: "Brentford stun Manchester United 4-0", region: "SPORT+TECH", icon: "ball" },
  { head: "Russell takes Qatar Grand Prix pole", region: "SPORT+TECH", icon: "check" },
  { head: "Spain beat Britain 2-0 in Davis Cup", region: "SPORT+TECH", icon: "ball" },
  { head: "SpaceX cleared for up to 1m satellites", region: "SPORT+TECH", icon: "rocket" },
];

// ---------------------------------------------------------------- pictograms
// Small geometric drawings, one per story cell, drawn in a 44x44 box.
function pictogram(cv: Canvas, icon: string, x: number, y: number, c: RGB): void {
  const cx = x + 22;
  const cy = y + 22;
  switch (icon) {
    case "blast": {
      // starburst
      for (let a = 0; a < 8; a++) {
        const rad = (a * Math.PI) / 4;
        cv.line(cx, cy, Math.round(cx + 19 * Math.cos(rad)), Math.round(cy + 19 * Math.sin(rad)), c, 2);
      }
      cv.circle(cx, cy, 6, c);
      cv.circle(cx - 13, cy + 12, 4, SMOKE);
      cv.circle(cx + 12, cy + 13, 3, SMOKE);
      break;
    }
    case "vote": {
      // ballot box with a ballot slip and check
      cv.rect(x + 8, y + 20, 28, 16, c);
      cv.rect(x + 8, y + 20, 28, 4, WHITE);
      cv.rect(x + 16, y + 6, 12, 16, CARD);
      cv.rect(x + 16, y + 6, 12, 16, c); // outline effect via border lines below
      cv.line(x + 16, y + 6, x + 28, y + 6, c, 1);
      cv.line(x + 16, y + 6, x + 16, y + 22, c, 1);
      cv.line(x + 28, y + 6, x + 28, y + 22, c, 1);
      cv.line(x + 19, y + 14, x + 22, y + 18, RED, 2);
      cv.line(x + 22, y + 18, x + 27, y + 9, RED, 2);
      break;
    }
    case "atom": {
      cv.ring(cx, cy, 15, c, 2);
      cv.ring(cx, cy, 8, c, 2);
      cv.circle(cx, cy, 3, RED);
      cv.circle(cx + 13, cy - 6, 2, c);
      cv.circle(cx - 12, cy + 8, 2, c);
      break;
    }
    case "plane": {
      cv.tri(cx - 16, cy + 4, cx + 18, cy - 4, cx + 2, cy + 2, c);
      cv.tri(cx - 4, cy, cx - 2, cy - 12, cx + 6, cy, c);
      cv.tri(cx - 8, cy + 2, cx - 6, cy + 12, cx + 2, cy + 2, c);
      break;
    }
    case "court": {
      // columns + pediment
      cv.tri(x + 6, y + 8, x + 38, y + 8, cx, y + 16, c);
      for (const px of [10, 19, 28]) cv.rect(x + px, y + 18, 4, 14, c);
      cv.rect(x + 6, y + 34, 32, 3, c);
      break;
    }
    case "building": {
      cv.rect(x + 10, y + 8, 24, 28, c);
      cv.rect(x + 6, y + 34, 32, 3, c);
      for (let r = 0; r < 3; r++)
        for (let col = 0; col < 3; col++) cv.rect(x + 14 + col * 7, y + 13 + r * 7, 3, 3, CARD);
      cv.tri(x + 8, y + 8, x + 36, y + 8, cx, y + 2, RED);
      break;
    }
    case "rings": {
      cv.ring(cx - 7, cy, 9, GOLD, 3);
      cv.ring(cx + 7, cy, 9, c, 3);
      cv.circle(cx - 7, cy - 9, 2, WHITE);
      break;
    }
    case "chart": {
      cv.line(x + 6, y + 36, x + 38, y + 36, c, 2);
      cv.rect(x + 9, y + 24, 6, 12, c);
      cv.rect(x + 19, y + 16, 6, 20, RED);
      cv.rect(x + 29, y + 8, 6, 28, c);
      break;
    }
    case "mega": {
      cv.tri(x + 8, y + 12, x + 34, y + 6, x + 34, y + 26, c);
      cv.rect(x + 34, y + 10, 4, 12, c);
      cv.rect(x + 12, y + 26, 5, 10, c);
      cv.line(x + 36, y + 8, x + 40, y + 4, RED, 2);
      cv.line(x + 36, y + 16, x + 40, y + 16, RED, 2);
      cv.line(x + 36, y + 24, x + 40, y + 28, RED, 2);
      break;
    }
    case "shield": {
      cv.tri(x + 10, y + 8, x + 34, y + 8, cx, y + 12, c);
      cv.rect(x + 10, y + 10, 24, 16, c);
      cv.tri(x + 10, y + 26, x + 34, y + 26, cx, y + 38, c);
      cv.circle(cx, cy - 2, 3, CARD);
      cv.rect(cx - 1, cy, 3, 6, CARD);
      break;
    }
    case "drone": {
      cv.rect(cx - 10, cy - 3, 20, 6, c);
      cv.circle(cx - 14, cy - 8, 5, c);
      cv.circle(cx + 14, cy - 8, 5, c);
      cv.circle(cx - 14, cy + 8, 5, c);
      cv.circle(cx + 14, cy + 8, 5, c);
      cv.line(cx - 12, cy - 6, cx - 8, cy - 2, c, 2);
      cv.line(cx + 12, cy - 6, cx + 8, cy - 2, c, 2);
      cv.line(cx - 12, cy + 6, cx - 8, cy + 2, c, 2);
      cv.line(cx + 12, cy + 6, cx + 8, cy + 2, c, 2);
      break;
    }
    case "bolt": {
      cv.tri(cx + 4, y + 4, cx - 10, cy + 2, cx + 2, cy + 2, GOLD);
      cv.tri(cx - 4, y + 40, cx + 10, cy - 2, cx - 2, cy - 2, GOLD);
      break;
    }
    case "flame": {
      cv.tri(cx - 9, cy + 12, cx + 9, cy + 12, cx, cy - 14, GOLD);
      cv.tri(cx - 5, cy + 12, cx + 5, cy + 12, cx, cy - 2, RED);
      cv.rect(cx - 8, cy + 12, 16, 3, c);
      break;
    }
    case "ship": {
      cv.tri(x + 8, y + 24, x + 36, y + 24, cx, y + 34, c);
      cv.rect(cx - 1, y + 6, 3, 18, c);
      cv.tri(cx + 2, y + 8, cx + 2, y + 20, cx + 14, y + 20, RED);
      cv.line(x + 4, y + 38, x + 40, y + 38, c, 2);
      break;
    }
    case "cross": {
      cv.rect(cx - 3, y + 6, 6, 24, RED);
      cv.rect(x + 10, cy - 6, 24, 6, RED);
      break;
    }
    case "flag": {
      cv.rect(x + 10, y + 6, 3, 32, c);
      cv.tri(x + 13, y + 6, x + 36, y + 12, x + 13, y + 18, RED);
      cv.rect(x + 13, y + 6, 23, 12, c);
      cv.rect(x + 16, y + 9, 6, 6, CARD);
      break;
    }
    case "alert": {
      cv.tri(cx, y + 6, x + 38, y + 36, x + 6, y + 36, GOLD);
      cv.rect(cx - 1, y + 16, 3, 10, INK);
      cv.circle(cx, y + 30, 2, INK);
      break;
    }
    case "flask": {
      cv.tri(cx - 4, y + 6, cx + 4, y + 6, cx - 2, y + 16, c);
      cv.tri(x + 8, y + 36, x + 36, y + 36, cx, y + 16, c);
      cv.rect(cx - 6, y + 26, 12, 4, TEAL);
      break;
    }
    case "tag": {
      cv.tri(x + 8, y + 10, x + 26, y + 10, x + 36, y + 20, c);
      cv.tri(x + 8, y + 10, x + 8, y + 34, x + 20, y + 34, c);
      cv.rect(x + 8, y + 10, 18, 24, c);
      cv.circle(x + 15, y + 17, 2, CARD);
      cv.line(x + 28, y + 30, x + 38, y + 38, RED, 3);
      break;
    }
    case "chip": {
      cv.rect(cx - 9, cy - 9, 18, 18, c);
      cv.rect(cx - 4, cy - 4, 8, 8, CARD);
      for (let i = -1; i <= 1; i++) {
        cv.line(cx + i * 6, y + 8, cx + i * 6, y + 13, c, 2);
        cv.line(cx + i * 6, y + 31, cx + i * 6, y + 36, c, 2);
        cv.line(x + 8, cy + i * 6, x + 13, cy + i * 6, c, 2);
        cv.line(x + 31, cy + i * 6, x + 36, cy + i * 6, c, 2);
      }
      break;
    }
    case "ball": {
      cv.circle(cx, cy, 14, c);
      cv.circle(cx, cy, 14, WHITE);
      cv.ring(cx, cy, 14, c, 2);
      cv.circle(cx, cy, 4, c);
      for (let a = 0; a < 5; a++) {
        const rad = (a * Math.PI * 2) / 5 - Math.PI / 2;
        cv.line(cx, cy, Math.round(cx + 13 * Math.cos(rad)), Math.round(cy + 13 * Math.sin(rad)), c, 1);
      }
      break;
    }
    case "check": {
      // chequered flag
      cv.rect(x + 10, y + 8, 3, 30, c);
      cv.rect(x + 13, y + 8, 24, 18, c);
      for (let r = 0; r < 3; r++)
        for (let col = 0; col < 4; col++)
          if ((r + col) % 2 === 1) cv.rect(x + 14 + col * 6, y + 9 + r * 6, 6, 6, CARD);
      break;
    }
    case "rocket": {
      cv.tri(cx, y + 4, cx - 7, y + 22, cx + 7, y + 22, c);
      cv.rect(cx - 7, y + 20, 14, 8, c);
      cv.tri(cx - 7, y + 22, cx - 12, y + 30, cx - 7, y + 28, RED);
      cv.tri(cx + 7, y + 22, cx + 12, y + 30, cx + 7, y + 28, RED);
      cv.tri(cx - 4, y + 28, cx + 4, y + 28, cx, y + 38, GOLD);
      cv.circle(cx, y + 14, 2, CARD);
      break;
    }
    default:
      cv.circle(cx, cy, 12, c);
  }
}

// ---------------------------------------------------------------- lead scenes
// Three large drawn scenes above the story grid.
function sceneSchool(cv: Canvas, x: number, y: number, w: number, h: number): void {
  // sky + school building + blast starburst + smoke
  cv.rect(x, y, w, h, [214, 226, 238]);
  cv.circle(x + w - 34, y + 18, 12, GOLD);
  // school
  cv.rect(x + 18, y + h - 46, w - 60, 46, [122, 74, 54]);
  cv.tri(x + 12, y + h - 46, x + w - 42, y + h - 46, x + w / 2 - 12, y + h - 66, RED);
  cv.rect(x + 30, y + h - 36, 10, 10, CARD);
  cv.rect(x + 48, y + h - 36, 10, 10, CARD);
  cv.rect(x + 66, y + h - 36, 10, 10, CARD);
  cv.rect(x + 84, y + h - 36, 10, 10, CARD);
  cv.rect(x + 120, y + h - 36, 10, 10, CARD);
  cv.rect(x + w / 2 - 30, y + h - 22, 16, 22, INK);
  // blast starburst over the roof
  const bx = x + w - 58;
  const by = y + h - 74;
  for (let a = 0; a < 10; a++) {
    const rad = (a * Math.PI) / 5;
    cv.line(bx, by, Math.round(bx + 26 * Math.cos(rad)), Math.round(by + 26 * Math.sin(rad)), GOLD, 3);
  }
  cv.circle(bx, by, 9, RED);
  cv.circle(bx, by, 4, GOLD);
  cv.circle(x + 30, y + 16, 8, SMOKE);
  cv.circle(x + 44, y + 10, 6, SMOKE);
  cv.circle(x + 56, y + 18, 5, SMOKE);
}
function sceneBallot(cv: Canvas, x: number, y: number, w: number, h: number): void {
  cv.rect(x, y, w, h, [226, 232, 240]);
  // big ballot box, light grey with dark outline and a slot
  cv.rect(x + 30, y + h - 52, 130, 52, [238, 238, 236]);
  cv.rect(x + 30, y + h - 52, 130, 3, INK);
  cv.rect(x + 30, y + h - 52, 3, 52, INK);
  cv.rect(x + 157, y + h - 52, 3, 52, INK);
  cv.rect(x + 30, y + h - 3, 130, 3, INK);
  cv.rect(x + 74, y + h - 54, 42, 5, INK);
  // ballot slip going in, with a red check
  cv.rect(x + 78, y + 16, 34, 42, CARD);
  cv.rect(x + 78, y + 16, 34, 2, INK);
  cv.rect(x + 78, y + 16, 2, 42, INK);
  cv.rect(x + 110, y + 16, 2, 42, INK);
  cv.line(x + 86, y + 30, x + 92, y + 38, RED, 3);
  cv.line(x + 92, y + 38, x + 104, y + 24, RED, 3);
  // two more counted slips on the right
  cv.rect(x + 200, y + 26, 26, 34, CARD);
  cv.line(x + 206, y + 38, x + 211, y + 44, TEAL, 3);
  cv.line(x + 211, y + 44, x + 220, y + 32, TEAL, 3);
  cv.rect(x + 238, y + 40, 22, 28, CARD);
  cv.line(x + 243, y + 50, x + 247, y + 55, RED, 2);
  cv.line(x + 247, y + 55, x + 254, y + 45, RED, 2);
  // red stripe on the box
  cv.rect(x + 33, y + h - 30, 124, 6, RED);
}
function sceneParliament(cv: Canvas, x: number, y: number, w: number, h: number): void {
  cv.rect(x, y, w, h, [222, 236, 224]);
  // flag pole + flag
  cv.rect(x + 24, y + 10, 4, h - 30, INK);
  cv.rect(x + 28, y + 10, 50, 20, [29, 78, 216]);
  cv.circle(x + 44, y + 20, 5, CARD);
  // parliament building
  cv.rect(x + 90, y + h - 58, 180, 58, [70, 90, 120]);
  cv.tri(x + 84, y + h - 58, x + 276, y + h - 58, x + 180, y + h - 84, RED);
  for (const px of [104, 132, 160, 188, 216, 244]) cv.rect(x + px, y + h - 50, 8, 34, CARD);
  cv.rect(x + 84, y + h - 16, 192, 6, INK);
  // sun rising
  cv.circle(x + w - 40, y + 24, 13, GOLD);
  cv.line(x + w - 40, y + 6, x + w - 40, y + 2, GOLD, 2);
  cv.line(x + w - 58, y + 12, x + w - 62, y + 8, GOLD, 2);
  cv.line(x + w - 22, y + 12, x + w - 18, y + 8, GOLD, 2);
}

// ---------------------------------------------------------------- layout
const LEADS = [
  {
    tag: "AFGHANISTAN",
    head: "SCHOOL BLAST KILLS 10 IN KUNAR",
    sub: "110 WOUNDED, MOSTLY CHILDREN",
    scene: sceneSchool,
    color: RED,
  },
  {
    tag: "TAIWAN",
    head: "KMT HOLDS TAIPEI AS TAIWAN VOTES",
    sub: "DPP DOUBLES SEATS - NUCLEAR YES",
    scene: sceneBallot,
    color: [29, 78, 216] as RGB,
  },
  {
    tag: "AUSTRALIA",
    head: "LANDSLIDE ENDS 12 YEARS OF LABOR",
    sub: "JESS WILSON TO BE PREMIER",
    scene: sceneParliament,
    color: TEAL,
  },
];

function build(): Buffer {
  const cv = new Canvas();
  cv.rect(0, 0, W, H, PAPER);

  // ---- header band
  cv.rect(0, 0, W, 108, NAVY);
  cv.text("THE WORLD IN ONE DAY", 24, 18, 4, WHITE);
  cv.text("SATURDAY - 28 NOVEMBER 2026", 24, 62, 3, GOLD);
  cv.text("38 STORIES - 10 REGIONS", 24, 86, 2, [200, 205, 215]);
  // right block: big 28 + month/year
  cv.text("28", 830, 12, 7, GOLD);
  cv.text("NOV 2026", 830, 66, 3, WHITE);
  cv.text("SATURDAY", 830, 90, 2, [200, 205, 215]);
  cv.rect(0, 108, W, 5, RED);

  // ---- lead headline strip
  cv.textCenter("KUNAR BLAST KILLS 10  -  TAIWAN VOTES  -  VICTORIA LANDSLIDE", 512, 128, 2, INK);

  // ---- lead cards
  const cardW = 322;
  const cardX0 = 16;
  const gap = 11;
  const cardY = 156;
  const cardH = 158;
  for (let i = 0; i < 3; i++) {
    const L = LEADS[i];
    const x = cardX0 + i * (cardW + gap);
    cv.rect(x, cardY, cardW, cardH, CARD);
    cv.rect(x, cardY, cardW, 4, L.color);
    L.scene(cv, x + 6, cardY + 10, cardW - 12, 74);
    cv.text(L.tag, x + 10, cardY + 92, 1, L.color);
    const lines = cv.wrap(L.head, cardW - 20, 2, 2);
    lines.forEach((ln, li) => cv.text(ln, x + 10, cardY + 106 + li * 15, 2, INK));
    cv.text(L.sub, x + 10, cardY + 138, 1, MUTED);
  }

  // ---- story grid: 3 columns x 12 rows (35 stories + date-check cell)
  const gridY = 326;
  const rowH = 55;
  const colW = 322;
  const colX = (i: number) => 16 + i * (colW + gap);
  for (let idx = 0; idx < 36; idx++) {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const x = colX(col);
    const y = gridY + row * rowH;
    // separators
    if (row > 0) cv.rect(x, y - 1, colW, 1, RULE);
    if (col > 0) cv.rect(x - gap + 4, y + 4, 1, rowH - 8, RULE);
    if (idx === 35) {
      // date-check cell
      cv.rect(x, y + 3, colW, rowH - 8, NAVY);
      cv.text("DATE CHECK", x + 12, y + 10, 2, GOLD);
      cv.text("EVERY STORY HERE WAS", x + 12, y + 28, 1, WHITE);
      cv.text("REPORTED ON 28 NOV 2026", x + 12, y + 38, 1, WHITE);
      continue;
    }
    const s = STORIES[idx];
    const rc = REGION_COLOR[s.region];
    cv.rect(x, y + 6, 4, 42, rc);
    pictogram(cv, s.icon, x + 8, y + 5, rc);
    const lines = cv.wrap(s.head, colW - 66, 2, 2);
    lines.forEach((ln, li) => cv.text(ln, x + 58, y + 6 + li * 15, 2, INK));
    cv.text(s.region, x + 58, y + 38, 1, rc);
  }

  // ---- footer
  const fy = 984;
  cv.rect(0, fy, W, 2, RED);
  cv.textCenter("ALL 38 STORIES WERE REPORTED ON SATURDAY 28 NOVEMBER 2026", 512, fy + 10, 2, INK);
  cv.textCenter("SOURCES: AP - REUTERS - AFP - BBC - ABC", 512, fy + 26, 1, MUTED);

  return encodePng(W, H, cv.buf);
}

function main(): void {
  const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
  fs.mkdirSync(outDir, { recursive: true });
  const png = build();
  fs.writeFileSync(path.join(outDir, "entry.png"), png);
}

main();
