/*
  Home page drawings, in the same isometric projection and line weight as the
  hero (src/hero.js). Styles and motion in src/css/home.css.

    homeClampSvg(t)      a sensor snaps onto a pipe and sends waves along it
    homeLearnSvg(t)      the building's normal rhythm: a calm waveform in a soft band
    homeLocateSvg(t)     a building outline, one riser segment lights up, a pin drops
    portfolioStageSvg(t) the hero's city block, dim at first: one building lights up, then
                         the rest in waves, at the end one riser flags and an alert card
                         names it (wide composition plus a phone one)

  Each plays once when its frame gets is-playing (script.js), then idles.
  Under reduced motion the finished state shows.
*/

const { n1, baseY, RITHVIK, camera, hull, scene3, tower, draw3d, modelLayers } = require("../model3d.js");

const COS = Math.cos(Math.PI / 6);
const ER = 1.2247, EB = 0.7071;
const n2 = (v) => String(Math.round(v * 100) / 100);
const pt = (p) => `${n2(p[0])},${n2(p[1])}`;
const esc = (v) => String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const proj = (ox, oy, k = 1) => (x, y, z) => [ox + (x - z) * COS * k, oy + ((x + z) * 0.5 - y) * k];
const seg = (A, B) => `M${n2(A[0])} ${n2(A[1])}L${n2(B[0])} ${n2(B[1])}`;
const poly = (pts) => `M${pts.map(pt).join("L")}Z`;

// Front (visible) half of a ring of radius r around an axis through c (3D), sampled.
// axis: "x" ring in the y-z plane, "y" ring in the x-z plane. Visible half faces the viewer (x+y+z grows).
function ringFront(P, c, r, axis, back) {
  const pts = [];
  for (let i = 0; i <= 24; i++) {
    const phi = (-Math.PI / 4) + (Math.PI * i) / 24 + (back ? Math.PI : 0);
    const a = r * Math.cos(phi), b = r * Math.sin(phi);
    const q = axis === "x" ? [c[0], c[1] + a, c[2] + b] : [c[0] + a, c[1], c[2] + b];
    pts.push(P(...q));
  }
  return `M${pts.map(pt).join("L")}`;
}

// Iso box faces (three visible faces) for x0..x1, y0..y1, z0..z1.
function box(P, x0, x1, y0, y1, z0, z1) {
  return {
    left: poly([P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)]),
    right: poly([P(x1, y0, z0), P(x1, y0, z1), P(x1, y1, z1), P(x1, y1, z0)]),
    top: poly([P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)]),
    edges: seg(P(x0, y1, z0), P(x1, y1, z0)) + seg(P(x1, y1, z0), P(x1, y1, z1)) + seg(P(x1, y1, z1), P(x0, y1, z1)) + seg(P(x0, y1, z1), P(x0, y1, z0)) +
      seg(P(x1, y0, z0), P(x1, y1, z0)) + seg(P(x1, y0, z1), P(x1, y1, z1)) + seg(P(x0, y0, z1), P(x0, y1, z1)) +
      seg(P(x1, y0, z0), P(x1, y0, z1)) + seg(P(x1, y0, z1), P(x0, y0, z1))
  };
}

const svgOpen = (cls, vb, label) => `<svg class="vis hm-svg ${cls}" viewBox="${vb}" role="img" aria-label="${esc(label)}" focusable="false">`;

// ---------- 1. Clamp on ----------
function homeClampSvg(t) {
  const P = proj(200, 158);
  const r = 30; // pipe radius
  const x0 = -260, x1 = 150;
  const A = P(x0, 0, 0), B = P(x1, 0, 0);
  const nrm = [0.5, -0.866]; // screen normal of an x-axis tube, pointing up-right
  const w = ER * r;
  const side = (p, s) => [p[0] + nrm[0] * w * s, p[1] + nrm[1] * w * s];
  let s = `<defs><linearGradient id="hm-pipe" gradientUnits="userSpaceOnUse" x1="${n2(200 + nrm[0] * w)}" y1="${n2(158 + nrm[1] * w)}" x2="${n2(200 - nrm[0] * w)}" y2="${n2(158 - nrm[1] * w)}">` +
    `<stop offset="0" stop-color="#3b5466"/><stop offset="0.35" stop-color="#2a4152"/><stop offset="1" stop-color="#0d151b"/></linearGradient>` +
    `<linearGradient id="hm-steel" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#cdd6dd"/><stop offset="1" stop-color="#5d6a74"/></linearGradient></defs>`;
  // pipe body, shine, open end with water
  s += `<path fill="url(#hm-pipe)" d="${poly([side(A, 1), side(B, 1), side(B, -1), side(A, -1)])}"/>`;
  s += `<path class="hm-shine" d="${seg(side(A, 0.55), side(B, 0.55))}"/>`;
  s += `<path class="hm-pipe-edge" d="${seg(side(A, 1), side(B, 1))}${seg(side(A, -1), side(B, -1))}"/>`;
  s += `<ellipse class="hm-pipe-end" cx="${n2(B[0])}" cy="${n2(B[1])}" rx="${n2(ER * r)}" ry="${n2(EB * r)}" transform="rotate(-60 ${n2(B[0])} ${n2(B[1])})"/>`;
  s += `<ellipse class="hm-water-end" cx="${n2(B[0])}" cy="${n2(B[1])}" rx="${n2(ER * (r - 5))}" ry="${n2(EB * (r - 5))}" transform="rotate(-60 ${n2(B[0])} ${n2(B[1])})"/>`;
  // waves: the shared wave style (arcs that spread from the wall under the sensor and fade, as on the home
  // hero), clipped to the pipe body
  const along = [COS, 0.5];
  const C = P(-50, r, 0);
  const ang = Math.atan2(along[1], along[0]) * 180 / Math.PI;
  const arc = (k) => `M${n2(C[0] - along[0] * k * 1.3)} ${n2(C[1] - along[1] * k * 1.3)}A${n2(k * 1.3)} ${n2(k)} ${n2(ang)} 0 0 ${n2(C[0] + along[0] * k * 1.3)} ${n2(C[1] + along[1] * k * 1.3)}`;
  s += `<defs><clipPath id="hm-body"><path d="${poly([side(A, 1), side(B, 1), side(B, -1), side(A, -1)])}"/></clipPath></defs>`;
  let waves = "";
  for (let i = 0; i < 3; i++) waves += `<path class="sk-wave" d="${arc(2 * w)}" style="stroke-width:2;transform-origin:${n2(C[0])}px ${n2(C[1])}px;animation-delay:${n2(1 + i * 0.6)}s"/>`;
  s += `<g clip-path="url(#hm-body)">${waves}<path class="sk-wave-still" style="stroke-width:2" d="${arc(0.7 * w)}${arc(1.3 * w)}"/></g>`;
  // sensor: the shared housing (4.1 r long, 0.76 r deep, lighter lip, hairlines, LED) and two steel bands
  // at its ends, as on the home hero
  let sensor = "";
  [-106, 6].forEach((x) => {
    sensor += `<path class="hm-strap" d="${ringFront(P, [x, 0, 0], r + 2, "x")}"/>`;
  });
  const bx = box(P, -112, 12, r - 2, r + 21, -14, 14);
  sensor += `<path class="hm-house-l" d="${bx.left}"/><path class="hm-house-r" d="${bx.right}"/><path class="hm-house-t" d="${bx.top}"/><path class="hm-house-e" d="${bx.edges}"/>`;
  sensor += `<path class="hm-house-line" d="${seg(P(-96, r + 13, 14), P(-66, r + 13, 14))}${seg(P(-96, r + 8, 14), P(-78, r + 8, 14))}"/>`;
  const led = P(-2, r + 9, 14);
  sensor += `<circle class="hm-led" cx="${n2(led[0])}" cy="${n2(led[1])}" r="2.6"/>`;
  s += `<g class="hm-sensor">${sensor}</g>`;
  return svgOpen("hm-clamp", "0 0 400 300", t.home.how.steps[0].alt) + s + `</svg>`;
}

// ---------- 2. Learn ----------
function homeLearnSvg(t) {
  const L = 170; // one day, the pattern repeats
  const y0 = 158;
  // daily rhythm: quiet night, morning peak, midday plateau, evening peak
  const day = [[0, 26], [0.3, 2], [0.42, -30], [0.6, -12], [0.78, -36], [1, 26]];
  const pts = [];
  for (let d = -1; d < 4; d++) day.forEach(([u, v], i) => { if (i === 0 && d > -1) return; pts.push([20 + (d + u) * L, y0 + v]); });
  const smooth = (arr, dy = 0) => {
    let p = `M${n2(arr[0][0])} ${n2(arr[0][1] + dy)}`;
    for (let i = 1; i < arr.length; i++) {
      const a = arr[i - 1], c = arr[i], mx = (a[0] + c[0]) / 2;
      p += `C${n2(mx)} ${n2(a[1] + dy)} ${n2(mx)} ${n2(c[1] + dy)} ${n2(c[0])} ${n2(c[1] + dy)}`;
    }
    return p;
  };
  const top = smooth(pts, -26), bottom = smooth(pts.slice().reverse(), 26);
  const band = `${top}L${bottom.slice(1)}Z`;
  // the live line wobbles a little around the centre of the band
  const live = pts.map(([x, y], i) => [x, y + (i % 3 === 0 ? 3 : i % 3 === 1 ? -2 : 1)]);
  let s = `<defs><linearGradient id="hm-fade" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="0.14" stop-color="#fff"/><stop offset="0.86" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>` +
    `<mask id="hm-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="400" height="300"><rect x="0" y="0" width="400" height="300" fill="url(#hm-fade)"/></mask></defs>`;
  s += `<g mask="url(#hm-mask)"><g class="hm-learn-in"><g class="hm-drift">`;
  s += `<path class="hm-band" d="${band}"/>`;
  s += `<path class="hm-live" pathLength="1" d="${smooth(live)}"/>`;
  s += `</g></g></g>`;
  return svgOpen("hm-learn", "0 0 400 300", t.home.how.steps[1].alt) + s + `</svg>`;
}

// ---------- 3. Locate: Rithvik's tower, one cold riser segment flagged ----------
function homeLocateSvg(t) {
  const H = baseY(RITHVIK.floors);
  const P = camera([29, 26, 61], [-0.4, H / 2, 0.5], 45);
  const S = scene3(P);
  const sc = 2.6;
  const m = tower(S, RITHVIK, [0, 0], sc);
  const lo = m.sensors.find((q) => q.r === "e" && q.l === 8), hi = m.sensors.find((q) => q.r === "e" && q.l === 11);
  const D = draw3d(S, [10, -16, 380, 326]); // a little larger than the card: the tower fills it, roof plant and base just cropped
  const k = D.ppu;
  const w = { line: 0.75, top: 1.3, col: Math.max(1.2, 0.22 * k), cold: Math.max(1.6, 0.23 * k * 1.5), hot: Math.max(1.2, 0.19 * k * 1.4), ret: Math.max(1, 0.15 * k * 1.4), branch: Math.max(0.8, 0.12 * k * 1.3), collar: 0.9, edge: 0.6 };
  const Ls = modelLayers(D, w, true);
  let s = Ls.base + Ls.back + Ls.body + `<path class="r3-led hm-lc-leds" d="${D.d("led", null, 1.3)}"/>`;
  // alert: floors 9 to 11 marked, the cold riser from the level 8 sensor up to the level 11 one, the sensor itself
  let band = "";
  for (let l = 9; l <= 11; l++) band += `M${m.ring(m.planAt(l), baseY(l)).map((p) => D.pt(p)).map((q) => `${n1(q[0])} ${n1(q[1])}`).join("L")}Z`;
  const a = D.pt(lo.axis), b = D.pt(hi.axis);
  const segD = `M${n1(a[0])} ${n1(a[1])}L${n1(b[0])} ${n1(b[1])}`;
  const body = hull([lo.body[0], lo.body[1], [lo.body[0][0], lo.body[1][1], lo.body[0][2]], [lo.body[1][0], lo.body[0][1], lo.body[1][2]], [lo.body[0][0], lo.body[0][1], lo.body[1][2]], [lo.body[1][0], lo.body[1][1], lo.body[0][2]], [lo.body[0][0], lo.body[1][1], lo.body[1][2]], [lo.body[1][0], lo.body[0][1], lo.body[0][2]]].map(D.pt));
  const c = D.pt(lo.c), led = D.pt(lo.led), hr = 0.32 * sc * k;
  s += `<path class="r3-band" d="${band}"/>`;
  s += `<path class="r3-seg-glow" pathLength="1" stroke-width="${n2(w.cold * 3.6)}" d="${segD}"/><path class="r3-seg" pathLength="1" stroke-width="${n2(w.cold * 1.5)}" d="${segD}"/>`;
  s += `<g class="hm-lc-hot"><circle class="r3-halo" cx="${n1(c[0])}" cy="${n1(c[1])}" r="${n1(hr)}"/><circle class="r3-halo r3-halo-2" cx="${n1(c[0])}" cy="${n1(c[1])}" r="${n1(hr)}"/>` +
    `<path class="r3-hot-body" d="M${body.map((q) => `${n1(q[0])} ${n1(q[1])}`).join("L")}Z"/><circle class="r3-hot-led" cx="${n1(led[0])}" cy="${n1(led[1])}" r="1.6"/></g>`;
  return svgOpen("hm-locate r3", "0 0 400 300", t.home.how.steps[2].alt) + s + `</svg>`;
}

// ---------- 4. Portfolio stage: the hero's city block (act 3), watched one building after another ----------
// Same projection, grid pitch, box colours and roof nodes as the block in src/hero.js, drawn in its world units
// inside one scaled group, so the line weights match too. Each cell is [u, d, width, depth, floors, wave]:
// u is the screen column and d the depth row of the hero's grid (i = (u + d) / 2, j = (d - u) / 2). Wave 0 is
// the first building to light up, the cell with a seventh entry is the one that flags at the end.
const BLOCK = {
  desk: [
    [-3, -1, 150, 120, 6, 3], [-1, -1, 160, 120, 12, 2, 1], [1, -1, 150, 110, 4, 2], [3, -1, 140, 120, 7, 3],
    [-4, 0, 150, 110, 4, 3], [-2, 0, 150, 130, 7, 2], [0, 0, 170, 130, 5, 1], [2, 0, 160, 120, 6, 1], [4, 0, 140, 120, 3, 3],
    [-3, 1, 160, 120, 3, 3], [-1, 1, 150, 120, 4, 1], [1, 1, 160, 110, 5, 0], [3, 1, 140, 120, 3, 2]
  ],
  phone: [
    [-1, -1, 150, 120, 4, 2], [1, -1, 140, 120, 5, 2],
    [0, 0, 160, 120, 12, 1, 1],
    [-1, 1, 150, 110, 3, 1], [1, 1, 160, 120, 5, 0]
  ]
};
const WAVE = [0.5, 1.7, 2.5, 3.3]; // seconds, see the timeline in src/css/home.css

function stage(t, layout) {
  const T = t.home.portfolio;
  const phone = layout === "phone";
  const S = 250, FH = 32, VBW = phone ? 400 : 1120, PAD = phone ? 14 : 24;
  const P = proj(0, 0);
  const r = Math.round;
  const q = (x, y, z) => { const p = P(x, y, z); return `${r(p[0])} ${r(p[1])}`; };
  const line = (...pts) => `M${pts.map((p) => q(...p)).join("L")}`;
  const cells = BLOCK[layout].map(([u, d, w, dp, n, wave, flag], idx) => {
    const cx = ((u + d) / 2) * S, cz = ((d - u) / 2) * S;
    const nr = w >= 160 ? 3 : 2;
    return { idx, wave, flag, n, h: n * FH, x0: cx - w / 2, x1: cx + w / 2, z0: cz - dp / 2, z1: cz + dp / 2, cx, cz,
      risers: Array.from({ length: nr }, (_, i) => cx - w / 2 + (w * (i + 1)) / (nr + 1)) };
  });
  // fit: the block fills the width, the height follows (plus a strip for the card on phones)
  const ext = cells.map((c) => [P(c.x0, 0, c.z1)[0], P(c.x1, 0, c.z0)[0], P(c.x0, c.h, c.z0)[1], P(c.x1, 0, c.z1)[1]]);
  const X0 = Math.min(...ext.map((e) => e[0])), X1 = Math.max(...ext.map((e) => e[1]));
  const Y0 = Math.min(...ext.map((e) => e[2])), Y1 = Math.max(...ext.map((e) => e[3]));
  const k = r(((VBW - 2 * PAD) / (X1 - X0)) * 1000) / 1000;
  const fs = phone ? 17 : 15;
  const cw = r(Math.max(T.building.length, T.detail.length) * fs * 0.54 + 58), ch = phone ? 78 : 70;
  const top = phone ? PAD + ch + 14 : PAD;
  const tx = r(PAD - X0 * k), ty = r(top - Y0 * k), VBH = r(top + (Y1 - Y0) * k + PAD);
  const scr = (x, y, z) => { const p = P(x, y, z); return [tx + p[0] * k, ty + p[1] * k]; };

  // streets: the grid lines between the cells, running out of the frame
  let streets = "";
  const far = 5 * S;
  for (let c = -4.5; c <= 4.5; c++) streets += line([c * S, 0, -far], [c * S, 0, far]) + line([-far, 0, c * S], [far, 0, c * S]);
  let w = `<path class="hx-street" d="${streets}"/>`;

  let alertAt = null;
  cells.forEach((c) => {
    const { x0, x1, z0, z1, h } = c;
    const face = (pts) => line(...pts) + "Z";
    // dim shell: the hero's neighbour box
    w += `<path class="hx-nb-l" d="${face([[x0, 0, z1], [x1, 0, z1], [x1, h, z1], [x0, h, z1]])}"/>` +
      `<path class="hx-nb-r" d="${face([[x1, 0, z0], [x1, 0, z1], [x1, h, z1], [x1, h, z0]])}"/>` +
      `<path class="hx-nb-roof" d="${face([[x0, h, z0], [x1, h, z0], [x1, h, z1], [x0, h, z1]])}"/>`;
    let fl = "", back = line([x0, 0, z0], [x0, h, z0]);
    for (let f = 1; f < c.n; f++) { fl += line([x0, f * FH, z1], [x1, f * FH, z1], [x1, f * FH, z0]); back += line([x0, f * FH, z1], [x0, f * FH, z0], [x1, f * FH, z0]); }
    w += `<path class="hx-nb-floor" d="${fl}"/>`;
    // watched: glass tint and bright edges, the far slab edges, the risers on their main, the sensors (the riser
    // path again, dashed into dots in home.css, which knows the floor height), the roof node
    const risers = c.risers.map((x) => line([x, 0, c.cz], [x, h, c.cz])).join("");
    const main = line([x0, 0, c.cz], [c.risers[c.risers.length - 1], 0, c.cz]);
    const node = P(c.cx, h, c.cz), el = (cls, rad) => `<ellipse class="${cls}" cx="${r(node[0])}" cy="${r(node[1])}" rx="${n1(ER * rad)}" ry="${n1(EB * rad)}"/>`;
    w += `<g class="pfc-on" style="--d:${n2(WAVE[c.wave] + (c.idx % 4) * 0.11)}s">` +
      `<path class="pfc-glass" d="${face([[x0, h, z0], [x1, h, z0], [x1, 0, z0], [x1, 0, z1], [x0, 0, z1], [x0, h, z1]])}${line([x1, h, z1], [x0, h, z1])}${line([x1, h, z1], [x1, h, z0])}${line([x1, h, z1], [x1, 0, z1])}"/>` +
      `<path class="pfc-in" d="${back}"/><path class="pfc-riser" d="${main}${risers}"/><path class="pfc-sens" d="${risers}"/>` +
      el("hx-node-ring", 12) + el("hx-node", 8) + `</g>`;
    if (c.flag) {
      // the alert: riser B between its sensors at floors 8 and 11, floors 9 to 11 marked, the roof node red
      const x = c.risers[1], ya = 7.5 * FH, yb = 10.5 * FH, y0 = 8 * FH, y1 = 11 * FH;
      const seg = line([x, ya, c.cz], [x, yb, c.cz]), lo = P(x, ya, c.cz), hi = P(x, yb, c.cz);
      const dot = (cls, at, rad) => `<circle class="${cls}" cx="${r(at[0])}" cy="${r(at[1])}" r="${rad}"/>`;
      w += `<g class="pfs-alert"><path class="r3-band" d="${face([[x0, y1, z0], [x1, y1, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [x0, y1, z1]])}"/>` +
        `<path class="r3-seg-glow" pathLength="1" d="${seg}"/><path class="r3-seg" pathLength="1" d="${seg}"/>` +
        dot("r3-halo", lo, 15) + dot("r3-halo r3-halo-2", lo, 15) + dot("hx-dot", lo, 7) + dot("hx-dot", hi, 7) + el("hx-dot", 8) + `</g>`;
      alertAt = { mid: scr(x, (ya + yb) / 2, c.cz), right: scr(x1, 0, z0)[0] };
    }
  });
  let s = `<g transform="translate(${tx} ${ty}) scale(${k})">${w}</g>`;

  // alert card: beside the building on wide screens, in its own strip above the block on phones
  const mid = alertAt.mid.map(r);
  let cx, cy, leader;
  if (phone) {
    cx = r((VBW - cw) / 2); cy = PAD;
    leader = `M${mid[0]} ${mid[1]}V${cy + ch}`;
  } else {
    cx = r(alertAt.right + 22); cy = r(mid[1] - ch / 2);
    leader = `M${mid[0]} ${mid[1]}H${cx}`;
  }
  s += `<g class="pfs-card"><path class="pfs-leader" d="${leader}"/><circle class="pfs-leader-dot" cx="${mid[0]}" cy="${mid[1]}" r="3"/>` +
    `<rect class="pfs-card-bg" x="${cx}" y="${cy}" width="${cw}" height="${ch}" rx="12"/>` +
    `<circle class="pfs-card-dot" cx="${cx + 22}" cy="${cy + ch / 2 - 11}" r="5"/><text class="pfs-card-title" x="${cx + 36}" y="${cy + ch / 2 - 5}" style="font-size:${fs + 1}px">${esc(T.building)}</text><text class="pfs-card-text" x="${cx + 36}" y="${cy + ch / 2 + 18}" style="font-size:${fs}px">${esc(T.detail)}</text></g>`;
  return `<svg class="pf-svg pf-${layout}" viewBox="0 0 ${VBW} ${VBH}" role="img" aria-label="${esc(T.alt)}" focusable="false">${s}</svg>`;
}

function portfolioStageSvg(t) {
  return stage(t, "desk") + stage(t, "phone");
}

module.exports = { homeClampSvg, homeLearnSvg, homeLocateSvg, portfolioStageSvg };
