/*
  The team's 3D building, drawn as SVG at build time. Shared by src/visuals/home.js (home Locate step and
  portfolio stage) and src/visuals.js (Product hero). Not a template helper: it lives outside src/visuals/.
  Geometry, colours and camera follow Rithvik's React/Three.js demo (src/scene/layout.ts, Building.tsx,
  Plumbing.tsx, Sensor.tsx, Scene.tsx): ghosted glass floor slabs, slim corner columns, a faint service core,
  risers carrying cold, hot and return side by side with short floor branches, and clamp-on sensors on the cold
  risers every third level. tower() turns a plan into world-space parts, camera() is a perspective projection,
  draw3d() fits the result into a box and merges the parts into one path per material, far parts first.
  Colours live in home.css (.r3-*), line widths are set here because they follow the drawing's scale.
*/

const n1 = (v) => String(Math.round(v * 10) / 10);
const n2 = (v) => String(Math.round(v * 100) / 100);
const V = {
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  unit: (a) => { const l = Math.hypot(a[0], a[1], a[2]); return [a[0] / l, a[1] / l, a[2] / l]; }
};
const GF = 4.2, FH = 2;
const baseY = (l) => (l === 0 ? 0 : GF + (l - 1) * FH);
const servY = (l) => baseY(l) + (l === 0 ? 1.45 : 1.05);
const SVC = [
  { k: "cold", xo: -0.24, hy: 1.05, hz: 0.38 },
  { k: "hot", xo: 0, hy: 1.62, hz: -0.18 },
  { k: "ret", xo: 0.24, hy: 0.59, hz: -0.74 }
];

// Rithvik's tower (layout.ts): 18 levels, an L-shaped plan [x, z], the west end steps back for the last three.
const RITHVIK = {
  floors: 18, setback: 15, manifold: 0.25,
  plan: [[-10, -5.8], [9, -5.8], [9, 7.2], [3.2, 7.2], [3.2, 1.8], [-10, 1.8]],
  upper: [[-6.5, -5.8], [9, -5.8], [9, 7.2], [3.2, 7.2], [3.2, 1.8], [-6.5, 1.8]],
  core: [1.9, -0.9, 1.4, 1.8], plant: [7.5, 4.7, 2.4, 3.1, 2.5],
  risers: [
    { id: "a", x: -8.2, z: -3.45, top: 14, dir: -1 },
    { id: "b", x: -4.2, z: -3.45, top: 17, dir: 1 },
    { id: "c", x: 0.25, z: -3.45, top: 17, dir: -1 },
    { id: "d", x: 5.55, z: -3.45, top: 17, dir: -1 },
    { id: "e", x: 5.55, z: 4.8, top: 17, dir: -1, bz: 1.15 }
  ]
};

function camera(pos, target, fov) {
  const f = V.unit(V.sub(target, pos)), r = V.unit(V.cross(f, [0, 1, 0])), u = V.cross(r, f);
  const k = 1 / Math.tan((fov * Math.PI) / 360);
  const P = (p) => { const d = V.sub(p, pos), z = V.dot(d, f); return [(V.dot(d, r) * k) / z, (-V.dot(d, u) * k) / z, z]; };
  P.pos = pos; P.k = k; P.zRef = V.dot(V.sub(target, pos), f);
  return P;
}

// Outline of a set of projected points (monotone chain).
function hull(pts) {
  const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  p.forEach((q) => { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); });
  p.reverse().forEach((q) => { while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); });
  return lo.slice(0, -1).concat(up.slice(0, -1));
}

function scene3(P) {
  const avgZ = (q) => q.reduce((s, p) => s + p[2], 0) / q.length;
  const S = { P, prims: [], tag: 0 };
  S.add = (m, pts, closed) => { const q = pts.map(P); S.prims.push({ m, q, closed, tag: S.tag, z: avgZ(q) }); };
  S.box = (m, a, b) => {
    const c = [];
    [a[0], b[0]].forEach((x) => [a[1], b[1]].forEach((y) => [a[2], b[2]].forEach((z) => c.push(P([x, y, z])))));
    S.prims.push({ m, q: hull(c), closed: true, tag: S.tag, z: avgZ(c) });
  };
  S.dot = (m, p, r) => { const q = P(p); S.prims.push({ m, q: [q], rr: (r * P.k) / q[2], tag: S.tag, z: q[2], dot: true }); };
  return S;
}

// One tower: structure, plumbing and sensors, placed at off = [x, z]. Returns what the alert overlays need.
function tower(S, T, off, sc) {
  const ox = off[0], oz = off[1];
  const W = (x, y, z) => [x + ox, y, z + oz];
  const N = T.floors, H = baseY(N), sb = T.setback || N + 1, cam = S.P.pos;
  const planAt = (l) => (l >= sb ? T.upper : T.plan);
  const ring = (pl, y) => pl.map(([x, z]) => W(x, y, z));
  const sgn = (pl) => Math.sign(pl.reduce((s, a, i) => { const b = pl[(i + 1) % pl.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0));
  S.add("ground", ring(T.plan, 0), true);
  S.add("gline", ring(T.plan, 0), true);
  for (let l = 1; l < N; l++) { S.add("slab", ring(planAt(l), baseY(l)), true); S.add("sline", ring(planAt(l), baseY(l)), true); }
  if (T.setback) S.add("sline", ring(T.plan, baseY(sb)), true);
  S.add("roof", ring(planAt(N), H), true);
  S.add("rline", ring(planAt(N), H), true);
  // ghosted back facades (the faces turned away from the camera) and corner columns
  const facades = (pl, y0, y1) => {
    const g = sgn(pl);
    pl.forEach((a, i) => {
      const b = pl[(i + 1) % pl.length], nx = g * (b[1] - a[1]), nz = -g * (b[0] - a[0]);
      if (nx * (cam[0] - (a[0] + b[0]) / 2 - ox) + nz * (cam[2] - (a[1] + b[1]) / 2 - oz) < 0) S.add("facade", [W(a[0], y0, a[1]), W(b[0], y0, b[1]), W(b[0], y1, b[1]), W(a[0], y1, a[1])], true);
    });
  };
  const columns = (pl, y0, y1At) => {
    const g = sgn(pl);
    pl.forEach((a, i) => {
      const p0 = pl[(i + pl.length - 1) % pl.length], p1 = pl[(i + 1) % pl.length];
      if (g * ((a[0] - p0[0]) * (p1[1] - a[1]) - (a[1] - p0[1]) * (p1[0] - a[0])) <= 0) return;
      const y1 = y1At(a);
      if (y1 > y0) S.add("col", [W(a[0], y0, a[1]), W(a[0], y1, a[1])]);
    });
  };
  const has = (pl, a) => pl.some((b) => b[0] === a[0] && b[1] === a[1]);
  if (T.setback) {
    facades(T.plan, 0, baseY(sb)); facades(T.upper, baseY(sb), H);
    columns(T.plan, 0, (a) => (has(T.upper, a) ? H : baseY(sb)));
    columns(T.upper, baseY(sb), (a) => (has(T.plan, a) ? 0 : H));
  } else { facades(T.plan, 0, H); columns(T.plan, 0, () => H); }
  if (T.core) { const [cx, cz, w, d] = T.core; S.box("core", W(cx - w / 2, 0, cz - d / 2), W(cx + w / 2, H, cz + d / 2)); }
  if (T.plant) {
    const [cx, cz, w, d, h] = T.plant;
    S.box("plantUp", W(cx - w / 2, H, cz - d / 2), W(cx + w / 2, H + h, cz + d / 2));
    S.box("capUp", W(cx - w / 2 - 0.12, H + h, cz - d / 2 - 0.12), W(cx + w / 2 + 0.12, H + h + 0.12, cz + d / 2 + 0.12));
  }

  // plumbing: parts above the roof go to their own layer, hidden or shown depending on the camera height
  const pipe = (m, pts) => {
    if (pts.every((p) => p[1] <= H + 0.01)) return S.add(m, pts);
    if (pts.every((p) => p[1] >= H - 0.01)) return S.add(m + "Up", pts);
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      if ((a[1] - H) * (b[1] - H) < 0) { const c = [a[0], H, a[2]]; pipe(m, [a, c]); pipe(m, [c, b]); } else pipe(m, [a, b]);
    }
  };
  const topY = (r) => (r.top === N - 1 ? H + 0.42 : baseY(r.top) + FH - 0.48);
  const hz0 = T.hdrZ || 0, xs = T.risers.map((r) => r.x);
  SVC.forEach((s) => pipe(s.k, [W(Math.min(...xs) + s.xo, s.hy, s.hz + hz0), W(Math.max(...xs) + s.xo, s.hy, s.hz + hz0)]));
  const out = { sensors: [], cold: {}, H, planAt, ring, W };
  T.risers.forEach((r) => {
    const top = topY(r);
    SVC.forEach((s) => {
      const x = r.x + s.xo;
      pipe(s.k, [W(x, s.hy, s.hz + hz0), W(x, s.hy, r.z)]);
      pipe(s.k, [W(x, s.hy, r.z), W(x, top, r.z)]);
    });
    out.cold[r.id] = [W(r.x + SVC[0].xo, SVC[0].hy, r.z), W(r.x + SVC[0].xo, top, r.z)];
    for (let l = 1; l <= r.top; l++) {
      [SVC[0], SVC[1]].forEach((s) => {
        const x = r.x + s.xo, y = servY(l) + (s.k === "hot" ? 0.26 : 0), bx = x + r.dir * 1.2;
        pipe(s.k + "B", [W(x, y, r.z), W(bx, y, r.z), W(bx, y, r.z + (r.bz != null ? r.bz : 1.45))]);
      });
    }
    // the hot riser turns into the return at its top
    const turn = r.top === N - 1 ? H + 1.2 : top + 0.3;
    pipe("ret", [W(r.x, top, r.z), W(r.x, turn, r.z), W(r.x + 0.24, turn, r.z), W(r.x + 0.24, top, r.z)]);
    if (T.manifold != null && r.top === N - 1) pipe("ret", [W(r.x + 0.24, H + 1.2, r.z), W(r.x + 0.24, H + 1.2, T.manifold)]);
    // clamp-on sensors on the cold riser, every third level (Sensor.tsx, enlarged sc times to read at card size)
    for (let l = 2; l <= r.top; l += 3) {
      const x = r.x + SVC[0].xo, y = servY(l), z = r.z, so = 0.115 + 0.09 * sc + 0.03;
      S.box("sbody", W(x - 0.13 * sc, y - 0.17 * sc, z + so - 0.09 * sc), W(x + 0.13 * sc, y + 0.17 * sc, z + so + 0.09 * sc));
      [-0.12, 0.12].forEach((dy) => {
        const pts = [];
        for (let i = 0; i <= 12; i++) { const a = (i / 12) * Math.PI * 2; pts.push(W(x + Math.cos(a) * 0.12 * sc, y + dy * sc * 1.25, z + Math.sin(a) * 0.12 * sc)); }
        S.add("collar", pts);
      });
      const led = W(x, y + 0.1 * sc, z + so + 0.1 * sc);
      S.dot("led", led, 0.06 * sc);
      out.sensors.push({ r: r.id, l, axis: W(x, y, z), body: [W(x - 0.13 * sc, y - 0.17 * sc, z + so - 0.09 * sc), W(x + 0.13 * sc, y + 0.17 * sc, z + so + 0.09 * sc)], led, c: W(x, y, z + so) });
    }
  });
  if (T.manifold != null) {
    const full = T.risers.filter((r) => r.top === N - 1).map((r) => r.x + 0.24);
    pipe("ret", [W(Math.min(...full), H + 1.2, T.manifold), W(Math.max(...full), H + 1.2, T.manifold)]);
  }
  return out;
}

// Fit the projected scene into box [x, y, w, h] (align ax, ay) and merge parts per material.
function draw3d(S, box, opt = {}) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  S.prims.forEach((p) => { if (opt.skip && opt.skip.includes(p.m)) return; p.q.forEach((q) => { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }); });
  const s = Math.min(box[2] / (x1 - x0), box[3] / (y1 - y0));
  const tx = box[0] + (box[2] - (x1 - x0) * s) * (opt.ax == null ? 0.5 : opt.ax) - x0 * s;
  const ty = box[1] + (box[3] - (y1 - y0) * s) * (opt.ay == null ? 0.5 : opt.ay) - y0 * s;
  const T = (q) => [tx + q[0] * s, ty + q[1] * s];
  const ppu = (s * S.P.k) / S.P.zRef; // screen units per world unit at the target
  const d = (m, tag, minR) => S.prims.filter((p) => p.m === m && (tag == null || p.tag === tag)).sort((a, b) => b.z - a.z).map((p) => {
    if (p.dot) { const c = T(p.q[0]), r = Math.max(minR || 1, p.rr * s); return `M${n1(c[0] - r)} ${n1(c[1])}a${n1(r)} ${n1(r)} 0 1 0 ${n1(2 * r)} 0a${n1(r)} ${n1(r)} 0 1 0 ${n1(-2 * r)} 0`; }
    const pts = p.q.map(T);
    return `M${pts.map((q) => `${n1(q[0])} ${n1(q[1])}`).join("L")}${p.closed ? "Z" : ""}`;
  }).join("");
  const path = (m, cls, attrs = "", tag) => { const v = d(m, tag); return v ? `<path class="${cls}" d="${v}"${attrs}/>` : ""; };
  const sw = (w) => ` stroke-width="${n2(w)}"`;
  return { T, s, ppu, d, path, sw, pt: (p) => T(S.P(p)) };
}

// The layers of the model, back to front. Below the roof (Rithvik's own camera) the parts above it sit behind
// the roof slab, seen from above (portfolio) they sit on top of it.
function modelLayers(D, w, below, tag) {
  const L = (m, cls, a) => D.path(m, cls, a || "", tag);
  const up = L("retUp", "r3-ret", D.sw(w.ret)) + L("hotUp", "r3-hot", D.sw(w.hot)) + L("coldUp", "r3-cold", D.sw(w.cold)) + L("plantUp", "r3-plant") + L("capUp", "r3-cap");
  const roof = L("roof", "r3-roof") + L("rline", "r3-rline", D.sw(w.top));
  const body = L("slab", "r3-slab") + L("sline", "r3-sline", D.sw(w.line)) + L("col", "r3-col", D.sw(w.col)) +
    L("ret", "r3-ret", D.sw(w.ret)) + L("hot", "r3-hot", D.sw(w.hot)) + L("hotB", "r3-hot", D.sw(w.branch)) +
    L("cold", "r3-cold", D.sw(w.cold)) + L("coldB", "r3-cold", D.sw(w.branch)) +
    L("collar", "r3-collar", D.sw(w.collar)) + L("sbody", "r3-sbody", D.sw(w.edge));
  const base = L("ground", "r3-roof") + L("gline", "r3-sline", D.sw(w.line)) + L("facade", "r3-facade") + L("core", "r3-core");
  return { base, back: below ? up + roof : "", body, front: below ? "" : roof + up };
}

const pinPath = (c, h) => {
  const r = h * 0.36, cy = c[1] - h + r;
  return `M${n1(c[0])} ${n1(c[1])}C${n1(c[0] - r * 0.25)} ${n1(c[1] - h * 0.3)} ${n1(c[0] - r)} ${n1(cy + r * 0.55)} ${n1(c[0] - r)} ${n1(cy)}A${n1(r)} ${n1(r)} 0 1 1 ${n1(c[0] + r)} ${n1(cy)}C${n1(c[0] + r)} ${n1(cy + r * 0.55)} ${n1(c[0] + r * 0.25)} ${n1(c[1] - h * 0.3)} ${n1(c[0])} ${n1(c[1])}Z`;
};


// Red marks for an alert on riser rid between its sensors at levels l0 and l1: the floors in between, the riser
// segment (drawn upward) and a red dot at the sensors of the given levels. Returns markup pieces and screen points.
function alertMarks(D, m, rid, l0, l1, redLevels, w) {
  const ss = m.sensors.filter((q) => q.r === rid);
  const lo = ss.find((q) => q.l === l0), hi = ss.find((q) => q.l === l1);
  const pts = (arr) => arr.map((q) => `${n1(q[0])} ${n1(q[1])}`).join("L");
  let band = "";
  for (let l = l0 + 1; l <= l1; l++) band += `M${pts(m.ring(m.planAt(l), baseY(l)).map(D.pt))}Z`;
  const a = D.pt(lo.axis), b = D.pt(hi.axis);
  const segD = `M${n1(a[0])} ${n1(a[1])}L${n1(b[0])} ${n1(b[1])}`;
  // red sensors: a round dot on the riser axis at each end of the segment, with a light core
  // (a filled sensor housing reads as a stray square at this size)
  let bodies = "", leds = "";
  const dot = (p, r) => `M${n1(p[0] - r)} ${n1(p[1])}a${n1(r)} ${n1(r)} 0 1 0 ${n1(2 * r)} 0a${n1(r)} ${n1(r)} 0 1 0 ${n1(-2 * r)} 0`;
  const rr = Math.max(2.4, w * 1.7);
  ss.filter((q) => redLevels.includes(q.l)).forEach((q) => {
    const e = D.pt(q.axis);
    bodies += dot(e, rr);
    leds += dot(e, rr * 0.38);
  });
  return {
    band: `<path class="r3-band" d="${band}"/>`,
    seg: `<path class="r3-seg-glow" pathLength="1" stroke-width="${n2(w * 3.4)}" d="${segD}"/><path class="r3-seg" pathLength="1" stroke-width="${n2(w * 1.5)}" d="${segD}"/>`,
    sensors: `<path class="r3-hot-body" d="${bodies}"/><path class="r3-hot-led" d="${leds}"/>`,
    lo: D.pt(lo.axis), mid: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], top: b
  };
}

module.exports = { n1, n2, V, GF, FH, baseY, servY, SVC, RITHVIK, camera, hull, scene3, tower, draw3d, modelLayers, pinPath, alertMarks };
