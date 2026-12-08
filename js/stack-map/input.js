// Pointer, wheel and pinch input. Owns the pointer table so the render loop can tell
// whether a gesture is in flight.
import { TUNE } from "./config.js";

export function attachInput({ canvas, state: S, camera, choose }) {
  const { pick } = camera;
  const ptrs = new Map();
  let pinch0 = null;
  let pinchedAt = 0;
  let engaged = false;
  const pd = () => {
    const v = [...ptrs.values()];
    return Math.hypot(v[0][0] - v[1][0], v[0][1] - v[1][1]);
  };
  const rel = (e) => {
    const r = canvas.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  const down = (e) => {
    engaged = true;
    canvas.setPointerCapture(e.pointerId);
    const [x, y] = rel(e);
    ptrs.set(e.pointerId, [x, y]);
    if (ptrs.size === 2) {
      pinch0 = { d: pd(), z: S.tz };
      S.drag = false;
    } else {
      S.drag = true;
      S.px = x;
      S.py = y;
      S.dx = x;
      S.dy = y;
    }
    S.idle = performance.now();
  };
  const move = (e) => {
    const [x, y] = rel(e);
    S.idle = performance.now();
    if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, [x, y]);
    if (ptrs.size >= 2 && pinch0) {
      const d = pd();
      if (d > 4) {
        S.tz = Math.max(
          TUNE.zoomMin,
          Math.min(TUNE.zoomMax, (pinch0.z * pinch0.d) / d),
        );
        pinchedAt = performance.now();
      }
      return;
    }
    if (S.drag) {
      S.yaw += (x - S.px) * TUNE.orbitYawPerPx;
      S.pitch = Math.max(
        -TUNE.pitchLimit,
        Math.min(TUNE.pitchLimit, S.pitch + (y - S.py) * TUNE.orbitPitchPerPx),
      );
      S.vy = (x - S.px) * TUNE.flingPerPx;
      S.px = x;
      S.py = y;
    } else {
      const id = pick(x, y);
      if (id !== S.hover) S.hover = id;
      canvas.style.cursor = id ? "pointer" : "grab";
    }
  };
  const up = (e) => {
    const [x, y] = rel(e);
    ptrs.delete(e.pointerId);
    if (ptrs.size < 2) pinch0 = null;
    if (!S.drag) return;
    S.drag = false;
    if (
      performance.now() - pinchedAt > TUNE.pinchSettleMs &&
      Math.hypot(x - S.dx, y - S.dy) < TUNE.tapSlopPx
    )
      choose(pick(x, y));
  };
  const wheel = (e) => {
    if (!(e.ctrlKey || e.metaKey || engaged)) return;
    e.preventDefault();
    S.tz = Math.max(
      TUNE.zoomMin,
      Math.min(TUNE.zoomMax, S.tz + e.deltaY * TUNE.zoomPerWheelPx),
    );
  };
  const leave = () => {
    engaged = false;
    S.hover = null;
    S.inside = false;
    S.idle = performance.now();
  };
  const enter = () => {
    S.inside = true;
    S.idle = performance.now();
  };
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", up);
  canvas.addEventListener("wheel", wheel, { passive: false });
  canvas.addEventListener("pointerleave", leave);
  canvas.addEventListener("pointerenter", enter);
  return {
    ptrs,
    destroy() {
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
      canvas.removeEventListener("wheel", wheel);
      canvas.removeEventListener("pointerleave", leave);
      canvas.removeEventListener("pointerenter", enter);
    },
  };
}
