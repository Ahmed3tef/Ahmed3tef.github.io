// Projection, orbit state and hit testing.
import { CAM, NARROW, SIZE } from "./config.js";
import { NODES } from "./graph.js";
import { RH, YM } from "./layout.js";

export function createCamera({ state: S, viewport }) {
  let cam = { cy: 1, sy: 0, cp: 1, sp: 0, D: 18, f: 800 };
  const proj = {};
  const P3 = (q) => {
    const { W, H } = viewport();
    const x0 = q[0] - S.fx,
      y0 = q[1] - S.fy,
      z0 = q[2] - S.fz;
    const x1 = x0 * cam.cy + z0 * cam.sy,
      z1 = -x0 * cam.sy + z0 * cam.cy;
    const y2 = y0 * cam.cp - z1 * cam.sp,
      z2 = y0 * cam.sp + z1 * cam.cp;
    const k = cam.f / Math.max(2, cam.D - z2);
    return {
      x: W / 2 + x1 * k,
      y: H / 2 - y2 * k,
      s: (k / CAM.scaleDivisor) * (NARROW ? CAM.narrowScale : 1),
      a:
        CAM.alphaBaseP3 +
        CAM.alphaSpanP3 * Math.min(1, Math.max(0, (z2 - CAM.depthNear) / CAM.depthSpan)),
      z: z2,
    };
  };
  const project = () => {
    const { W, H } = viewport();
    const cy = Math.cos(S.yaw + S.mx * CAM.parallaxYaw),
      sy = Math.sin(S.yaw + S.mx * CAM.parallaxYaw);
    const cp = Math.cos(S.pitch + S.my * CAM.parallaxPitch),
      sp = Math.sin(S.pitch + S.my * CAM.parallaxPitch);
    const f = Math.min(W, H * 1.35) * CAM.fitPad,
      D =
        Math.max(
          9,
          f /
            Math.min(
              (W * (NARROW ? CAM.fitNarrow.x : CAM.fitWide.x)) / RH,
              (H * (NARROW ? CAM.fitNarrow.y : CAM.fitWide.y)) / YM,
            ),
        ) * S.zoom;
    cam = { cy, sy, cp, sp, D, f };
    for (const n of NODES) {
      const x0 = n.p[0] - S.fx,
        y0 = n.p[1] - S.fy,
        z0 = n.p[2] - S.fz;
      const x1 = x0 * cy + z0 * sy,
        z1 = -x0 * sy + z0 * cy;
      const y2 = y0 * cp - z1 * sp,
        z2 = y0 * sp + z1 * cp;
      const k = f / Math.max(2, D - z2);
      const depth = Math.min(1, Math.max(0, (z2 - CAM.depthNear) / CAM.depthSpan));
      proj[n.id] = {
        x: W / 2 + x1 * k,
        y: H / 2 - y2 * k,
        s: (k / CAM.scaleDivisor) * (NARROW ? CAM.narrowScale : 1),
        a: CAM.alphaBase + CAM.alphaSpan * depth,
        z: z2,
      };
    }
  };
  const pick = (cx, cy) => {
    let best = null,
      bz = -1e9;
    for (const n of NODES) {
      const p = proj[n.id],
        r = SIZE[n.kind] * p.s * CAM.pickRadiusFactor;
      if (
        Math.hypot(p.x - cx, p.y - cy) < Math.max(r, CAM.pickMinPx) &&
        p.z > bz
      ) {
        bz = p.z;
        best = n.id;
      }
    }
    return best;
  };
  return {
    project,
    P3,
    pick,
    proj,
    get cam() {
      return cam;
    },
  };
}
