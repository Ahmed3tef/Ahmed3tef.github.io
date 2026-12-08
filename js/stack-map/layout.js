// Positions are computed once, here, and never change afterwards. Two passes: keep nodes
// apart in 3D, and keep them apart as seen from the opening camera angle. Rotation then
// moves the whole group rigidly.
import { NARROW, YS, SPN } from "./config.js";
import { NODES, EDGES } from "./graph.js";

// Radius and height of the cloud, used to fit the camera.
export const cloudMetrics = () => ({
  RH: Math.max(...NODES.map((n) => Math.hypot(n.p[0], n.p[2]))),
  YM: Math.max(...NODES.map((n) => Math.abs(n.p[1]))),
});

// Positions are computed once, here, and never change afterwards. Two passes: keep nodes apart in 3D,
// and keep them apart as seen from the opening camera angle. Rotation then moves the whole group rigidly.
(function relax() {
  const YAW = -0.2,
    PITCH = 0.16;
  const cy = Math.cos(YAW),
    sy = Math.sin(YAW),
    cp = Math.cos(PITCH),
    sp = Math.sin(PITCH);
  const fixed = (n) => n.kind === "core";
  const rad = (n) =>
    n.kind === "core"
      ? 1.35
      : n.kind === "hub" || n.kind === "shared"
        ? 1.1
        : 0.85;
  const home = new Map(NODES.map((n) => [n.id, [...n.p]]));
  for (let it = 0; it < 800; it++) {
    for (const n of NODES) {
      if (fixed(n) || it > 650) continue;
      const h = home.get(n.id);
      for (let c = 0; c < 3; c++) n.p[c] += (h[c] - n.p[c]) * 0.04;
    }
    for (const A of NODES)
      for (const B of NODES) {
        if (A.id >= B.id) continue;
        const dx = A.p[0] - B.p[0],
          dy = A.p[1] - B.p[1],
          dz = A.p[2] - B.p[2];
        const d = Math.hypot(dx, dy, dz) || 0.01;
        const min = (rad(A) + rad(B)) * 1.5 * (NARROW ? 1.5 : 1);
        if (d < min) {
          const k = ((min - d) / d) * 0.5;
          if (!fixed(A)) {
            A.p[0] += dx * k;
            A.p[1] += dy * k;
            A.p[2] += dz * k;
          }
          if (!fixed(B)) {
            B.p[0] -= dx * k;
            B.p[1] -= dy * k;
            B.p[2] -= dz * k;
          }
        }
      }
    if (it % 2 === 0) continue;
    // opening view: push apart in screen axes. view x = right, view y = up.
    const view = (n) => {
      const x1 = n.p[0] * cy + n.p[2] * sy,
        z1 = -n.p[0] * sy + n.p[2] * cy;
      return [x1, n.p[1] * cp - z1 * sp];
    };
    for (const A of NODES)
      for (const B of NODES) {
        if (A.id >= B.id) continue;
        const [ax, ay] = view(A),
          [bx, by] = view(B);
        const mx = ((rad(A) + rad(B)) * 1.25 + 1.3) * SPN,
          my = ((rad(A) + rad(B)) * 0.9 + 1.7) * SPN;
        const ox = mx - Math.abs(ax - bx),
          oy = my - Math.abs(ay - by);
        if (ox <= 0 || oy <= 0) continue;
        const hor = ox < oy;
        const amt = (hor ? ox : oy) * 0.5;
        const sg = hor ? Math.sign(bx - ax || 1) : Math.sign(by - ay || 1);
        // camera right = (cy, 0, -sy); camera up = (sp*sy, cp, sp*cy)
        const dir = hor ? [cy, 0, -sy] : [sp * sy, cp, sp * cy];
        const wa = fixed(A) ? 0 : 1,
          wb = fixed(B) ? 0 : 1;
        if (wa + wb === 0) continue;
        for (let c = 0; c < 3; c++) {
          A.p[c] -= sg * amt * dir[c] * ((2 * wa) / (wa + wb)) * 0.5;
          B.p[c] += sg * amt * dir[c] * ((2 * wb) / (wa + wb)) * 0.5;
        }
      }
  }
})();

const { RH: RH0, YM: YM0 } = cloudMetrics();
// Narrow screens are tall and thin: stretch the finished cloud vertically (positions still fixed once, here).
if (NARROW) {
  const A = Math.min(YS, Math.max(1, (2.15 * RH0) / YM0));
  NODES.forEach((n) => {
    n.p[1] *= A;
  });
}
const { RH, YM } = cloudMetrics();

export { RH, YM };

export const BY = {};
NODES.forEach((n) => {
  BY[n.id] = n;
});
export const CURVES = [];
(function wire() {
  let seed = 11;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const mk = (a, b, main) => {
    const A = BY[a].p,
      B = BY[b].p;
    const m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2];
    const d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]];
    const L = Math.hypot(d[0], d[1], d[2]) || 1;
    let v = [rnd() - 0.5, rnd() - 0.5, rnd() - 0.5];
    const dn = d.map((x) => x / L);
    const dot = v[0] * dn[0] + v[1] * dn[1] + v[2] * dn[2];
    v = v.map((x, i) => x - dot * dn[i]);
    const vl = Math.hypot(v[0], v[1], v[2]) || 1;
    const amt = L * (main ? 0.16 + rnd() * 0.16 : 0.2 + rnd() * 0.25);
    const c = [
      m[0] + (v[0] / vl) * amt,
      m[1] + (v[1] / vl) * amt,
      m[2] + (v[2] / vl) * amt,
    ];
    const br = [];
    const nb = main ? 2 : 1;
    for (let i = 0; i < nb; i++) {
      const t = 0.25 + rnd() * 0.5;
      const q = [0, 1, 2].map(
        (k) => (1 - t) * (1 - t) * A[k] + 2 * (1 - t) * t * c[k] + t * t * B[k],
      );
      const w = [rnd() - 0.5, rnd() - 0.5, rnd() - 0.5];
      const wl = Math.hypot(w[0], w[1], w[2]) || 1;
      const len = 0.7 + rnd() * 0.9;
      const tip = [
        q[0] + (w[0] / wl) * len,
        q[1] + (w[1] / wl) * len,
        q[2] + (w[2] / wl) * len,
      ];
      br.push({
        t,
        tip,
        c: [
          (q[0] + tip[0]) / 2 + (rnd() - 0.5) * 0.3,
          (q[1] + tip[1]) / 2 + (rnd() - 0.5) * 0.3,
          (q[2] + tip[2]) / 2 + (rnd() - 0.5) * 0.3,
        ],
      });
    }
    CURVES.push({
      a,
      b,
      c,
      main,
      br,
      np: main ? 2 : rnd() < 0.5 ? 1 : 0,
      ph: rnd(),
      sp: 0.06 + rnd() * 0.07,
    });
  };
  EDGES.forEach(([a, b]) => mk(a, b, true));
})();
NODES.forEach((n) => {
  BY[n.id] = n;
});
