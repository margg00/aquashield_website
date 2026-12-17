/*
  Product page drawings.

    twinModelSvg(t)  section "The digital twin, in 3D": the team's glass tower (src/model3d.js, Rithvik's
                     model and camera, as in the Product hero and the home Locate step), drawn large. Every floor,
                     the three pipes of each riser, the floor branches and the clamp-on sensors are separate
                     enough to read. Riser e is flagged between its sensors at levels 8 and 11: that segment and
                     its two sensors are red, the floors in between carry the red band, every other sensor is blue.

  The reveal plays once when .twin-model-figure gets is-playing (script.js) and holds: floors stack up, the
  pipes fill from the plant room upward and the branches follow, the sensors clamp on, then the alert shows.
  Timing lives here as --d (delay) and --t (duration) on each part, the keyframes are in src/css/product.css.
  Without JavaScript and under reduced motion the finished drawing shows.
*/

const { n1, n2, GF, FH, baseY, RITHVIK, camera, scene3, tower, draw3d, alertMarks } = require("../model3d.js");

const esc = (v) => String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const sec = (v) => `${n2(v)}s`;

function twinModelSvg(t) {
  const VW = 440, VH = 600, sc = 2.2;
  const N = RITHVIK.floors, H = baseY(N);
  const S = scene3(camera([29, 26, 61], [-0.4, H / 2, 0.5], 45));
  // Tag every part with the level it sits on, so floors, branches and sensors can be drawn level by level.
  const level = (y) => (y < GF - 0.01 ? 0 : 1 + Math.floor((y - GF) / FH + 0.01));
  ["add", "box", "dot"].forEach((fn) => {
    const f = S[fn];
    S[fn] = (m, a, b) => { S.tag = level(fn === "add" ? Math.min(...a.map((p) => p[1])) : a[1]); f(m, a, b); };
  });
  const m = tower(S, RITHVIK, [0, 0], sc);
  const D = draw3d(S, [20, 26, VW - 40, VH - 62]);
  const k = D.ppu;
  const w = { line: 0.8, top: 1.3, col: 0.15 * k, cold: 0.2 * k, hot: 0.16 * k, ret: 0.13 * k, branch: 0.1 * k, collar: 0.9, edge: 0.6 };
  const at = (d, dur) => ` style="--d:${sec(d)}${dur ? `;--t:${sec(dur)}` : ""}"`;
  const g = (cls, d, body, dur) => `<g class="${cls}"${at(d, dur)}>${body}</g>`;
  // A merged path whose subpaths all draw at the same speed: pathLength makes the longest one just under 1.
  const drawn = (mat, cls, width, d, dur, tag) => {
    const lens = S.prims.filter((p) => p.m === mat && (tag == null || p.tag === tag)).map((p) => {
      const q = p.q.map(D.T);
      return q.slice(1).reduce((s, b, i) => s + Math.hypot(b[0] - q[i][0], b[1] - q[i][1]), 0);
    });
    const pl = lens.reduce((s, v) => s + v, 0) / (Math.max(...lens) * 1.02);
    return `<path class="${cls} tw-d" pathLength="${n2(pl)}"${D.sw(width)}${at(d, dur)} d="${D.d(mat, tag)}"/>`;
  };

  // timeline, in seconds
  const T = { floors: 0.1, floorStep: 0.09, roof: 1.75, pipes: 2.2, pipeDur: 2.5, sensors: 5, sensorStep: 0.16, hot: 6.5, seg: 6.8, band: 7.6 };
  const pipeTop = T.pipes + T.pipeDur;

  // ground: a faint survey grid on a disc under the tower, then the footprint
  let grid = "";
  const R = 27, step = 4.5, cx = -0.5, cz = 0.7;
  for (let i = -5; i <= 5; i++) {
    const o = i * step, h = Math.sqrt(R * R - o * o);
    const a = D.pt([cx + o, 0, cz - h]), b = D.pt([cx + o, 0, cz + h]), c = D.pt([cx - h, 0, cz + o]), e = D.pt([cx + h, 0, cz + o]);
    grid += `M${n1(a[0])} ${n1(a[1])}L${n1(b[0])} ${n1(b[1])}M${n1(c[0])} ${n1(c[1])}L${n1(e[0])} ${n1(e[1])}`;
  }
  let s = `<path class="tw-grid tw-f" d="${grid}"/>`;
  s += g("tw-f", 0, D.path("ground", "r3-roof") + D.path("gline", "r3-sline", D.sw(w.line)));
  s += g("tw-f", T.roof - 0.4, D.path("facade", "r3-facade") + D.path("core", "r3-core"), 1);

  // above the roof (seen from below, so behind the roof slab): pipe tops, return loop, plant room
  s += g("tw-f", pipeTop - 0.15, D.path("retUp", "r3-ret", D.sw(w.ret)) + D.path("hotUp", "r3-hot", D.sw(w.hot)) + D.path("coldUp", "r3-cold", D.sw(w.cold)));
  s += g("tw-fl", T.roof, D.path("plantUp", "r3-plant") + D.path("capUp", "r3-cap") + D.path("roof", "r3-roof") + D.path("rline", "r3-rline", D.sw(w.top)));

  // floors, bottom to top
  let floors = "";
  for (let l = 1; l < N; l++) floors += g("tw-fl", T.floors + (l - 1) * T.floorStep, D.path("slab", "r3-slab", "", l) + D.path("sline", "r3-sline", "", l));
  s += `<g${D.sw(w.line)}>${floors}</g>`;
  // columns from the ground grow with the floors, the ones that start at the setback wait for their level
  [...new Set(S.prims.filter((p) => p.m === "col").map((p) => p.tag))].forEach((tg) => {
    s += drawn("col", "r3-col", w.col, T.floors + Math.max(0, tg - 1) * T.floorStep, (N - tg) * T.floorStep + 0.1, tg);
  });

  // pipes: return, hot and cold fill from the header upward, each level's branches follow the front
  const brAt = (l) => T.pipes + (T.pipeDur * (baseY(l) + 0.3)) / H;
  const branches = (mat, cls) => {
    let out = "";
    for (let l = 1; l < N; l++) out += D.path(mat, `${cls} tw-f`, at(brAt(l)), l);
    return `<g${D.sw(w.branch)}>${out}</g>`;
  };
  const retTurns = [...new Set(S.prims.filter((p) => p.m === "ret" && p.tag > 0).map((p) => p.tag))].map((tg) => D.d("ret", tg)).join("");
  s += drawn("ret", "r3-ret", w.ret, T.pipes, T.pipeDur, 0);
  if (retTurns) s += `<path class="r3-ret tw-f"${D.sw(w.ret)}${at(pipeTop - 0.4)} d="${retTurns}"/>`;
  s += drawn("hot", "r3-hot", w.hot, T.pipes, T.pipeDur, 0) + branches("hotB", "r3-hot");
  s += drawn("cold", "r3-cold", w.cold, T.pipes, T.pipeDur, 0) + branches("coldB", "r3-cold");

  // sensors, level by level. The two collars of each sensor are drawn as ellipses (lighter than the sampled rings).
  const collars = (l) => S.prims.filter((p) => p.m === "collar" && p.tag === l).sort((a, b) => b.z - a.z).map((p) => {
    const q = p.q.map(D.T), xs = q.map((v) => v[0]), ys = q.map((v) => v[1]);
    const rx = (Math.max(...xs) - Math.min(...xs)) / 2, ry = (Math.max(...ys) - Math.min(...ys)) / 2;
    return `M${n1(Math.min(...xs))} ${n1((Math.max(...ys) + Math.min(...ys)) / 2)}a${n1(rx)} ${n1(ry)} 0 1 0 ${n1(2 * rx)} 0a${n1(rx)} ${n1(ry)} 0 1 0 ${n1(-2 * rx)} 0`;
  }).join("");
  const sensorLevels = [...new Set(m.sensors.map((q) => q.l))].sort((a, b) => a - b);
  sensorLevels.forEach((l, i) => {
    s += g("tw-f", T.sensors + i * T.sensorStep,
      `<path class="r3-collar"${D.sw(w.collar)} d="${collars(l)}"/>` + D.path("sbody", "r3-sbody", D.sw(w.edge), l) + `<path class="r3-led" d="${D.d("led", l, 1.5)}"/>`);
  });

  // alert on riser e: the floors between the two sensors, the segment drawn upward, the two red sensors
  const A = alertMarks(D, m, "e", 8, 11, [8, 11], w.cold);
  const hr = 0.3 * sc * k;
  const halo = (cls) => `<circle class="r3-halo${cls}" cx="${n1(A.lo[0])}" cy="${n1(A.lo[1])}" r="${n1(hr)}"/>`;
  s += g("tw-f", T.band, A.band);
  s += g("tw-seg", T.seg, A.seg);
  s += g("tw-f tw-hot", T.hot, halo("") + halo(" r3-halo-2") + A.sensors);

  return `<svg class="vis tw-svg r3" viewBox="0 0 ${VW} ${VH}" role="img" aria-label="${esc(t.product.twinModel.alt)}" focusable="false">${s}</svg>`;
}

module.exports = { twinModelSvg };
