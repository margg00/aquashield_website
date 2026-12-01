/*
  Home page drawings, in the same isometric projection and line weight as the
  hero (src/hero.js). Styles and motion in src/css/home.css.

    homeClampSvg(t)      a sensor snaps onto a pipe and sends waves along it
    homeLearnSvg(t)      the building's normal rhythm: a calm waveform in a soft band
    homeLocateSvg(t)     a building outline, one riser segment lights up, a pin drops
    portfolioStageSvg(t) a block of monitored buildings, one flags, an alert card,
                         then a check mark (wide composition plus a phone one)

  Each plays once when its frame gets is-playing (script.js), then idles.
  Under reduced motion the finished state shows.
*/

const { n1, V, baseY, RITHVIK, camera, hull, scene3, tower, draw3d, modelLayers, pinPath } = require("../model3d.js");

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
  const mid = [a[0] + (b[0] - a[0]) * 0.85, a[1] + (b[1] - a[1]) * 0.85]; // high on the segment, so the pin leaves it in view
  s += `<g class="hm-pin"><path class="hm-pin-body" d="${pinPath(mid, 30)}"/><circle class="hm-pin-hole" cx="${n1(mid[0])}" cy="${n1(mid[1] - 30 + 10.8)}" r="3.8"/></g>`;
  return svgOpen("hm-locate r3", "0 0 400 300", t.home.how.steps[2].alt) + s + `</svg>`;
}

// ---------- 4. Portfolio stage: several towers in the same style, one raises an alert ----------
// Plans are [x, z] in Rithvik's units. Each tower differs in plan, setback and height.
const TOWERS = {
  tee: { floors: 10, hdrZ: -1.5, core: [0, -1.5, 1.4, 1.6],
    plan: [[-11, -4.5], [11, -4.5], [11, 1], [3, 1], [3, 6], [-3, 6], [-3, 1], [-11, 1]],
    risers: [{ id: "a", x: -7, z: -2.6, top: 9, dir: 1 }, { id: "b", x: 7, z: -2.6, top: 9, dir: -1 }, { id: "c", x: 0, z: 3.2, top: 9, dir: 1, bz: 1.2 }] },
  rithvik: RITHVIK,
  slim: { floors: 22, setback: 19, hdrZ: -1, core: [0, 0, 1.4, 1.6],
    plan: [[-5.5, -5.5], [5.5, -5.5], [5.5, 5.5], [-5.5, 5.5]],
    upper: [[-5.5, -5.5], [2.5, -5.5], [2.5, 2.5], [-5.5, 2.5]],
    risers: [{ id: "a", x: -2.6, z: -3.2, top: 21, dir: 1 }, { id: "b", x: 3.2, z: 3, top: 18, dir: -1 }] },
  flag: { floors: 16, setback: 13, hdrZ: -0.5, core: [1.5, -1.2, 1.4, 1.8],
    plan: [[-8, -5.5], [8, -5.5], [8, 1.5], [-2, 1.5], [-2, 6.5], [-8, 6.5]],
    upper: [[-8, -5.5], [4.5, -5.5], [4.5, 1.5], [-2, 1.5], [-2, 6.5], [-8, 6.5]],
    risers: [{ id: "a", x: -5, z: -3.2, top: 15, dir: 1 }, { id: "c", x: 2, z: -3.2, top: 15, dir: -1 }, { id: "d", x: 6.3, z: -3.2, top: 12, dir: -1 }, { id: "b", x: -4.6, z: 4.4, top: 15, dir: 1, bz: 1.1 }] },
  low: { floors: 6, hdrZ: -1, core: [0, -1, 1.4, 1.6],
    plan: [[-9, -4.5], [9, -4.5], [9, 4.5], [-9, 4.5]],
    risers: [{ id: "a", x: -5.5, z: -2.4, top: 6, dir: 1 }, { id: "b", x: 0.5, z: -2.4, top: 6, dir: -1 }, { id: "c", x: 6, z: -2.4, top: 6, dir: -1 }] },
  mid: { floors: 14, setback: 11, hdrZ: 0, core: [0, 0.5, 1.4, 1.6],
    plan: [[-7, -6], [1, -6], [1, -1], [8, -1], [8, 5.5], [-7, 5.5]],
    upper: [[-7, -6], [1, -6], [1, -1], [4, -1], [4, 5.5], [-7, 5.5]],
    risers: [{ id: "a", x: -4.5, z: -3.6, top: 13, dir: 1 }, { id: "b", x: 5.5, z: 1.2, top: 10, dir: -1 }, { id: "c", x: -4.5, z: 3, top: 13, dir: 1, bz: 1.1 }] }
};

function stage(t, layout) {
  const T = t.home.portfolio;
  const phone = layout === "phone";
  const VBW = phone ? 400 : 1120, VBH = phone ? 372 : 440;
  const order = phone ? ["rithvik", "flag", "low"] : ["tee", "rithvik", "slim", "flag", "low", "mid"];
  // one camera for the whole row, Rithvik's direction raised to look a little down on the roofs
  const dir = V.unit([29.4, 21, 60.5]), right = V.unit(V.cross(V.unit([-29.4, 0, -60.5]), [0, 1, 0]));
  const target = [0, 14, 0];
  const P = camera([target[0] + dir[0] * 260, target[1] + dir[1] * 260, target[2] + dir[2] * 260], target, 16);
  const S = scene3(P);
  const sc = phone ? 2.8 : 2.6;
  const towers = order.map((key, i) => {
    const along = (phone ? [0, 25, 52][i] - 26 : [0, 25.5, 51, 76.5, 104, 137][i] - 68.5), jitter = [0, 3, -2, 2, -1.5, 1][i] * (phone ? 0.5 : 1);
    S.tag = i;
    const m = tower(S, TOWERS[key], [right[0] * along + dir[0] * jitter, right[2] * along + dir[2] * jitter], sc);
    return { key, m, i };
  });
  const box = phone ? [14, 14, 372, 236] : [24, 22, 1072, 396];
  const D = draw3d(S, box, { ay: 1 });
  const k = D.ppu;
  const w = { line: phone ? 0.6 : 0.7, top: 1.2, col: Math.max(1, 0.22 * k), cold: Math.max(1.4, 0.23 * k * 1.6), hot: Math.max(1, 0.19 * k * 1.4), ret: Math.max(0.9, 0.15 * k * 1.4), branch: Math.max(0.6, 0.12 * k * 1.2), collar: 0.7, edge: 0.5 };
  const Ls = modelLayers(D, w, false);
  let s = `<defs><linearGradient id="pfs-scan-${layout}" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#3fbded" stop-opacity="0"/><stop offset="0.7" stop-color="#3fbded" stop-opacity="0.16"/><stop offset="0.96" stop-color="#9fe3ff" stop-opacity="0.5"/><stop offset="1" stop-color="#3fbded" stop-opacity="0"/></linearGradient></defs>`;
  s += Ls.base + Ls.body;
  // water flowing up the cold risers: one dashed path over all of them
  let flow = "";
  towers.forEach(({ m }) => Object.values(m.cold).forEach(([p0, p1]) => { const a = D.pt(p0), b = D.pt([p1[0], Math.min(p1[1], m.H), p1[2]]); flow += `M${n1(a[0])} ${n1(a[1])}L${n1(b[0])} ${n1(b[1])}`; }));
  s += `<path class="pfs-flow" stroke-width="${n2(w.cold)}" d="${flow}"/>`;
  // sensor LEDs, one path per tower, lit when the scan passes it
  const scanFrom = -140, scanTo = VBW + 20, scanDelay = 0.3, scanDur = phone ? 1.6 : 2.2;
  towers.forEach(({ i }) => {
    const xs = S.prims.filter((p) => p.tag === i && p.m === "led").map((p) => D.T(p.q[0])[0]);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
    const at = scanDelay + ((cx - scanFrom - 120) / (scanTo - scanFrom)) * scanDur;
    s += `<path class="r3-led pfs-leds" style="--d:${n2(Math.max(0.2, at))}s" d="${D.d("led", i, 1.1)}"/>`;
  });
  s += Ls.front;

  // the alert: Building 14, riser B, the sensor at level 8 and the riser up to level 11, floors 9 to 11
  const fl = towers.find((x) => x.key === "flag").m;
  const lo = fl.sensors.find((q) => q.r === "b" && q.l === 8), hi = fl.sensors.find((q) => q.r === "b" && q.l === 11);
  let band = "";
  for (let l = 9; l <= 11; l++) band += `M${fl.ring(fl.planAt(l), baseY(l)).map((p) => D.pt(p)).map((q) => `${n1(q[0])} ${n1(q[1])}`).join("L")}Z`;
  const a = D.pt(lo.axis), b = D.pt(hi.axis), c = D.pt(lo.c), led = D.pt(lo.led);
  const segD = `M${n1(a[0])} ${n1(a[1])}L${n1(b[0])} ${n1(b[1])}`;
  const corners = [];
  [0, 1].forEach((i) => [0, 1].forEach((j) => [0, 1].forEach((kk) => corners.push(D.pt([lo.body[i][0], lo.body[j][1], lo.body[kk][2]])))));
  const body = hull(corners.map((q) => [q[0], q[1]]));
  s += `<g class="pfs-alert"><path class="r3-band" d="${band}"/>`;
  s += `<path class="r3-seg-glow" pathLength="1" stroke-width="${n2(w.cold * 3.4)}" d="${segD}"/><path class="r3-seg" pathLength="1" stroke-width="${n2(w.cold * 1.5)}" d="${segD}"/>`;
  const hr = Math.max(8, 0.32 * sc * k);
  s += `<circle class="r3-halo" cx="${n1(c[0])}" cy="${n1(c[1])}" r="${n1(hr)}"/><circle class="r3-halo r3-halo-2" cx="${n1(c[0])}" cy="${n1(c[1])}" r="${n1(hr)}"/>`;
  s += `<path class="r3-hot-body" d="M${body.map((q) => `${n1(q[0])} ${n1(q[1])}`).join("L")}Z"/><circle class="r3-hot-led" cx="${n1(led[0])}" cy="${n1(led[1])}" r="1.6"/></g>`;

  // the scan line
  s += `<rect class="pfs-scan" x="${scanFrom}" y="0" width="140" height="${VBH}" fill="url(#pfs-scan-${layout})" style="--scan:${scanDur}s;--dx:${scanTo - scanFrom}px"/>`;

  // alert card, beside the building
  const fs = phone ? 17 : 15;
  const longest = Math.max(T.building.length, T.detail.length);
  const cw = Math.round(longest * fs * 0.54 + 58), ch = phone ? 78 : 70;
  const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  let cx, cy, leader;
  if (phone) {
    cx = Math.round((VBW - cw) / 2); cy = VBH - ch - 16;
    leader = `M${n1(mid[0])} ${n1(mid[1])}V${n1(cy)}`;
  } else {
    const fr = Math.max(...S.prims.filter((p) => p.tag === 3).map((p) => p.q.map((q) => D.T(q)[0])).flat());
    cx = Math.round(fr + 18); cy = Math.round(mid[1] - ch / 2);
    leader = `M${n1(mid[0] + 6)} ${n1(mid[1])}H${cx}`;
  }
  s += `<g class="pfs-card"><path class="pfs-leader" d="${leader}"/><circle class="pfs-leader-dot" cx="${n1(mid[0])}" cy="${n1(mid[1])}" r="3"/>`;
  s += `<rect class="pfs-card-bg" x="${cx}" y="${cy}" width="${cw}" height="${ch}" rx="12"/>`;
  s += `<circle class="pfs-card-dot" cx="${cx + 22}" cy="${cy + ch / 2 - 11}" r="5"/><text class="pfs-card-title" x="${cx + 36}" y="${cy + ch / 2 - 5}" style="font-size:${fs + 1}px">${esc(T.building)}</text><text class="pfs-card-text" x="${cx + 36}" y="${cy + ch / 2 + 18}" style="font-size:${fs}px">${esc(T.detail)}</text></g>`;
  return `<svg class="pf-svg pf-${layout}" viewBox="0 0 ${VBW} ${VBH}" role="img" aria-label="${esc(T.alt)}" focusable="false">${s}</svg>`;
}

function portfolioStageSvg(t) {
  return stage(t, "desk") + stage(t, "phone");
}

module.exports = { homeClampSvg, homeLearnSvg, homeLocateSvg, portfolioStageSvg };
