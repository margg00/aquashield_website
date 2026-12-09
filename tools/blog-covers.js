#!/usr/bin/env node
/*
  Blog cover art. Run by hand, NOT part of the build:

    NODE_PATH=$(npm root -g) node tools/blog-covers.js            all covers
    NODE_PATH=$(npm root -g) node tools/blog-covers.js digital-twin   one cover (by post id)

  For every English post in content/blog/en it renders an SVG composition in
  headless Chromium (global Playwright) and writes
    assets/img/blog/<slug>.webp      1600 x 900
    assets/img/blog/<slug>-800.webp   800 x 450
    assets/img/blog/<slug>-og.jpg    1200 x 630 (social cards)
  Encoding uses Python Pillow (python3 -I). Translations reuse the English
  cover through their shared `id` (see build.js).

  Art rules: no text, no logos, no people, nothing that identifies a real
  building or customer. One subject per post, site palette, lots of air.
*/

const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const ROOT = path.join(__dirname, "..");
const OUT = path.join(ROOT, "assets", "img", "blog");
const W = 1600;
const H = 900;

const C = {
  accent: "#38b6ff",
  bright: "#00f0ff",
  light: "#b6deef",
  anomaly: "#ff6b4a",
  ink: "#05080b"
};

// Deterministic random so re-runs give the same image.
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const f = (n) => Math.round(n * 10) / 10;
const pts = (list) => list.map(([x, y]) => `${f(x)},${f(y)}`).join(" ");
const smoothPath = (list) => {
  // Catmull-Rom to cubic Bezier
  let d = `M${f(list[0][0])},${f(list[0][1])}`;
  for (let i = 0; i < list.length - 1; i++) {
    const p0 = list[i - 1] || list[i];
    const p1 = list[i];
    const p2 = list[i + 1];
    const p3 = list[i + 2] || p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${f(c1[0])},${f(c1[1])} ${f(c2[0])},${f(c2[1])} ${f(p2[0])},${f(p2[1])}`;
  }
  return d;
};

// Shared defs: glows, grain, grid.
function defs(extra = "") {
  return `<defs>
  <filter id="g4" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4"/></filter>
  <filter id="g10" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="10"/></filter>
  <filter id="g24" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="24"/></filter>
  <filter id="g60" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="60"/></filter>
  <filter id="g120" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="120"/></filter>
  <filter id="grain" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="7" stitchTiles="stitch"/>
    <feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.9 0"/>
  </filter>
  <pattern id="grid" width="48" height="48" patternUnits="userSpaceOnUse">
    <path d="M48 0H0V48" fill="none" stroke="${C.light}" stroke-opacity="0.1" stroke-width="1"/>
  </pattern>
  <pattern id="gridFine" width="16" height="16" patternUnits="userSpaceOnUse">
    <path d="M16 0H0V16" fill="none" stroke="${C.light}" stroke-opacity="0.045" stroke-width="1"/>
  </pattern>
  <radialGradient id="vignette" cx="50%" cy="50%" r="75%">
    <stop offset="55%" stop-color="#000" stop-opacity="0"/>
    <stop offset="100%" stop-color="#000" stop-opacity="0.75"/>
  </radialGradient>
  ${extra}
</defs>`;
}

// Atmospheric stage: base gradient, two light pools, a grid fading out
// around the subject, then (after the subject) vignette and grain.
function stage({ fx = 1000, fy = 450, gridR = 520, tint = C.accent, tint2 = "#0e3b52", base = ["#04070a", "#081118"], subject, grid = true, grainOpacity = 0.07 }) {
  const extra = `
  <linearGradient id="base" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="${base[0]}"/><stop offset="1" stop-color="${base[1]}"/>
  </linearGradient>
  <radialGradient id="gridFade" cx="${fx}" cy="${fy}" r="${gridR}" gradientUnits="userSpaceOnUse">
    <stop offset="0" stop-color="#fff" stop-opacity="1"/>
    <stop offset="0.6" stop-color="#fff" stop-opacity="0.35"/>
    <stop offset="1" stop-color="#fff" stop-opacity="0"/>
  </radialGradient>
  <mask id="gridMask"><rect width="${W}" height="${H}" fill="url(#gridFade)"/></mask>
  ${subject.defs || ""}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
${defs(extra)}
<rect width="${W}" height="${H}" fill="url(#base)"/>
<ellipse cx="${fx}" cy="${fy}" rx="560" ry="380" fill="${tint}" opacity="0.13" filter="url(#g120)"/>
<ellipse cx="${W - fx * 0.55}" cy="${H - fy * 0.3}" rx="520" ry="300" fill="${tint2}" opacity="0.45" filter="url(#g120)"/>
${grid ? `<g mask="url(#gridMask)"><rect width="${W}" height="${H}" fill="url(#gridFine)"/><rect width="${W}" height="${H}" fill="url(#grid)"/></g>` : ""}
${subject.body}
<rect width="${W}" height="${H}" fill="url(#vignette)"/>
<rect width="${W}" height="${H}" filter="url(#grain)" opacity="${grainOpacity}" style="mix-blend-mode:overlay"/>
</svg>`;
}

// Helper: draw something twice, once blurred underneath for glow.
const glow = (inner, blur = "g10", opacity = 0.9) => `<g filter="url(#${blur})" opacity="${opacity}">${inner}</g>${inner}`;

/* ---------------------------------------------------------------------
   Subjects, one per post id
   --------------------------------------------------------------------- */
const subjects = {};

// Hidden leaks: a cut through a wall, a concealed riser, one joint weeping.
subjects["hidden-leaks"] = () => {
  const r = rng(11);
  const px = 1010; // pipe centre
  const jy = 420; // joint
  let drops = "";
  for (let i = 0; i < 9; i++) {
    const y = jy + 46 + i * 34 + r() * 10;
    const rr = 3.2 - i * 0.22;
    drops += `<ellipse cx="${f(px + 34 + r() * 6)}" cy="${f(y)}" rx="${f(rr * 0.75)}" ry="${f(rr * 1.3)}" fill="${C.anomaly}" opacity="${f(0.85 - i * 0.08)}"/>`;
  }
  let hatch = "";
  for (let x = 640; x < 1480; x += 18) hatch += `<path d="M${x} 746 l-24 44" stroke="${C.light}" stroke-opacity="${f(0.13 * (1 - Math.abs(x - 1040) / 460))}"/>`;
  return {
    defs: `
    <linearGradient id="pipe" x1="0" x2="1"><stop offset="0" stop-color="#0a161e"/><stop offset="0.3" stop-color="#22404f"/><stop offset="0.42" stop-color="#5f8ea6"/><stop offset="0.55" stop-color="#2a4b5d"/><stop offset="1" stop-color="#060f14"/></linearGradient>
    <linearGradient id="panel" x1="0" x2="1"><stop offset="0" stop-color="#1a2630" stop-opacity="0.9"/><stop offset="1" stop-color="#0c141a" stop-opacity="0.9"/></linearGradient>
    <linearGradient id="panelFront" x1="0" x2="1"><stop offset="0" stop-color="#9fc9de" stop-opacity="0.12"/><stop offset="1" stop-color="#9fc9de" stop-opacity="0.03"/></linearGradient>
    <linearGradient id="fadeV" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="0.18" stop-color="#fff"/><stop offset="0.85" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <mask id="fadeMask"><rect width="${W}" height="${H}" fill="url(#fadeV)"/></mask>
    <linearGradient id="slabEdge" x1="600" x2="1500" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${C.light}" stop-opacity="0"/><stop offset="0.5" stop-color="${C.light}" stop-opacity="0.55"/><stop offset="1" stop-color="${C.light}" stop-opacity="0"/></linearGradient>
    <linearGradient id="slabG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fc9de" stop-opacity="0.08"/><stop offset="1" stop-color="#9fc9de" stop-opacity="0"/></linearGradient>
    <radialGradient id="stain" cx="0.5" cy="0.4" r="0.5"><stop offset="0" stop-color="${C.anomaly}" stop-opacity="0.5"/><stop offset="1" stop-color="${C.anomaly}" stop-opacity="0"/></radialGradient>`,
    body: `
    <g mask="url(#fadeMask)">
      <!-- back leaf of the wall -->
      <rect x="860" y="0" width="40" height="742" fill="url(#panel)"/>
      <rect x="900" y="0" width="1" height="742" fill="${C.light}" opacity="0.18"/>
      <!-- cavity insulation hint -->
      <g opacity="0.12" stroke="${C.light}" fill="none">${Array.from({ length: 22 }, (_, i) => `<path d="M904 ${i * 34} q12 17 0 34"/>`).join("")}</g>
      <!-- the riser -->
      <rect x="${px - 26}" y="0" width="52" height="742" fill="url(#pipe)"/>
      <rect x="${px - 9}" y="0" width="4" height="742" fill="#fff" opacity="0.1"/>
      <!-- joint -->
      <rect x="${px - 34}" y="${jy - 18}" width="68" height="36" rx="4" fill="url(#pipe)"/>
      <rect x="${px - 34}" y="${jy - 18}" width="68" height="2" fill="#fff" opacity="0.3"/>
      <rect x="${px - 30}" y="170" width="60" height="22" rx="3" fill="url(#pipe)" opacity="0.8"/>
      <rect x="${px - 30}" y="640" width="60" height="22" rx="3" fill="url(#pipe)" opacity="0.8"/>
      <!-- stain on the inner face of the front leaf -->
      <ellipse cx="1150" cy="${jy + 200}" rx="70" ry="210" fill="url(#stain)" filter="url(#g24)"/>
      <!-- front leaf, translucent so the riser shows through -->
      <rect x="1140" y="0" width="56" height="742" fill="url(#panelFront)"/>
      <rect x="1140" y="0" width="1.2" height="742" fill="${C.light}" opacity="0.35"/>
      <rect x="1196" y="0" width="1" height="742" fill="${C.light}" opacity="0.12"/>
    </g>
    <!-- weep at the joint -->
    <circle cx="${px + 30}" cy="${jy + 14}" r="60" fill="${C.anomaly}" opacity="0.35" filter="url(#g24)"/>
    <circle cx="${px + 30}" cy="${jy + 14}" r="14" fill="${C.anomaly}" opacity="0.7" filter="url(#g10)"/>
    <circle cx="${px + 30}" cy="${jy + 16}" r="4" fill="#ffd2c4"/>
    ${glow(drops, "g4", 0.8)}
    <!-- floor slab -->
    <rect x="600" y="742" width="900" height="1.5" fill="url(#slabEdge)"/>
    <g opacity="0.9">${hatch}</g>
    <rect x="600" y="744" width="900" height="70" fill="url(#slabG)"/>`
  };
};

// Flow baseline: a luminous band of normal, a live line riding inside it.
subjects["flow-baseline"] = () => {
  const r = rng(5);
  const day = (x) => {
    const t = (x / 560) * Math.PI * 2;
    return Math.sin(t - 1.2) * 0.55 + Math.sin(2 * t + 0.4) * 0.28 + Math.sin(3 * t) * 0.08;
  };
  const band = (y0, amp, width, xOffset = 0) => {
    const top = [];
    const bot = [];
    const mid = [];
    for (let x = -40; x <= W + 40; x += 40) {
      const y = y0 - day(x + xOffset) * amp;
      const w = width * (0.75 + 0.35 * (0.5 + 0.5 * Math.sin((x + xOffset) / 260)));
      top.push([x, y - w]);
      bot.push([x, y + w]);
      mid.push([x, y]);
    }
    return { top, bot, mid };
  };
  const ribbon = (b) => smoothPath(b.top) + " L" + smoothPath(b.bot.slice().reverse()).slice(1) + " Z";
  const back2 = band(300, 70, 26, 300);
  const back1 = band(380, 100, 34, 140);
  const front = band(500, 150, 46, 0);
  const live = front.mid.map(([x, y]) => [x, y + (r() - 0.5) * 22]);
  const liveSmall = [];
  for (let x = -40; x <= 1240; x += 14) {
    const y = 500 - day(x) * 150;
    liveSmall.push([x, y + Math.sin(x / 9) * 4 + (r() - 0.5) * 12]);
  }
  const end = liveSmall[liveSmall.length - 1];
  return {
    defs: `
    <linearGradient id="bandG" x1="0" x2="1"><stop offset="0" stop-color="${C.accent}" stop-opacity="0"/><stop offset="0.25" stop-color="${C.accent}" stop-opacity="0.22"/><stop offset="0.8" stop-color="${C.bright}" stop-opacity="0.26"/><stop offset="1" stop-color="${C.bright}" stop-opacity="0.05"/></linearGradient>
    <linearGradient id="lineG" x1="0" x2="1"><stop offset="0" stop-color="${C.light}" stop-opacity="0"/><stop offset="0.2" stop-color="${C.light}"/><stop offset="1" stop-color="#ffffff"/></linearGradient>`,
    body: `
    <path d="${ribbon(back2)}" fill="url(#bandG)" opacity="0.35" filter="url(#g10)"/>
    <path d="${ribbon(back1)}" fill="url(#bandG)" opacity="0.5" filter="url(#g4)"/>
    <path d="${ribbon(front)}" fill="url(#bandG)" filter="url(#g24)" opacity="0.9"/>
    <path d="${ribbon(front)}" fill="url(#bandG)" opacity="0.8"/>
    <path d="${smoothPath(front.top)}" fill="none" stroke="${C.accent}" stroke-opacity="0.35" stroke-width="1"/>
    <path d="${smoothPath(front.bot)}" fill="none" stroke="${C.accent}" stroke-opacity="0.35" stroke-width="1"/>
    ${glow(`<path d="${smoothPath(liveSmall)}" fill="none" stroke="url(#lineG)" stroke-width="2.4" stroke-linejoin="round"/>`, "g10", 1)}
    <circle cx="${f(end[0])}" cy="${f(end[1])}" r="40" fill="${C.bright}" opacity="0.35" filter="url(#g24)"/>
    <circle cx="${f(end[0])}" cy="${f(end[1])}" r="6" fill="#fff"/>
    <line x1="${f(end[0])}" y1="120" x2="${f(end[0])}" y2="780" stroke="${C.light}" stroke-opacity="0.12" stroke-dasharray="2 6"/>`
  };
};

// Digital twin: an isometric wireframe building with glowing risers.
subjects["digital-twin"] = () => {
  const s = 1.1;
  const cx = 860;
  const cy = 575;
  const iso = (x, y, z) => [cx + (x - y) * 0.866 * s, cy + (x + y) * 0.5 * s - z * s];
  const bw = 300;
  const bd = 200;
  const fh = 62;
  const floors = 7;
  let plates = "";
  for (let k = 0; k <= floors; k++) {
    const z = k * fh;
    const p = [iso(0, 0, z), iso(bw, 0, z), iso(bw, bd, z), iso(0, bd, z)];
    const op = k === floors ? 0.5 : 0.18 + 0.02 * k;
    plates += `<polygon points="${pts(p)}" fill="${C.accent}" fill-opacity="${k === 0 ? 0.08 : 0.025}" stroke="${C.light}" stroke-opacity="${op}" stroke-width="1"/>`;
    if (k < floors) {
      // interior wall lines per floor
      const a = iso(bw * 0.5, 0, z);
      const b = iso(bw * 0.5, bd, z);
      plates += `<line x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b[0])}" y2="${f(b[1])}" stroke="${C.light}" stroke-opacity="0.07"/>`;
    }
  }
  let edges = "";
  [[0, 0], [bw, 0], [bw, bd], [0, bd]].forEach(([x, y], i) => {
    const a = iso(x, y, 0);
    const b = iso(x, y, floors * fh);
    edges += `<line x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b[0])}" y2="${f(b[1])}" stroke="${C.light}" stroke-opacity="${i === 3 ? 0.12 : 0.4}"/>`;
  });
  const risers = [[70, 60], [170, 120], [250, 50]];
  let rs = "";
  let nodes = "";
  let branches = "";
  risers.forEach(([x, y], ri) => {
    const a = iso(x, y, -40);
    const b = iso(x, y, floors * fh - 10);
    rs += `<line x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b[0])}" y2="${f(b[1])}" stroke="${ri === 1 ? C.bright : C.accent}" stroke-width="${ri === 1 ? 3 : 2.2}" stroke-linecap="round"/>`;
    for (let k = 0; k < floors; k++) {
      const n = iso(x, y, k * fh + fh * 0.5);
      const bEnd = iso(x + (ri === 2 ? -40 : 40), y, k * fh + fh * 0.5);
      branches += `<line x1="${f(n[0])}" y1="${f(n[1])}" x2="${f(bEnd[0])}" y2="${f(bEnd[1])}" stroke="${C.accent}" stroke-opacity="0.45" stroke-width="1.2"/>`;
      if (k % 2 === 1 || ri === 1) nodes += `<circle cx="${f(n[0])}" cy="${f(n[1])}" r="${ri === 1 ? 4 : 3}" fill="${ri === 1 ? "#fff" : C.light}"/>`;
    }
  });
  // main supply in the basement
  const m1 = iso(-60, 60, -40);
  const m2 = iso(70, 60, -40);
  const m3 = iso(170, 120, -40);
  const m4 = iso(250, 50, -40);
  const supply = `<polyline points="${pts([m1, m2, iso(170, 60, -40), m3])}" fill="none" stroke="${C.accent}" stroke-width="2" stroke-opacity="0.8"/><polyline points="${pts([iso(170, 60, -40), iso(250, 60, -40), m4])}" fill="none" stroke="${C.accent}" stroke-width="2" stroke-opacity="0.8"/>`;
  // ground grid in iso
  let ground = "";
  for (let i = -6; i <= 12; i++) {
    const a = iso(i * 50, -300, -40);
    const b = iso(i * 50, 600, -40);
    const c = iso(-300, i * 50, -40);
    const d = iso(600, i * 50, -40);
    ground += `<line x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b[0])}" y2="${f(b[1])}"/><line x1="${f(c[0])}" y1="${f(c[1])}" x2="${f(d[0])}" y2="${f(d[1])}"/>`;
  }
  const hot = iso(170, 120, 4 * fh + fh * 0.5);
  return {
    defs: `
    <radialGradient id="groundFade" cx="${cx}" cy="${cy + 60}" r="620" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <mask id="groundMask"><rect width="${W}" height="${H}" fill="url(#groundFade)"/></mask>`,
    body: `
    <g mask="url(#groundMask)" stroke="${C.light}" stroke-opacity="0.08">${ground}</g>
    <ellipse cx="${cx}" cy="${cy - 260}" rx="260" ry="320" fill="${C.accent}" opacity="0.12" filter="url(#g60)"/>
    ${plates}${edges}
    ${branches}
    ${glow(rs + supply, "g10", 1)}
    ${nodes}
    <circle cx="${f(hot[0])}" cy="${f(hot[1])}" r="34" fill="${C.bright}" opacity="0.45" filter="url(#g24)"/>
    <circle cx="${f(hot[0])}" cy="${f(hot[1])}" r="7" fill="#fff"/>
    <circle cx="${f(hot[0])}" cy="${f(hot[1])}" r="18" fill="none" stroke="${C.bright}" stroke-opacity="0.6"/>`
  };
};

// Smart meters vs leak detection: a still dial next to a living waveform.
subjects["meters-vs-detection"] = () => {
  const dx = 470;
  const dy = 450;
  const R = 190;
  let ticks = "";
  for (let i = 0; i <= 40; i++) {
    const a = (-225 + (i * 270) / 40) * (Math.PI / 180);
    const len = i % 5 === 0 ? 18 : 8;
    const r1 = R - 26;
    const r2 = r1 - len;
    ticks += `<line x1="${f(dx + Math.cos(a) * r1)}" y1="${f(dy + Math.sin(a) * r1)}" x2="${f(dx + Math.cos(a) * r2)}" y2="${f(dy + Math.sin(a) * r2)}" stroke="${C.light}" stroke-opacity="${i % 5 === 0 ? 0.55 : 0.25}" stroke-width="${i % 5 === 0 ? 2 : 1}"/>`;
  }
  const na = (-225 + 270 * 0.32) * (Math.PI / 180);
  const needle = `<line x1="${dx}" y1="${dy}" x2="${f(dx + Math.cos(na) * (R - 60))}" y2="${f(dy + Math.sin(na) * (R - 60))}" stroke="${C.light}" stroke-width="3" stroke-linecap="round"/>`;
  // living waveform: several phase-shifted traces that leave the dial
  const traces = [];
  for (let k = 0; k < 5; k++) {
    const list = [];
    for (let x = dx + R + 10; x <= W + 20; x += 10) {
      const t = (x - dx - R) / (W - dx - R);
      const env = Math.min(1, t * 3.2) * (1 - t * 0.25);
      const y = dy + env * (Math.sin(x / 38 + k * 0.7) * 70 + Math.sin(x / 91 - k * 0.4) * 55 + Math.sin(x / 17 + k) * 10 * t);
      list.push([x, y]);
    }
    traces.push(list);
  }
  const lines = traces.map((l, k) => `<path d="${smoothPath(l)}" fill="none" stroke="${k === 2 ? "url(#waveMain)" : "url(#waveSoft)"}" stroke-width="${k === 2 ? 2.6 : 1.2}" stroke-opacity="${k === 2 ? 1 : 0.5 - Math.abs(k - 2) * 0.12}"/>`).join("");
  return {
    defs: `
    <radialGradient id="dialFace" cx="0.4" cy="0.35" r="0.75"><stop offset="0" stop-color="#1c2a33"/><stop offset="0.7" stop-color="#0b1217"/><stop offset="1" stop-color="#070b0e"/></radialGradient>
    <linearGradient id="rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${C.light}" stop-opacity="0.6"/><stop offset="0.5" stop-color="${C.light}" stop-opacity="0.08"/><stop offset="1" stop-color="${C.light}" stop-opacity="0.35"/></linearGradient>
    <linearGradient id="waveMain" x1="${dx + R}" x2="${W}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${C.accent}" stop-opacity="0"/><stop offset="0.15" stop-color="${C.accent}"/><stop offset="0.7" stop-color="${C.bright}"/><stop offset="1" stop-color="#fff"/></linearGradient>
    <linearGradient id="waveSoft" x1="${dx + R}" x2="${W}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${C.accent}" stop-opacity="0"/><stop offset="0.3" stop-color="${C.accent}"/><stop offset="1" stop-color="${C.light}"/></linearGradient>`,
    body: `
    <ellipse cx="1120" cy="${dy}" rx="480" ry="160" fill="${C.accent}" opacity="0.16" filter="url(#g60)"/>
    <circle cx="${dx}" cy="${dy + 30}" r="${R + 30}" fill="#000" opacity="0.6" filter="url(#g24)"/>
    <circle cx="${dx}" cy="${dy}" r="${R}" fill="url(#dialFace)"/>
    <circle cx="${dx}" cy="${dy}" r="${R}" fill="none" stroke="url(#rim)" stroke-width="2"/>
    <circle cx="${dx}" cy="${dy}" r="${R - 12}" fill="none" stroke="${C.light}" stroke-opacity="0.08"/>
    ${ticks}
    <circle cx="${dx}" cy="${dy + 70}" r="26" fill="none" stroke="${C.light}" stroke-opacity="0.18"/>
    <circle cx="${dx}" cy="${dy + 70}" r="2" fill="${C.light}" opacity="0.4"/>
    ${needle}
    <circle cx="${dx}" cy="${dy}" r="9" fill="#0b1217" stroke="${C.light}" stroke-opacity="0.6"/>
    <path d="M${dx - R * 0.7} ${dy - R * 0.55} A${R} ${R} 0 0 1 ${dx + R * 0.45} ${dy - R * 0.82}" fill="none" stroke="#fff" stroke-opacity="0.12" stroke-width="10" stroke-linecap="round" filter="url(#g4)"/>
    <g filter="url(#g10)" opacity="0.9">${lines}</g>${lines}`
  };
};

// Riser-level localisation: vertical risers in depth, one segment lit.
subjects["riser-level"] = () => {
  const floorsY = [];
  for (let y = 90; y < 860; y += 92) floorsY.push(y);
  let floors = floorsY.map((y) => `<line x1="0" y1="${y}" x2="${W}" y2="${y}" stroke="${C.light}" stroke-opacity="0.06"/>`).join("");
  const risers = [
    { x: 620, w: 2, o: 0.22, blur: "g4" },
    { x: 760, w: 3, o: 0.35 },
    { x: 905, w: 5, o: 0.6 },
    { x: 1060, w: 7, o: 0.9, hot: true },
    { x: 1230, w: 4, o: 0.45 },
    { x: 1360, w: 2, o: 0.2, blur: "g4" }
  ];
  let body = "";
  risers.forEach((r) => {
    const line = `<rect x="${r.x - r.w / 2}" y="0" width="${r.w}" height="${H}" fill="url(#riserG)" opacity="${r.o}"/>`;
    body += r.blur ? `<g filter="url(#${r.blur})">${line}</g>` : line;
    floorsY.forEach((y) => {
      body += `<rect x="${r.x - r.w / 2 - 3}" y="${y - 3}" width="${r.w + 6}" height="6" rx="1.5" fill="${C.light}" opacity="${r.o * 0.5}"/>`;
    });
  });
  const hot = risers[3];
  const y1 = floorsY[3];
  const y2 = floorsY[5];
  return {
    defs: `
    <linearGradient id="riserG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.light}" stop-opacity="0"/><stop offset="0.15" stop-color="${C.light}"/><stop offset="0.85" stop-color="${C.accent}"/><stop offset="1" stop-color="${C.accent}" stop-opacity="0"/></linearGradient>
    <linearGradient id="hotG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.bright}" stop-opacity="0.2"/><stop offset="0.5" stop-color="#ffffff"/><stop offset="1" stop-color="${C.bright}" stop-opacity="0.2"/></linearGradient>`,
    body: `${floors}${body}
    <rect x="${hot.x - 150}" y="${y1}" width="300" height="${y2 - y1}" fill="${C.bright}" opacity="0.06"/>
    <line x1="${hot.x - 150}" y1="${y1}" x2="${hot.x + 150}" y2="${y1}" stroke="${C.bright}" stroke-opacity="0.35"/>
    <line x1="${hot.x - 150}" y1="${y2}" x2="${hot.x + 150}" y2="${y2}" stroke="${C.bright}" stroke-opacity="0.35"/>
    <ellipse cx="${hot.x}" cy="${(y1 + y2) / 2}" rx="90" ry="150" fill="${C.bright}" opacity="0.35" filter="url(#g60)"/>
    ${glow(`<rect x="${hot.x - 5}" y="${y1}" width="10" height="${y2 - y1}" rx="5" fill="url(#hotG)"/>`, "g24", 1)}
    <circle cx="${hot.x}" cy="${(y1 + y2) / 2 + 20}" r="5" fill="#fff"/>`
  };
};

// Install time: a pipe, a clamp and a stopwatch arc. The arc is a symbol for a short install, not a scale
// (the site says two minutes per sensor).
subjects["install-time"] = () => {
  const cx = 980;
  const cy = 470;
  const R = 300;
  const py = cy;
  const pr = 46;
  let ticks = "";
  for (let i = 0; i < 60; i++) {
    const a = (-90 + i * 6) * (Math.PI / 180);
    const big = i % 5 === 0;
    const r1 = R + 26;
    const r2 = r1 + (big ? 16 : 7);
    ticks += `<line x1="${f(cx + Math.cos(a) * r1)}" y1="${f(cy + Math.sin(a) * r1)}" x2="${f(cx + Math.cos(a) * r2)}" y2="${f(cy + Math.sin(a) * r2)}" stroke="${C.light}" stroke-opacity="${i <= 30 ? 0.7 : big ? 0.3 : 0.14}" stroke-width="${big ? 2 : 1}"/>`;
  }
  // the sweep, as fading segments
  let sweep = "";
  const n = 60;
  for (let i = 0; i < n; i++) {
    const a1 = (-90 + (i * 180) / n) * (Math.PI / 180);
    const a2 = (-90 + ((i + 1) * 180) / n + 0.3) * (Math.PI / 180);
    sweep += `<path d="M${f(cx + Math.cos(a1) * R)} ${f(cy + Math.sin(a1) * R)} A${R} ${R} 0 0 1 ${f(cx + Math.cos(a2) * R)} ${f(cy + Math.sin(a2) * R)}" fill="none" stroke="${C.bright}" stroke-width="4" stroke-opacity="${f(0.08 + (0.92 * (i + 1)) / n)}"/>`;
  }
  const ea = Math.PI / 2;
  const ex = cx + Math.cos(ea) * R;
  const ey = cy + Math.sin(ea) * R;
  // faint wedge
  const wedge = `<path d="M${cx} ${cy} L${cx} ${cy - R} A${R} ${R} 0 0 1 ${ex} ${ey} Z" fill="url(#wedgeG)"/>`;
  return {
    defs: `
    <linearGradient id="pipeH" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a161d"/><stop offset="0.25" stop-color="#1f3d4e"/><stop offset="0.4" stop-color="#6c9cb5"/><stop offset="0.55" stop-color="#22404f"/><stop offset="1" stop-color="#050b0f"/></linearGradient>
    <linearGradient id="clampG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b2b36"/><stop offset="0.4" stop-color="#d9f2ff"/><stop offset="0.6" stop-color="#5d8aa3"/><stop offset="1" stop-color="#0b151b"/></linearGradient>
    <linearGradient id="pipeFade" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="0.25" stop-color="#fff"/><stop offset="0.8" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <mask id="pipeMask"><rect width="${W}" height="${H}" fill="url(#pipeFade)"/></mask>
    <radialGradient id="wedgeG" cx="${cx}" cy="${cy}" r="${R}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${C.bright}" stop-opacity="0"/><stop offset="1" stop-color="${C.bright}" stop-opacity="0.1"/></radialGradient>`,
    body: `
    <circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="${C.light}" stroke-opacity="0.1" stroke-width="1"/>
    ${ticks}
    ${wedge}
    <g mask="url(#pipeMask)">
      <rect x="0" y="${py + pr - 4}" width="${W}" height="40" fill="#000" opacity="0.5" filter="url(#g24)"/>
      <rect x="0" y="${py - pr}" width="${W}" height="${pr * 2}" fill="url(#pipeH)"/>
      <rect x="0" y="${py - pr * 0.22}" width="${W}" height="2" fill="#fff" opacity="0.14"/>
    </g>
    <rect x="${cx - 70}" y="${py - pr - 30}" width="140" height="26" rx="6" fill="#0e1a21" stroke="${C.light}" stroke-opacity="0.4"/>
    <circle cx="${cx + 46}" cy="${py - pr - 17}" r="4" fill="${C.bright}"/>
    <circle cx="${cx + 46}" cy="${py - pr - 17}" r="14" fill="${C.bright}" opacity="0.5" filter="url(#g10)"/>
    <rect x="${cx - 38}" y="${py - pr - 6}" width="22" height="${pr * 2 + 12}" rx="4" fill="url(#clampG)"/>
    <rect x="${cx + 16}" y="${py - pr - 6}" width="22" height="${pr * 2 + 12}" rx="4" fill="url(#clampG)"/>
    <g filter="url(#g10)">${sweep}</g>${sweep}
    <circle cx="${f(ex)}" cy="${f(ey)}" r="36" fill="${C.bright}" opacity="0.4" filter="url(#g24)"/>
    <circle cx="${f(ex)}" cy="${f(ey)}" r="7" fill="#fff"/>
    <circle cx="${cx}" cy="${cy - R}" r="4" fill="${C.light}" opacity="0.8"/>`
  };
};

// Claim cost: a curve climbing over a faint floor plan.
subjects["claim-cost"] = () => {
  // floor plan, abstract, not a real building
  const plan = `
    <rect x="300" y="160" width="1000" height="600" />
    <path d="M300 420 H620 M620 160 V760 M620 520 H900 M900 160 V520 M1080 520 V760 M900 340 H1300 M460 420 V760" />
    <path d="M620 300 a60 60 0 0 1 60 60 M900 420 a50 50 0 0 0 -50 50 M1080 640 a50 50 0 0 1 50 -50" stroke-dasharray="3 5"/>`;
  const list = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    const x = 180 + t * 1260;
    const y = 760 - (Math.pow(t, 2.6) * 560 + t * 40);
    list.push([x, y]);
  }
  const curve = smoothPath(list);
  const area = curve + ` L${list[list.length - 1][0]} 800 L${list[0][0]} 800 Z`;
  const marks = [6, 12, 18, 24].map((i) => list[i]);
  const end = list[list.length - 1];
  return {
    defs: `
    <linearGradient id="curveG" x1="180" x2="1440" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${C.accent}" stop-opacity="0.2"/><stop offset="0.55" stop-color="${C.accent}"/><stop offset="0.85" stop-color="#ffb199"/><stop offset="1" stop-color="${C.anomaly}"/></linearGradient>
    <linearGradient id="areaG" x1="0" y1="200" x2="0" y2="800" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${C.anomaly}" stop-opacity="0.22"/><stop offset="0.5" stop-color="${C.accent}" stop-opacity="0.08"/><stop offset="1" stop-color="${C.accent}" stop-opacity="0"/></linearGradient>
    <radialGradient id="planFade" cx="800" cy="460" r="620" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff" stop-opacity="0.9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <mask id="planMask"><rect width="${W}" height="${H}" fill="url(#planFade)"/></mask>`,
    body: `
    <g mask="url(#planMask)"><g transform="translate(820 650) scale(1 0.5) rotate(45) translate(-800 -460)" fill="none" stroke="${C.light}" stroke-opacity="0.3" stroke-width="1.5" vector-effect="non-scaling-stroke">${plan}</g></g>
    <path d="${area}" fill="url(#areaG)"/>
    ${glow(`<path d="${curve}" fill="none" stroke="url(#curveG)" stroke-width="3" stroke-linecap="round"/>`, "g10", 1)}
    ${marks.map(([x, y], i) => `<line x1="${f(x)}" y1="${f(y + 14)}" x2="${f(x)}" y2="800" stroke="${C.light}" stroke-opacity="0.1" stroke-dasharray="2 6"/><circle cx="${f(x)}" cy="${f(y)}" r="${i === 3 ? 6 : 4}" fill="${i === 3 ? "#fff" : C.light}"/>`).join("")}
    <circle cx="${f(end[0])}" cy="${f(end[1])}" r="60" fill="${C.anomaly}" opacity="0.35" filter="url(#g24)"/>`
  };
};

// Insurers and building data: a shield drawn by data points.
subjects["insurer-data"] = () => {
  const r = rng(21);
  const cx = 1010;
  const top = 150;
  // Shield outline as samples: a top edge that dips slightly in the middle,
  // then two sides that curve in to the tip.
  const outline = [];
  const wHalf = 250;
  for (let i = 0; i <= 40; i++) {
    const u = (i / 40) * 2 - 1;
    outline.push([cx + u * wHalf, top + 10 + 30 * (1 - u * u)]);
  }
  const side = (sign) => {
    const list = [];
    for (let i = 1; i <= 50; i++) {
      const t = i / 50;
      list.push([cx + sign * wHalf * (1 - Math.pow(t, 2.2)), top + 10 + t * 550]);
    }
    return list;
  };
  const right = side(1);
  const left = side(-1).reverse();
  const path = [...outline, ...right, ...left];
  let dots = "";
  path.forEach(([x, y], i) => {
    const s = 1.6 + r() * 2.6;
    dots += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(s)}" fill="${i % 7 === 0 ? "#fff" : C.light}" opacity="${f(0.55 + r() * 0.45)}"/>`;
  });
  // interior field
  let field = "";
  const inside = (x, y) => {
    if (y < top + 40 || y > top + 560) return false;
    const t = (y - top - 40) / 520;
    const half = wHalf * (1 - Math.pow(t, 2.2));
    return Math.abs(x - cx) < half - 18;
  };
  for (let y = top + 60; y < top + 560; y += 22) {
    for (let x = cx - wHalf; x < cx + wHalf; x += 22) {
      if (!inside(x, y)) continue;
      const d = Math.hypot(x - cx, (y - (top + 260)) * 1.1) / 300;
      const o = Math.max(0, 0.42 - d * 0.36) * (0.4 + r() * 0.8);
      field += `<circle cx="${x}" cy="${y}" r="${f(1 + r() * 1.2)}" fill="${C.accent}" opacity="${f(o)}"/>`;
    }
  }
  // a few links from outline to field
  let links = "";
  for (let i = 0; i < 14; i++) {
    const a = path[Math.floor(r() * path.length)];
    const b = [cx + (r() - 0.5) * 260, top + 120 + r() * 340];
    if (!inside(b[0], b[1])) continue;
    links += `<line x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b[0])}" y2="${f(b[1])}" stroke="${C.accent}" stroke-opacity="0.12"/><circle cx="${f(b[0])}" cy="${f(b[1])}" r="2.5" fill="${C.bright}" opacity="0.8"/>`;
  }
  return {
    body: `
    <ellipse cx="${cx}" cy="${top + 300}" rx="300" ry="340" fill="${C.accent}" opacity="0.14" filter="url(#g60)"/>
    <polyline points="${pts(path)}" fill="none" stroke="${C.accent}" stroke-opacity="0.18" stroke-width="1"/>
    ${field}${links}
    <g filter="url(#g4)" opacity="0.9">${dots}</g>${dots}
    <circle cx="${cx}" cy="${top + 290}" r="40" fill="${C.bright}" opacity="0.25" filter="url(#g24)"/>
    <circle cx="${cx}" cy="${top + 290}" r="5" fill="#fff"/>`
  };
};

// Portfolio rollout: an isometric skyline, nodes lighting up one by one.
subjects["rollout"] = () => {
  const r = rng(33);
  const cx = 820;
  const cy = 560;
  const iso = (x, y, z) => [cx + (x - y) * 0.866, cy + (x + y) * 0.5 - z];
  const boxes = [];
  for (let gx = -4; gx <= 4; gx++) {
    for (let gy = -4; gy <= 4; gy++) {
      if (r() < 0.25) continue;
      const h = 30 + Math.pow(r(), 1.6) * 220 * (1 - Math.hypot(gx, gy) / 8);
      boxes.push({ x: gx * 90, y: gy * 90, h, lit: r() < 0.32 });
    }
  }
  boxes.sort((a, b) => a.x + a.y - (b.x + b.y));
  const s = 56;
  let out = "";
  const litTops = [];
  boxes.forEach((b) => {
    const { x, y, h } = b;
    const top = [iso(x, y, h), iso(x + s, y, h), iso(x + s, y + s, h), iso(x, y + s, h)];
    const left = [iso(x, y + s, 0), iso(x + s, y + s, 0), iso(x + s, y + s, h), iso(x, y + s, h)];
    const right = [iso(x + s, y, 0), iso(x + s, y + s, 0), iso(x + s, y + s, h), iso(x + s, y, h)];
    const dist = Math.hypot(b.x, b.y) / 520;
    const fade = Math.max(0.15, 1 - dist);
    out += `<g opacity="${f(fade)}"><polygon points="${pts(left)}" fill="#0d171e" stroke="${C.light}" stroke-opacity="0.12"/><polygon points="${pts(right)}" fill="#0a1218" stroke="${C.light}" stroke-opacity="0.1"/><polygon points="${pts(top)}" fill="${b.lit ? "#123044" : "#101c24"}" stroke="${C.light}" stroke-opacity="${b.lit ? 0.5 : 0.2}"/></g>`;
    if (b.lit) {
      const c = iso(x + s / 2, y + s / 2, h);
      litTops.push(c);
      out += `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="22" fill="${C.bright}" opacity="${f(0.5 * fade)}" filter="url(#g10)"/><circle cx="${f(c[0])}" cy="${f(c[1])}" r="4" fill="#fff" opacity="${f(fade)}"/>`;
    }
  });
  // network arcs between lit nodes, above the skyline
  let arcs = "";
  for (let i = 0; i < litTops.length - 1; i++) {
    const a = litTops[i];
    const b = litTops[i + 1];
    const mx = (a[0] + b[0]) / 2;
    const my = Math.min(a[1], b[1]) - 60 - Math.abs(a[0] - b[0]) * 0.15;
    arcs += `<path d="M${f(a[0])} ${f(a[1])} Q${f(mx)} ${f(my)} ${f(b[0])} ${f(b[1])}" fill="none" stroke="${C.accent}" stroke-opacity="0.28" stroke-width="1.2"/>`;
  }
  // ground grid
  let ground = "";
  for (let i = -6; i <= 6; i++) {
    const a = iso(i * 90 - 20, -560, 0);
    const b = iso(i * 90 - 20, 560, 0);
    const c = iso(-560, i * 90 - 20, 0);
    const d = iso(560, i * 90 - 20, 0);
    ground += `<line x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b[0])}" y2="${f(b[1])}"/><line x1="${f(c[0])}" y1="${f(c[1])}" x2="${f(d[0])}" y2="${f(d[1])}"/>`;
  }
  return {
    defs: `
    <radialGradient id="rgFade" cx="${cx}" cy="${cy}" r="640" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <mask id="rgMask"><rect width="${W}" height="${H}" fill="url(#rgFade)"/></mask>`,
    body: `
    <g mask="url(#rgMask)" stroke="${C.light}" stroke-opacity="0.09">${ground}</g>
    ${out}
    <g filter="url(#g4)">${arcs}</g>${arcs}`
  };
};

// Liquid cooling: one aisle in true perspective, a rack row and its coolant loop.
subjects["liquid-cooling"] = () => {
  const vx = 1080;
  const vy = 420;
  const fl = 620;
  const P = (X, Y, Z) => [vx + (X * fl) / Z, vy + (Y * fl) / Z];
  const line = (a, b, attrs) => `<line x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b[0])}" y2="${f(b[1])}" ${attrs}/>`;
  const quad = (list, attrs) => `<polygon points="${pts(list)}" ${attrs}/>`;
  const Xl = -1.1;
  const top = -0.8;
  const floor = 0.75;
  let floorGrid = "";
  for (let z = 1.2; z < 14; z *= 1.18) floorGrid += line(P(-3, floor, z), P(3, floor, z), "");
  for (let x = -3; x <= 3; x += 0.5) floorGrid += line(P(x, floor, 1.05), P(x, floor, 16), "");
  const row = (X, strong) => {
    let out = "";
    let z = 1.85;
    let k = 0;
    while (z < 11) {
      const z2 = z + 0.6;
      const a = P(X, top, z);
      const b = P(X, top, z2);
      const c = P(X, floor, z2);
      const d = P(X, floor, z);
      const op = strong ? Math.max(0.25, 1 - (z - 1.85) / 10) : 0.2;
      out += `<g opacity="${f(op)}">`;
      out += quad([a, b, c, d], `fill="url(#rackG)" stroke="${C.light}" stroke-opacity="0.45"`);
      for (let s = 1; s < 16; s++) {
        const y = top + ((floor - top) * s) / 16;
        out += line(P(X, y, z + 0.05), P(X, y, z2 - 0.05), `stroke="${C.light}" stroke-opacity="0.09"`);
        if (strong && (s + k) % 4 === 0) {
          const led = P(X, y - 0.03, z2 - 0.1);
          out += `<circle cx="${f(led[0])}" cy="${f(led[1])}" r="${f(Math.max(0.8, 9 / z))}" fill="${C.bright}"/>`;
        }
      }
      out += line(P(X, top, (z + z2) / 2), P(X, floor, (z + z2) / 2), `stroke="${C.light}" stroke-opacity="0.14"`);
      out += `</g>`;
      if (strong) {
        const zm = z + 0.2;
        out += line(P(X + 0.12, -0.95, zm), P(X + 0.12, top, zm), `stroke="url(#dropG)" stroke-width="${f(Math.max(1, 18 / zm))}" stroke-linecap="round" opacity="${f(op)}"`);
        const j = P(X + 0.12, -0.95, zm);
        out += `<circle cx="${f(j[0])}" cy="${f(j[1])}" r="${f(Math.max(1.5, 26 / zm))}" fill="${C.bright}" opacity="${f(op * 0.5)}" filter="url(#g10)"/>`;
      }
      z = z2 + 0.14;
      k++;
    }
    return out;
  };
  const sup = [P(Xl + 0.12, -0.95, 1.05), P(Xl + 0.12, -0.95, 12)];
  const ret = [P(Xl + 0.26, -1.02, 1.05), P(Xl + 0.26, -1.02, 12)];
  const supPoly = pts([P(Xl + 0.12, -0.93, 1.05), P(Xl + 0.12, -0.93, 12), P(Xl + 0.12, -0.97, 12), P(Xl + 0.12, -0.97, 1.05)]);
  return {
    defs: `
    <linearGradient id="rackG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a4456"/><stop offset="1" stop-color="#101d26"/></linearGradient>
    <linearGradient id="dropG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.bright}"/><stop offset="1" stop-color="${C.accent}" stop-opacity="0.3"/></linearGradient>
    <linearGradient id="supG" x1="${f(sup[0][0])}" y1="${f(sup[0][1])}" x2="${f(sup[1][0])}" y2="${f(sup[1][1])}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${C.bright}"/><stop offset="1" stop-color="${C.accent}" stop-opacity="0.2"/></linearGradient>
    <radialGradient id="floorFade" cx="${vx}" cy="${vy + 200}" r="900" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff" stop-opacity="0.2"/><stop offset="0.5" stop-color="#fff" stop-opacity="1"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <mask id="floorMask"><rect width="${W}" height="${H}" fill="url(#floorFade)"/></mask>`,
    body: `
    <ellipse cx="${vx}" cy="${vy}" rx="220" ry="160" fill="${C.bright}" opacity="0.18" filter="url(#g60)"/>
    <g mask="url(#floorMask)" stroke="${C.light}" stroke-opacity="0.1">${floorGrid}</g>
    ${row(1.1, false)}
    ${row(Xl, true)}
    ${line(ret[0], ret[1], `stroke="${C.light}" stroke-opacity="0.35" stroke-width="10"`)}
    <polygon points="${supPoly}" fill="url(#supG)" filter="url(#g10)"/>
    <polygon points="${supPoly}" fill="url(#supG)"/>
    ${line(sup[0], sup[1], `stroke="#fff" stroke-opacity="0.6" stroke-width="1.5" stroke-dasharray="14 40"`)}`
  };
};

// Non-invasive: one sensor clamped on the outside of a pipe, water flowing inside.
// No signal path is drawn: we do not show how the sensor measures.
subjects["non-invasive"] = () => {
  const py = 470;
  const pr = 120;
  const mid = 900;
  let streams = "";
  for (let k = 0; k < 9; k++) {
    const y = py - pr + 22 + k * ((pr * 2 - 44) / 8);
    const speed = 1 - Math.pow((y - py) / pr, 2);
    streams += `<line x1="0" y1="${f(y)}" x2="${W}" y2="${f(y)}" stroke="${C.accent}" stroke-opacity="${f(0.05 + speed * 0.12)}" stroke-dasharray="${f(30 + speed * 90)} ${f(40 + (1 - speed) * 60)}"/>`;
  }
  const sensor = (x) => `
    <rect x="${x - 54}" y="${py - pr - 58}" width="108" height="46" rx="10" fill="url(#sensorG)" stroke="${C.light}" stroke-opacity="0.35"/>
    <rect x="${x - 30}" y="${py - pr - 14}" width="60" height="10" rx="2" fill="#0d1a22" stroke="${C.light}" stroke-opacity="0.3"/>
    <circle cx="${x}" cy="${py - pr - 2}" r="26" fill="${C.bright}" opacity="0.45" filter="url(#g10)"/>`;
  return {
    defs: `
    <linearGradient id="wallG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfeaf7" stop-opacity="0.5"/><stop offset="1" stop-color="#3b6b85" stop-opacity="0.2"/></linearGradient>
    <linearGradient id="waterG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.accent}" stop-opacity="0.04"/><stop offset="0.5" stop-color="${C.accent}" stop-opacity="0.12"/><stop offset="1" stop-color="${C.accent}" stop-opacity="0.04"/></linearGradient>
    <linearGradient id="sensorG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1f313c"/><stop offset="1" stop-color="#0b141a"/></linearGradient>
    <linearGradient id="hFade" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="0.2" stop-color="#fff"/><stop offset="0.8" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <mask id="hMask"><rect width="${W}" height="${H}" fill="url(#hFade)"/></mask>`,
    body: `
    <g mask="url(#hMask)">
      <rect x="0" y="${py - pr}" width="${W}" height="${pr * 2}" fill="url(#waterG)"/>
      ${streams}
      <rect x="0" y="${py - pr - 10}" width="${W}" height="10" fill="url(#wallG)"/>
      <rect x="0" y="${py + pr}" width="${W}" height="10" fill="url(#wallG)" opacity="0.6"/>
      <rect x="0" y="${py + pr + 10}" width="${W}" height="60" fill="#000" opacity="0.4" filter="url(#g24)"/>
    </g>
    ${sensor(mid)}
    <circle cx="${mid}" cy="${py - pr - 4}" r="60" fill="${C.bright}" opacity="0.18" filter="url(#g24)"/>`
  };
};

// Most leaks go unnoticed: a dark still surface with a single ripple.
subjects["unnoticed"] = () => {
  const cx = 1040;
  const cy = 560;
  let rings = "";
  for (let i = 0; i < 9; i++) {
    const rx = 40 + i * 62 + i * i * 4;
    const ry = rx * 0.22;
    const o = Math.max(0, 0.75 - i * 0.085);
    rings += `<ellipse cx="${cx}" cy="${cy}" rx="${f(rx)}" ry="${f(ry)}" fill="none" stroke="${C.light}" stroke-opacity="${f(o)}" stroke-width="${f(Math.max(0.8, 2.4 - i * 0.2))}"/>`;
    // highlight on the near edge
    rings += `<path d="M${f(cx - rx * 0.6)} ${f(cy + ry * 0.8)} A${f(rx)} ${f(ry)} 0 0 0 ${f(cx + rx * 0.6)} ${f(cy + ry * 0.8)}" fill="none" stroke="${C.bright}" stroke-opacity="${f(o * 0.7)}" stroke-width="${f(Math.max(1, 3 - i * 0.25))}"/>`;
  }
  // surface lines (horizon reflections)
  let surface = "";
  for (let k = 0; k < 26; k++) {
    const y = 380 + Math.pow(k / 26, 1.7) * 520;
    surface += `<line x1="0" y1="${f(y)}" x2="${W}" y2="${f(y)}" stroke="${C.light}" stroke-opacity="${f(0.015 + (k / 26) * 0.03)}"/>`;
  }
  return {
    defs: `
    <linearGradient id="waterSurf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="0.42" stop-color="#06131b" stop-opacity="0.8"/><stop offset="1" stop-color="#02070a"/></linearGradient>`,
    body: `
    <rect x="0" y="360" width="${W}" height="${H - 360}" fill="url(#waterSurf)"/>
    <ellipse cx="${cx}" cy="370" rx="700" ry="18" fill="${C.light}" opacity="0.08" filter="url(#g10)"/>
    ${surface}
    <ellipse cx="${cx}" cy="${cy}" rx="420" ry="90" fill="${C.accent}" opacity="0.18" filter="url(#g60)"/>
    <g filter="url(#g4)" opacity="0.8">${rings}</g>${rings}
    <ellipse cx="${cx}" cy="${cy}" rx="10" ry="3" fill="#fff"/>
    <circle cx="${cx}" cy="${cy - 170}" r="5" fill="${C.light}" opacity="0.9"/>
    <line x1="${cx}" y1="${cy - 160}" x2="${cx}" y2="${cy - 20}" stroke="${C.light}" stroke-opacity="0.12" stroke-dasharray="2 8"/>`
  };
};

// Methods compared: six risers side by side, five dim, the sixth lit with one bright point.
subjects["methods-compared"] = () => {
  const xs = [0, 1, 2, 3, 4, 5].map((i) => 560 + i * 150);
  const y1 = 110;
  const y2 = 790;
  const w = 34;
  const lit = xs[5];
  const py = 430;
  let body = "";
  xs.slice(0, 5).forEach((x) => {
    body += `<rect x="${x - w / 2}" y="${y1}" width="${w}" height="${y2 - y1}" fill="url(#dimPipe)" mask="url(#pipeFadeV)"/>`;
    body += `<rect x="${x - w / 2 + 7}" y="${y1}" width="3" height="${y2 - y1}" fill="${C.light}" opacity="0.1" mask="url(#pipeFadeV)"/>`;
    // two faint collars per pipe
    [300, 620].forEach((y) => { body += `<rect x="${x - w / 2 - 4}" y="${y}" width="${w + 8}" height="10" rx="3" fill="#16242d" stroke="${C.light}" stroke-opacity="0.14"/>`; });
  });
  body += `<ellipse cx="${lit}" cy="${py}" rx="120" ry="300" fill="${C.bright}" opacity="0.16" filter="url(#g60)"/>`;
  body += glow(`<rect x="${lit - w / 2}" y="${y1}" width="${w}" height="${y2 - y1}" fill="url(#litPipe)" mask="url(#pipeFadeV)"/>`, "g24", 0.7);
  body += `<rect x="${lit - w / 2 + 7}" y="${y1}" width="3" height="${y2 - y1}" fill="#fff" opacity="0.35" mask="url(#pipeFadeV)"/>`;
  [300, 620].forEach((y) => { body += `<rect x="${lit - w / 2 - 4}" y="${y}" width="${w + 8}" height="10" rx="3" fill="#1d3a48" stroke="${C.light}" stroke-opacity="0.5"/>`; });
  // the found place: a level line across the lit riser and one bright point
  body += `<line x1="${lit - 110}" y1="${py}" x2="${lit + 110}" y2="${py}" stroke="${C.bright}" stroke-opacity="0.45"/>`;
  body += `<circle cx="${lit}" cy="${py}" r="46" fill="${C.bright}" opacity="0.45" filter="url(#g24)"/>`;
  body += `<circle cx="${lit}" cy="${py}" r="20" fill="none" stroke="${C.bright}" stroke-opacity="0.6" stroke-width="1.5"/>`;
  body += `<circle cx="${lit}" cy="${py}" r="7" fill="#fff"/>`;
  return {
    defs: `
    <linearGradient id="dimPipe" x1="0" x2="1"><stop offset="0" stop-color="#070d11"/><stop offset="0.35" stop-color="#1a2c37"/><stop offset="1" stop-color="#05090c"/></linearGradient>
    <linearGradient id="litPipe" x1="0" x2="1"><stop offset="0" stop-color="#0b2a3a"/><stop offset="0.35" stop-color="${C.accent}"/><stop offset="0.6" stop-color="#1b6f9c"/><stop offset="1" stop-color="#082030"/></linearGradient>
    <linearGradient id="pipeFadeVG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="0.2" stop-color="#fff"/><stop offset="0.8" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <mask id="pipeFadeV"><rect width="${W}" height="${H}" fill="url(#pipeFadeVG)"/></mask>`,
    body
  };
};

// Blend two hex colours (t = 0 gives a, t = 1 gives b).
const mix = (a, b, t) => {
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [p, q] = [rgb(a), rgb(b)];
  return "#" + p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, "0")).join("");
};

// Stacked strokes that shade any path as a round pipe: dark rim, soft highlight along the middle.
const tube = (d, w, dark = "#060d12", light = "#5b8aa2") => {
  let out = "";
  const n = 10;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    out += `<path d="${d}" stroke="${mix(dark, light, Math.pow(t, 1.5))}" stroke-width="${f(w * (1 - t * 0.92))}"/>`;
  }
  return `<g fill="none" stroke-linejoin="round">${out}</g>`;
};

// Apartment checklist: the face of an apartment block as a grid of windows, one riser glowing through all floors.
subjects["apartment-checklist"] = () => {
  const r = rng(47);
  const x0 = 650;
  const x1 = 1350;
  const top = 170;
  const base = 772;
  const floors = 7;
  const cols = 9;
  const fh = (base - top) / floors;
  const bay = (x1 - x0) / cols;
  const px = x0 + bay * 6; // the riser runs between two window bays
  const my = base + 40; // supply main below ground
  let windows = "";
  let slabs = "";
  let collars = "";
  for (let k = 0; k < floors; k++) {
    const y = top + k * fh;
    if (k) slabs += `<line x1="${x0}" y1="${f(y)}" x2="${x1}" y2="${f(y)}" stroke="${C.light}" stroke-opacity="0.08"/>`;
    for (let c = 0; c < cols; c++) {
      const wx = x0 + c * bay + (bay - 40) / 2;
      const near = c === 5 || c === 6;
      const lit = !near && r() < 0.17;
      const door = k === floors - 1 && c === 2;
      windows += `<rect x="${f(wx)}" y="${f(y + (door ? 14 : 20))}" width="40" height="${f(door ? fh - 14 : fh - 40)}" rx="2" fill="${lit && !door ? C.accent : "#0d1921"}" fill-opacity="${lit && !door ? 0.2 : 0.9}" stroke="${near ? C.accent : C.light}" stroke-opacity="${near ? 0.45 : 0.18}"/>`;
    }
    collars += `<rect x="${f(px - 8)}" y="${f(y + fh - 3)}" width="16" height="6" rx="2" fill="#dff6ff"/>`;
  }
  const riser = `<polyline points="${pts([[x0 - 170, my], [px, my], [px, top + 16]])}" fill="none" stroke="${C.bright}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>`;
  return {
    defs: `
    <linearGradient id="facadeG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#13202a"/><stop offset="1" stop-color="#0a1218"/></linearGradient>
    <linearGradient id="groundG" x1="${x0 - 300}" x2="${x1 + 200}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${C.light}" stop-opacity="0"/><stop offset="0.4" stop-color="${C.light}" stop-opacity="0.5"/><stop offset="0.75" stop-color="${C.light}" stop-opacity="0.5"/><stop offset="1" stop-color="${C.light}" stop-opacity="0"/></linearGradient>
    <linearGradient id="mainG" x1="${x0 - 170}" x2="${px}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="0.5" stop-color="#fff"/></linearGradient>
    <mask id="mainMask"><rect width="${W}" height="${H}" fill="url(#mainG)"/></mask>`,
    body: `
    <rect x="${x0}" y="${top + 20}" width="${x1 - x0}" height="${base - top}" fill="#000" opacity="0.5" filter="url(#g24)"/>
    <rect x="${x0}" y="${top}" width="${x1 - x0}" height="${base - top}" fill="url(#facadeG)" fill-opacity="0.92" stroke="${C.light}" stroke-opacity="0.32"/>
    <rect x="${x0 - 8}" y="${top - 10}" width="${x1 - x0 + 16}" height="10" fill="#16252e" stroke="${C.light}" stroke-opacity="0.3"/>
    ${slabs}${windows}
    <rect x="${x0 - 300}" y="${base}" width="${x1 - x0 + 500}" height="1.5" fill="url(#groundG)"/>
    <ellipse cx="${px}" cy="${(top + base) / 2}" rx="70" ry="300" fill="${C.bright}" opacity="0.2" filter="url(#g60)"/>
    <g mask="url(#mainMask)">${glow(riser, "g10", 1)}<polyline points="${pts([[px, my], [px, top + 16]])}" fill="none" stroke="#fff" stroke-opacity="0.7" stroke-width="1.5"/></g>
    ${collars}`
  };
};

// Reduce claims: rings spreading from one point, cut off where they reach a bright vertical line.
subjects["reduce-claims"] = () => {
  const cx = 960;
  const cy = 450;
  const lx = 1250;
  let rings = "";
  let hits = "";
  for (let i = 0; i < 7; i++) {
    const rad = 36 + i * 60;
    const t = i / 6;
    rings += `<circle cx="${cx}" cy="${cy}" r="${rad}" fill="none" stroke="${mix(C.anomaly, C.light, Math.min(1, t * 2.6))}" stroke-opacity="${f(0.8 - t * 0.68)}" stroke-width="${f(2.8 - t * 1.4)}"/>`;
    if (rad > lx - cx) {
      const dy = Math.sqrt(rad * rad - (lx - cx) * (lx - cx));
      [cy - dy, cy + dy].forEach((y) => { hits += `<circle cx="${lx}" cy="${f(y)}" r="3" fill="#fff" opacity="${f(1 - t * 0.5)}"/>`; });
    }
  }
  const bar = `<rect x="${lx - 2.5}" y="50" width="5" height="800" rx="2.5" fill="url(#barG)"/>`;
  return {
    defs: `
    <clipPath id="leftOf"><rect x="0" y="0" width="${lx}" height="${H}"/></clipPath>
    <radialGradient id="spreadG" cx="${cx}" cy="${cy}" r="400" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${C.anomaly}" stop-opacity="0.16"/><stop offset="0.5" stop-color="${C.accent}" stop-opacity="0.06"/><stop offset="1" stop-color="${C.accent}" stop-opacity="0"/></radialGradient>
    <linearGradient id="barG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.bright}" stop-opacity="0"/><stop offset="0.25" stop-color="${C.bright}"/><stop offset="0.5" stop-color="#fff"/><stop offset="0.75" stop-color="${C.bright}"/><stop offset="1" stop-color="${C.bright}" stop-opacity="0"/></linearGradient>`,
    body: `
    <g clip-path="url(#leftOf)">
      <circle cx="${cx}" cy="${cy}" r="400" fill="url(#spreadG)"/>
      ${rings}
    </g>
    <rect x="${lx - 60}" y="120" width="120" height="660" fill="${C.bright}" opacity="0.14" filter="url(#g60)"/>
    ${glow(bar, "g10", 1)}
    ${hits}
    <circle cx="${cx}" cy="${cy}" r="34" fill="${C.anomaly}" opacity="0.4" filter="url(#g24)"/>
    <circle cx="${cx}" cy="${cy}" r="6" fill="#ffd2c4"/>`
  };
};

// Cable or flow sensing: a sensing cable on the floor with a dull orange point, a pipe above it with a bright ring.
subjects["cable-vs-flow"] = () => {
  const r = rng(71);
  const cx = 1000;
  const cy = 640;
  const P = (x, y, z) => [cx + x * 0.95 - y * 0.6, cy + x * 0.24 + y * 0.36 - z];
  const seg = (a, b) => `M${f(a[0])},${f(a[1])} L${f(b[0])},${f(b[1])}`;
  const L = 520; // half length of both lines
  const zp = 270; // pipe height above the floor
  let floor = "";
  for (let i = -8; i <= 8; i++) floor += `<path d="${seg(P(i * 90, -360, 0), P(i * 90, 360, 0))}"/>`;
  for (let j = -4; j <= 4; j++) floor += `<path d="${seg(P(-720, j * 90, 0), P(720, j * 90, 0))}"/>`;
  const cable = seg(P(-L, 0, 0), P(L, 0, 0));
  const pipe = seg(P(-L, 0, zp), P(L, 0, zp));
  // a small puddle that has just reached the cable
  const wx = -170;
  const puddle = [];
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const k = 0.82 + r() * 0.36;
    puddle.push(P(wx + 20 + Math.cos(a) * 120 * k, 74 + Math.sin(a) * 70 * k, 0));
  }
  puddle.push(puddle[0]);
  const wet = P(wx, 0, 0);
  // the ring on the pipe, split so its far half sits behind the pipe
  const rx0 = 210;
  const rr = 38;
  const arc = (t0, t1) => {
    const list = [];
    for (let i = 0; i <= 24; i++) {
      const t = t0 + ((t1 - t0) * i) / 24;
      list.push(P(rx0, Math.cos(t) * rr, zp + Math.sin(t) * rr));
    }
    return pts(list);
  };
  const mid = 0.47; // direction of the viewer in the ring's plane
  const ringBack = `<polyline points="${arc(mid + Math.PI / 2, mid + Math.PI * 1.5)}" fill="none" stroke="${C.accent}" stroke-width="8" stroke-linecap="round"/>`;
  const ringFront = `<polyline points="${arc(mid - Math.PI / 2, mid + Math.PI / 2)}" fill="none" stroke="${C.bright}" stroke-width="8" stroke-linecap="round"/>`;
  const rc = P(rx0, 0, zp);
  const hangers = [-300, 400].map((x) => { const [hx, hy] = P(x, 0, zp); return `<rect x="${f(hx - 1.5)}" y="0" width="3" height="${f(hy)}" fill="url(#hangG)"/><rect x="${f(hx - 9)}" y="${f(hy - 30)}" width="18" height="8" rx="2" fill="#1b2d38" stroke="${C.light}" stroke-opacity="0.35"/>`; }).join("");
  return {
    defs: `
    <radialGradient id="tileFade" cx="${cx}" cy="${cy}" r="620" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <mask id="tileMask"><rect width="${W}" height="${H}" fill="url(#tileFade)"/></mask>
    <linearGradient id="runFade" x1="${cx - L * 0.95}" x2="${cx + L * 0.95}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="0.2" stop-color="#fff"/><stop offset="0.82" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <mask id="runMask"><rect width="${W}" height="${H}" fill="url(#runFade)"/></mask>
    <linearGradient id="hangG" x1="0" y1="0" x2="0" y2="1"><stop offset="0.1" stop-color="${C.light}" stop-opacity="0"/><stop offset="1" stop-color="${C.light}" stop-opacity="0.4"/></linearGradient>`,
    body: `
    <g mask="url(#tileMask)" fill="none" stroke="${C.light}" stroke-opacity="0.16">${floor}</g>
    <path d="${smoothPath(puddle)} Z" fill="${C.accent}" fill-opacity="0.1" stroke="${C.light}" stroke-opacity="0.3"/>
    <g mask="url(#runMask)">
      <path d="${cable}" fill="none" stroke="#000" stroke-opacity="0.6" stroke-width="14" filter="url(#g4)" transform="translate(0 6)"/>
      <path d="${cable}" fill="none" stroke="#2b4453" stroke-width="7"/>
      <path d="${cable}" fill="none" stroke="${C.light}" stroke-opacity="0.45" stroke-width="2" stroke-dasharray="4 8"/>
    </g>
    <circle cx="${f(wet[0])}" cy="${f(wet[1])}" r="22" fill="${C.anomaly}" opacity="0.3" filter="url(#g10)"/>
    <circle cx="${f(wet[0])}" cy="${f(wet[1])}" r="7" fill="${C.anomaly}" opacity="0.8"/>
    <circle cx="${f(rc[0])}" cy="${f(rc[1])}" r="70" fill="${C.bright}" opacity="0.3" filter="url(#g24)"/>
    ${hangers}
    ${ringBack}
    <g mask="url(#runMask)">${tube(pipe, 46, "#060d12", "#6f9fb7")}</g>
    ${glow(ringFront, "g10", 1)}`
  };
};

// Business case: two stacks of slabs, a tall dim orange one (cost of doing nothing) and a short bright blue one.
subjects["business-case"] = () => {
  const s = 130;
  const h = 40;
  const gap = 9;
  const gy = 630; // back corner of both stacks at ground level
  const dark = "#0a1218";
  const stack = (ox, n, col, lit) => {
    const iso = (x, y, z) => [ox + (x - y) * 0.866, gy + (x + y) * 0.5 - z];
    let out = "";
    for (let k = 0; k < n; k++) {
      const z0 = k * (h + gap);
      const z1 = z0 + h;
      const top = [iso(0, 0, z1), iso(s, 0, z1), iso(s, s, z1), iso(0, s, z1)];
      const left = [iso(0, s, z0), iso(s, s, z0), iso(s, s, z1), iso(0, s, z1)];
      const right = [iso(s, 0, z0), iso(s, s, z0), iso(s, s, z1), iso(s, 0, z1)];
      const so = lit ? 0.95 : 0.42;
      out += `<polygon points="${pts(left)}" fill="${mix(dark, col, lit ? 0.42 : 0.13)}" stroke="${col}" stroke-opacity="${so}"/>`;
      out += `<polygon points="${pts(right)}" fill="${mix(dark, col, lit ? 0.26 : 0.07)}" stroke="${col}" stroke-opacity="${so}"/>`;
      out += `<polygon points="${pts(top)}" fill="${mix(dark, col, lit ? 0.72 : 0.2)}" stroke="${lit ? "#dffbff" : col}" stroke-opacity="${lit ? 1 : 0.5}"/>`;
    }
    return out;
  };
  const xa = 850;
  const xb = 1190;
  let ground = "";
  const g = (x, y) => [1020 + (x - y) * 0.866, gy + 65 + (x + y) * 0.5];
  for (let i = -7; i <= 7; i++) {
    const [a, b, c, d] = [g(i * 65, -455), g(i * 65, 455), g(-455, i * 65), g(455, i * 65)];
    ground += `<line x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b[0])}" y2="${f(b[1])}"/><line x1="${f(c[0])}" y1="${f(c[1])}" x2="${f(d[0])}" y2="${f(d[1])}"/>`;
  }
  const tall = stack(xa, 8, C.anomaly, false);
  const short = stack(xb, 2, C.accent, true);
  return {
    defs: `
    <radialGradient id="bcFade" cx="1020" cy="${gy + 65}" r="560" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <mask id="bcMask"><rect width="${W}" height="${H}" fill="url(#bcFade)"/></mask>`,
    body: `
    <g mask="url(#bcMask)" stroke="${C.light}" stroke-opacity="0.08">${ground}</g>
    <ellipse cx="${xa}" cy="${gy + 70}" rx="150" ry="50" fill="#000" opacity="0.6" filter="url(#g24)"/>
    <ellipse cx="${xb}" cy="${gy + 70}" rx="170" ry="60" fill="${C.bright}" opacity="0.22" filter="url(#g24)"/>
    ${tall}
    <ellipse cx="${xb}" cy="${gy - 20}" rx="150" ry="110" fill="${C.bright}" opacity="0.2" filter="url(#g60)"/>
    <g filter="url(#g10)" opacity="0.8">${short}</g>${short}`
  };
};

// Leak signs: an elbow joint with one bright drop forming under it and a faint stain on the surface below.
subjects["leak-signs"] = () => {
  const r = rng(83);
  const ex = 1040; // the vertical leg
  const ey = 330; // the horizontal leg
  const w = 60;
  const bend = 74;
  const run = `M0,${ey} H${ex - bend} Q${ex},${ey} ${ex},${ey - bend} V0`;
  const fitting = `M${ex - bend - 40},${ey} H${ex - bend} Q${ex},${ey} ${ex},${ey - bend} V${ey - bend - 40}`;
  const dx = ex - bend - 14; // the drop hangs under the joint
  const dy = ey + w / 2 + 6;
  const drop = `<path d="M${dx},${dy} C${dx - 3},${dy + 14} ${dx - 13},${dy + 22} ${dx - 13},${dy + 33} a13,13 0 0 0 26,0 C${dx + 13},${dy + 22} ${dx + 3},${dy + 14} ${dx},${dy} Z" fill="url(#dropFill)"/>`;
  const sy = 736; // centre of the stain
  let stain = "";
  for (let j = 0; j < 4; j++) {
    const k = 0.34 + j * 0.22;
    const list = [];
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const n = 0.86 + r() * 0.28;
      list.push([dx + 14 * j + Math.cos(a) * 250 * k * n, sy + Math.sin(a) * 50 * k * n]);
    }
    list.push(list[0]);
    stain += `<path d="${smoothPath(list)} Z" fill="${C.anomaly}" fill-opacity="${j === 0 ? 0.07 : 0.025}" stroke="${C.anomaly}" stroke-opacity="${f(0.3 - j * 0.06)}" stroke-width="1.2"/>`;
  }
  return {
    defs: `
    <linearGradient id="legFadeH" x1="0" x2="1"><stop offset="0.1" stop-color="#fff" stop-opacity="0"/><stop offset="0.36" stop-color="#fff"/></linearGradient>
    <linearGradient id="legFadeV" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000"/><stop offset="0.2" stop-color="#000" stop-opacity="0"/></linearGradient>
    <mask id="legMask"><rect width="${W}" height="${H}" fill="url(#legFadeH)"/><rect width="${W}" height="${H}" fill="url(#legFadeV)"/></mask>
    <linearGradient id="dropFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.bright}"/><stop offset="0.7" stop-color="#e9fdff"/><stop offset="1" stop-color="#fff"/></linearGradient>
    <linearGradient id="floorEdge" x1="${dx - 520}" x2="${dx + 520}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${C.light}" stop-opacity="0"/><stop offset="0.5" stop-color="${C.light}" stop-opacity="0.4"/><stop offset="1" stop-color="${C.light}" stop-opacity="0"/></linearGradient>`,
    body: `
    <g mask="url(#legMask)">
      ${tube(run, w)}
      ${tube(fitting, w + 14, "#0a151c", "#7fb0c8")}
      <rect x="${ex - bend - 58}" y="${ey - w / 2 - 12}" width="20" height="${w + 24}" rx="4" fill="#1b2d38" stroke="${C.light}" stroke-opacity="0.45"/>
      <rect x="${ex - w / 2 - 12}" y="${ey - bend - 58}" width="${w + 24}" height="20" rx="4" fill="#1b2d38" stroke="${C.light}" stroke-opacity="0.45"/>
    </g>
    <rect x="${dx - 520}" y="${sy - 74}" width="1040" height="1.5" fill="url(#floorEdge)"/>
    <ellipse cx="${dx + 20}" cy="${sy}" rx="200" ry="34" fill="${C.anomaly}" opacity="0.11" filter="url(#g24)"/>
    ${stain}
    <line x1="${dx}" y1="${dy + 64}" x2="${dx}" y2="${sy - 14}" stroke="${C.light}" stroke-opacity="0.14" stroke-dasharray="2 8"/>
    <path d="M${dx - 18},${ey + w / 2 + 7} H${dx + 12}" stroke="${C.bright}" stroke-opacity="0.6" stroke-width="2" stroke-linecap="round"/>
    <circle cx="${dx}" cy="${dy + 28}" r="46" fill="${C.bright}" opacity="0.4" filter="url(#g24)"/>
    ${glow(drop, "g4", 0.9)}
    <ellipse cx="${dx - 4}" cy="${dy + 30}" rx="3" ry="6" fill="#fff" opacity="0.9"/>`
  };
};

// Alert response: a cut through a building, one floor marked by a bright point, a path of light leading up to it.
subjects["alert-response"] = () => {
  const r = rng(97);
  const x0 = 800;
  const x1 = 1250;
  const ground = 772;
  const fh = 104;
  const floors = 6;
  const top = ground - floors * fh;
  const core = 1182; // centre of the stair shaft
  const lvl = 4; // the marked floor, ground floor = 0
  const walk = (k) => ground - k * fh - 18;
  let shell = "";
  for (let k = 0; k <= floors; k++) {
    const y = ground - k * fh;
    const open = k > 0 && k < floors;
    const slab = (a, b) => `<rect x="${a}" y="${y - 7}" width="${b - a}" height="7" fill="#17262f" stroke="${C.light}" stroke-opacity="${k === floors ? 0.45 : 0.3}"/>`;
    shell += open ? slab(x0, core - 36) + slab(core + 36, x1) : slab(x0, x1);
    if (k < floors) {
      const n = 1 + Math.floor(r() * 2);
      for (let i = 0; i < n; i++) {
        const x = Math.round(x0 + 70 + r() * (core - 130 - x0 - 70));
        shell += `<line x1="${x}" y1="${y - fh}" x2="${x}" y2="${y - 7}" stroke="${C.light}" stroke-opacity="0.1"/>`;
      }
    }
  }
  // outer walls, with a door opening at ground level on the left
  shell += `<rect x="${x0}" y="${top - 7}" width="8" height="${floors * fh - 78}" fill="#17262f" stroke="${C.light}" stroke-opacity="0.3"/>`;
  shell += `<rect x="${x1 - 8}" y="${top - 7}" width="8" height="${floors * fh}" fill="#17262f" stroke="${C.light}" stroke-opacity="0.3"/>`;
  shell += `<line x1="${core - 36}" y1="${top}" x2="${core - 36}" y2="${ground - fh}" stroke="${C.light}" stroke-opacity="0.14"/>`;
  let hatch = "";
  for (let x = 480; x < 1500; x += 18) hatch += `<path d="M${x} ${ground + 4} l-20 36" stroke="${C.light}" stroke-opacity="${f(0.12 * (1 - Math.abs(x - 1000) / 520))}"/>`;
  const sx = 560; // where the path starts, outside the door
  const tx = 930; // the marked point
  const c = 20;
  const legs = [
    [`M${sx},${walk(0)} H${core - c} Q${core},${walk(0)} ${core},${walk(0) - c}`, "pathA"],
    [`M${core},${walk(0) - c} V${walk(lvl) + c}`, "pathB"],
    [`M${core},${walk(lvl) + c} Q${core},${walk(lvl)} ${core - c},${walk(lvl)} H${tx}`, "pathC"]
  ];
  const route = legs.map(([d, id]) => `<path d="${d}" fill="none" stroke="url(#${id})" stroke-width="4" stroke-linecap="round"/>`).join("");
  return {
    defs: `
    <linearGradient id="pathA" x1="${sx}" x2="${core}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${C.accent}" stop-opacity="0"/><stop offset="0.35" stop-color="${C.accent}" stop-opacity="0.8"/><stop offset="1" stop-color="${C.accent}"/></linearGradient>
    <linearGradient id="pathB" x1="0" y1="${walk(0)}" x2="0" y2="${walk(lvl)}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${C.accent}"/><stop offset="1" stop-color="${C.bright}"/></linearGradient>
    <linearGradient id="pathC" x1="${core}" x2="${tx}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${C.bright}"/><stop offset="1" stop-color="#fff"/></linearGradient>
    <linearGradient id="arGround" x1="440" x2="1520" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${C.light}" stop-opacity="0"/><stop offset="0.5" stop-color="${C.light}" stop-opacity="0.5"/><stop offset="1" stop-color="${C.light}" stop-opacity="0"/></linearGradient>`,
    body: `
    <rect x="${x0}" y="${top}" width="${x1 - x0}" height="${floors * fh}" fill="#081017" opacity="0.75"/>
    <rect x="${x0 + 8}" y="${ground - (lvl + 1) * fh}" width="${x1 - x0 - 16}" height="${fh - 7}" fill="${C.bright}" opacity="0.07"/>
    ${shell}
    <rect x="440" y="${ground}" width="1080" height="1.5" fill="url(#arGround)"/>
    ${hatch}
    ${glow(route, "g10", 1)}
    <circle cx="${sx}" cy="${walk(0)}" r="4" fill="${C.light}" opacity="0.7"/>
    <circle cx="${tx}" cy="${walk(lvl)}" r="46" fill="${C.bright}" opacity="0.5" filter="url(#g24)"/>
    <circle cx="${tx}" cy="${walk(lvl)}" r="20" fill="none" stroke="${C.bright}" stroke-opacity="0.65" stroke-width="1.5"/>
    <circle cx="${tx}" cy="${walk(lvl)}" r="7" fill="#fff"/>`
  };
};

// Integrations: one glowing hub, thin lines to four smaller square nodes.
subjects["integrations"] = () => {
  const cx = 990;
  const cy = 450;
  const nodes = [[690, 256, 100], [1300, 230, 84], [730, 670, 84], [1270, 646, 104]];
  let links = "";
  let squares = "";
  nodes.forEach(([x, y, s], i) => {
    links += `<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="${C.accent}" stroke-opacity="0.6" stroke-width="1.5"/>`;
    const t = 0.42 + i * 0.07;
    const [qx, qy] = [cx + (x - cx) * t, cy + (y - cy) * t];
    links += `<circle cx="${f(qx)}" cy="${f(qy)}" r="9" fill="${C.bright}" opacity="0.6" filter="url(#g4)"/><circle cx="${f(qx)}" cy="${f(qy)}" r="3" fill="#fff"/>`;
    const q = s * 0.2;
    squares += `<rect x="${x - s / 2}" y="${y - s / 2}" width="${s}" height="${s}" rx="12" fill="#0b151c" stroke="${C.light}" stroke-opacity="0.55" stroke-width="1.5"/>`;
    squares += `<rect x="${f(x - q)}" y="${f(y - q)}" width="${f(q * 2)}" height="${f(q * 2)}" rx="4" fill="${C.accent}" fill-opacity="0.12" stroke="${C.accent}" stroke-opacity="0.6"/>`;
  });
  const core = `<circle cx="${cx}" cy="${cy}" r="26" fill="url(#hubG)"/>`;
  return {
    defs: `
    <radialGradient id="hubG"><stop offset="0" stop-color="#fff"/><stop offset="0.45" stop-color="#b8f6ff"/><stop offset="1" stop-color="${C.accent}"/></radialGradient>`,
    body: `
    <circle cx="${cx}" cy="${cy}" r="150" fill="${C.accent}" opacity="0.22" filter="url(#g60)"/>
    ${links}${squares}
    <circle cx="${cx}" cy="${cy}" r="100" fill="#081219" opacity="0.6"/>
    <circle cx="${cx}" cy="${cy}" r="100" fill="none" stroke="${C.light}" stroke-opacity="0.2" stroke-dasharray="2 8"/>
    <circle cx="${cx}" cy="${cy}" r="62" fill="none" stroke="${C.bright}" stroke-opacity="0.55" stroke-width="1.5"/>
    <circle cx="${cx}" cy="${cy}" r="60" fill="${C.bright}" opacity="0.3" filter="url(#g24)"/>
    ${glow(core, "g10", 0.7)}`
  };
};

// Shutoff valves: one pipe, a valve with its handwheel on the left half, a bright ring clamped on the right half.
subjects["shutoff-valves"] = () => {
  const py = 530;
  const pr = 36;
  const vx = 740; // valve
  const wy = 300; // handwheel centre
  const wr = [108, 30]; // handwheel radii, seen from slightly above
  const kx = 1200; // ring
  const kr = [13, pr + 14]; // curvature and half height of the band
  const kw = 17; // half width of the band
  let spokes = "";
  [28, 152, 208, 332].forEach((deg) => {
    const a = (deg * Math.PI) / 180;
    spokes += `<line x1="${vx}" y1="${wy}" x2="${f(vx + Math.cos(a) * wr[0])}" y2="${f(wy + Math.sin(a) * wr[1])}" stroke="#7fa8bd" stroke-width="5" stroke-linecap="round"/>`;
  });
  const flange = (x) => `<rect x="${x - 8}" y="${py - pr - 15}" width="16" height="${pr * 2 + 30}" rx="3" fill="url(#steelV)" stroke="${C.light}" stroke-opacity="0.35"/>`;
  const ring = `<path d="M${kx - kw},${py - kr[1]} A${kr[0]},${kr[1]} 0 0 0 ${kx - kw},${py + kr[1]} H${kx + kw} A${kr[0]},${kr[1]} 0 0 1 ${kx + kw},${py - kr[1]} Z" fill="url(#ringG)"/>`;
  return {
    defs: `
    <linearGradient id="pipeH" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a161d"/><stop offset="0.25" stop-color="#1f3d4e"/><stop offset="0.4" stop-color="#6c9cb5"/><stop offset="0.55" stop-color="#22404f"/><stop offset="1" stop-color="#050b0f"/></linearGradient>
    <linearGradient id="steelV" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#14232c"/><stop offset="0.38" stop-color="#8fb9cf"/><stop offset="0.6" stop-color="#335364"/><stop offset="1" stop-color="#091217"/></linearGradient>
    <linearGradient id="ringG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b7f99"/><stop offset="0.36" stop-color="#eaffff"/><stop offset="0.6" stop-color="${C.bright}"/><stop offset="1" stop-color="#0a6076"/></linearGradient>
    <linearGradient id="steelH" x1="0" x2="1"><stop offset="0" stop-color="#1a2c37"/><stop offset="0.4" stop-color="#a9d0e3"/><stop offset="1" stop-color="#22394a"/></linearGradient>
    <linearGradient id="pipeFade" x1="0" x2="1"><stop offset="0.08" stop-color="#fff" stop-opacity="0"/><stop offset="0.32" stop-color="#fff"/><stop offset="0.86" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <mask id="pipeMask"><rect width="${W}" height="${H}" fill="url(#pipeFade)"/></mask>`,
    body: `
    <g mask="url(#pipeMask)">
      <rect x="0" y="${py + pr - 4}" width="${W}" height="40" fill="#000" opacity="0.5" filter="url(#g24)"/>
      <rect x="0" y="${py - pr}" width="${W}" height="${pr * 2}" fill="url(#pipeH)"/>
      <rect x="0" y="${py - pr * 0.22}" width="${W}" height="2" fill="#fff" opacity="0.14"/>
    </g>
    <!-- valve body, bonnet and stem -->
    <rect x="${vx - 6}" y="${wy}" width="12" height="${py - pr - 84 - wy}" fill="url(#steelH)"/>
    <polygon points="${pts([[vx - 46, py - pr - 6], [vx + 46, py - pr - 6], [vx + 24, py - pr - 74], [vx - 24, py - pr - 74]])}" fill="#14232c" stroke="${C.light}" stroke-opacity="0.35"/>
    <rect x="${vx - 34}" y="${py - pr - 86}" width="68" height="12" rx="3" fill="url(#steelV)" stroke="${C.light}" stroke-opacity="0.35"/>
    <rect x="${vx - 62}" y="${py - pr - 7}" width="124" height="${pr * 2 + 14}" rx="10" fill="url(#steelV)" stroke="${C.light}" stroke-opacity="0.3"/>
    ${flange(vx - 70)}${flange(vx + 70)}
    <!-- handwheel -->
    <ellipse cx="${vx}" cy="${wy + 14}" rx="${wr[0]}" ry="${wr[1]}" fill="#000" opacity="0.45" filter="url(#g10)"/>
    ${spokes}
    <ellipse cx="${vx}" cy="${wy}" rx="${wr[0]}" ry="${wr[1]}" fill="none" stroke="url(#steelH)" stroke-width="11"/>
    <ellipse cx="${vx}" cy="${wy - 2}" rx="${wr[0]}" ry="${wr[1]}" fill="none" stroke="#fff" stroke-opacity="0.25" stroke-width="1.5"/>
    <ellipse cx="${vx}" cy="${wy}" rx="18" ry="7" fill="#22394a" stroke="${C.light}" stroke-opacity="0.6"/>
    <!-- the ring -->
    <ellipse cx="${kx}" cy="${py}" rx="80" ry="110" fill="${C.bright}" opacity="0.28" filter="url(#g60)"/>
    ${glow(ring, "g10", 1)}`
  };
};

// Glossary: a grid of outlined tiles, each with a simple pipe symbol, one tile lit.
subjects["glossary"] = () => {
  const s = 108;
  const gap = 24;
  const cols = 5;
  const rows = 4;
  const gx = 1000 - (cols * s + (cols - 1) * gap) / 2;
  const gy = 450 - (rows * s + (rows - 1) * gap) / 2;
  const lit = [3, 1];
  // symbols on a 100 x 100 field
  const glyphs = [
    `<path d="M18,50 H82"/>`,
    `<path d="M18,50 H44 Q52,50 52,58 V82"/>`,
    `<path d="M18,50 H82 M50,50 V82"/>`,
    `<path d="M18,50 H32 M68,50 H82 M32,36 L68,64 V36 L32,64 Z"/>`,
    `<path d="M18,34 H82 M50,46 C47,55 39,61 39,69 a11,11 0 0 0 22,0 C61,61 53,55 50,46 Z"/>`,
    `<path d="M18,50 H32 M68,50 H82 M50,50 L60,38"/><circle cx="50" cy="50" r="18"/>`,
    `<path d="M18,50 H64 M64,34 V66"/>`,
    `<path d="M18,50 H36 M36,32 L64,42 V58 L36,68 Z M64,50 H82"/>`,
    `<path d="M18,50 H82"/><ellipse cx="50" cy="50" rx="8" ry="21"/>`,
    `<path d="M18,50 H80 M66,36 L80,50 L66,64"/>`,
    `<path d="M50,18 V82 M38,36 H62 M38,64 H62"/>`,
    `<path d="M18,50 H82 M50,18 V82"/>`,
    `<path d="M18,50 H30 M70,50 H82 M42,39 L61,50 L42,61 Z"/><circle cx="50" cy="50" r="20"/>`,
    `<path d="M18,50 H40 M60,50 H82"/><rect x="40" y="36" width="20" height="28" rx="3"/>`,
    `<path d="M28,24 V58 a12,12 0 0 0 24,0 V46 H82"/>`,
    `<path d="M18,40 H82 M18,60 H82"/>`,
    `<path d="M22,56 H60 Q70,56 70,66 V78 M44,56 V38 M32,38 H56"/>`,
    `<path d="M18,62 H36 V36 H64 V62 H82"/>`,
    `<path d="M18,50 H82 M43,26 V74 M57,26 V74"/>`,
    `<path d="M18,56 H82 M42,56 L64,26"/>`
  ];
  let tiles = "";
  let hot = "";
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const x = gx + i * (s + gap);
      const y = gy + j * (s + gap);
      const on = i === lit[0] && j === lit[1];
      const fade = Math.max(0.35, 1 - Math.hypot(i - lit[0], j - lit[1]) * 0.19);
      const glyph = `<g transform="translate(${f(x)} ${f(y)}) scale(${s / 100})" fill="none" stroke="${on ? "#fff" : C.light}" stroke-opacity="${on ? 1 : 0.6}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round">${glyphs[j * cols + i]}</g>`;
      if (on) {
        hot = `<rect x="${f(x)}" y="${f(y)}" width="${s}" height="${s}" rx="14" fill="${C.bright}" opacity="0.45" filter="url(#g24)"/>
        <rect x="${f(x)}" y="${f(y)}" width="${s}" height="${s}" rx="14" fill="#0d3140" stroke="${C.bright}" stroke-width="2"/>
        ${glow(glyph, "g4", 0.9)}`;
      } else {
        tiles += `<g opacity="${f(fade)}"><rect x="${f(x)}" y="${f(y)}" width="${s}" height="${s}" rx="14" fill="#0b151c" fill-opacity="0.7" stroke="${C.light}" stroke-opacity="0.3"/>${glyph}</g>`;
      }
    }
  }
  return { body: `${tiles}${hot}` };
};

// Stage settings per id: where the focus sits, tint.
const STAGE = {
  "hidden-leaks": { fx: 1010, fy: 420, tint2: "#2a1410" },
  "flow-baseline": { fx: 900, fy: 480, gridR: 760 },
  "digital-twin": { fx: 900, fy: 420 },
  "meters-vs-detection": { fx: 900, fy: 450, gridR: 700 },
  "riser-level": { fx: 1060, fy: 420, grid: false },
  "install-time": { fx: 980, fy: 470 },
  "claim-cost": { fx: 1100, fy: 380, tint2: "#2a1410", gridR: 720 },
  "insurer-data": { fx: 1010, fy: 440 },
  "rollout": { fx: 820, fy: 420, gridR: 600 },
  "liquid-cooling": { fx: 1030, fy: 410, grid: false, tint: "#00c8e0" },
  "non-invasive": { fx: 900, fy: 470, gridR: 700 },
  "unnoticed": { fx: 1040, fy: 520, grid: false },
  "methods-compared": { fx: 1020, fy: 440, gridR: 700 },
  "apartment-checklist": { fx: 1000, fy: 450, gridR: 640 },
  "reduce-claims": { fx: 1040, fy: 450, gridR: 440 },
  "cable-vs-flow": { fx: 1000, fy: 480, grid: false },
  "business-case": { fx: 1020, fy: 480, grid: false },
  "leak-signs": { fx: 980, fy: 440, gridR: 640 },
  "alert-response": { fx: 1020, fy: 440, gridR: 640 },
  "integrations": { fx: 990, fy: 450, gridR: 680 },
  "shutoff-valves": { fx: 970, fy: 470, gridR: 700 },
  "glossary": { fx: 1000, fy: 450, grid: false }
};

function svgFor(id) {
  if (!subjects[id]) throw new Error(`No cover subject for post id "${id}"`);
  return stage({ ...STAGE[id], subject: subjects[id]() });
}

function englishPosts() {
  const dir = path.join(ROOT, "content", "blog", "en");
  return fs.readdirSync(dir).filter((f) => f.endsWith(".md")).map((file) => {
    const src = fs.readFileSync(path.join(dir, file), "utf8");
    const id = (src.match(/^id:\s*(.+)$/m) || [])[1].trim();
    const slug = ((src.match(/^slug:\s*(.+)$/m) || [])[1] || file.replace(/\.md$/, "")).trim();
    return { id, slug };
  });
}

const PY = `
import sys
from PIL import Image
src, out = sys.argv[1], sys.argv[2]
im = Image.open(src).convert("RGB")
im.save(out + ".webp", "WEBP", quality=82, method=6)
im.resize((800, 450), Image.LANCZOS).save(out + "-800.webp", "WEBP", quality=80, method=6)
# 1200x630: crop 1600x840 from the centre, then scale
og = im.crop((0, 30, 1600, 870)).resize((1200, 630), Image.LANCZOS)
og.save(out + "-og.jpg", "JPEG", quality=84, optimize=True, progressive=True)
`;

async function main() {
  let chromium;
  try {
    ({ chromium } = require("playwright"));
  } catch (err) {
    console.error("Playwright not found. Run with NODE_PATH=$(npm root -g).");
    process.exit(1);
  }
  const only = process.argv.slice(2).filter((a) => !a.startsWith("--"));
  const posts = englishPosts().filter((p) => !only.length || only.includes(p.id));
  fs.mkdirSync(OUT, { recursive: true });
  const tmp = fs.mkdtempSync(path.join(require("os").tmpdir(), "covers-"));
  const pyFile = path.join(tmp, "encode.py");
  fs.writeFileSync(pyFile, PY);
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  for (const p of posts) {
    const svg = svgFor(p.id);
    await page.setContent(`<!doctype html><html><body style="margin:0;background:#000">${svg}</body></html>`);
    const png = path.join(tmp, `${p.slug}.png`);
    await page.screenshot({ path: png, clip: { x: 0, y: 0, width: W, height: H } });
    execFileSync("python3", ["-I", pyFile, png, path.join(OUT, p.slug)]);
    const kb = (n) => Math.round(fs.statSync(path.join(OUT, n)).size / 1024);
    console.log(`${p.id.padEnd(20)} ${p.slug}  ${kb(p.slug + ".webp")} KB / ${kb(p.slug + "-800.webp")} KB / ${kb(p.slug + "-og.jpg")} KB`);
  }
  await browser.close();
  fs.rmSync(tmp, { recursive: true, force: true });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
