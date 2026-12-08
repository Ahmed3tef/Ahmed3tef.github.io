// Stack map entry: builds the stage, wires camera/input/card, runs the frame loop.
import { NODES, links } from "./graph.js";
import { BY, CURVES, RH, YM } from "./layout.js";
import { createCamera } from "./camera.js";
import { attachInput } from "./input.js";
import { createCard } from "./card.js";
import { drawScene } from "./render.js";
import { lerp } from "./math.js";
import { TUNE } from "./config.js";
import { attachKeyboardNav } from "./keyboard.js";

// Two nodes draw a picture instead of a 24x24 fill path: the Antigravity mark, and the
// Zustand bear, which is a rasterised SVG so it keeps its own colours.
const RASTER_SRC = {
  antigravity: new URL("../../assets/brand/ahmed-atef-mark.png", import.meta.url)
    .href,
  zustand: new URL("../../assets/logos/zustand.png", import.meta.url).href,
};
const rasters = {};
if (typeof Image !== "undefined")
  for (const [id, src] of Object.entries(RASTER_SRC)) {
    const img = new Image();
    img.src = src;
    rasters[id] = img;
  }

const STAGE_MARKUP =
  '<div class="stk3d-stage"><canvas class="stk3d-canvas"></canvas>' +
  '<div class="stk3d-hint">Drag to orbit \u00b7 pinch to zoom \u00b7 <b>tap a tool to see where it was used</b></div>' +
  '<div class="stk3d-card"></div></div>';

export function mount(root) {
  if (root.__stk) return;
  root.__stk = 1;
  root.classList.add("stk3d-root");
  root.innerHTML = STAGE_MARKUP;
  const box = root.querySelector(".stk3d-stage");
  const canvas = root.querySelector("canvas");
  let selId = null;
  let visible = true;
  let destroyFn = () => {};
  const card = createCard({
    el: root.querySelector(".stk3d-card"),
    onClose: () => choose(null),
  });
  const setSel = (id) => {
    selId = id;
    card.setSelection(id);
  };
  if ("IntersectionObserver" in window)
    new IntersectionObserver((es) => {
      visible = es[es.length - 1].isIntersecting;
    }).observe(box);

  const ctx = canvas.getContext("2d");
  const paths = {};
  NODES.forEach((n) => {
    if (n.icon) paths[n.id] = new Path2D(n.icon);
  });
  let W = 800,
    H = 560,
    dpr = 1;
  const resize = () => {
    const r = box.getBoundingClientRect();
    W = Math.max(TUNE.canvasMinW, r.width);
    H = Math.max(TUNE.canvasMinH, r.height);
    dpr = Math.min(TUNE.maxDpr, window.devicePixelRatio || 1);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";
  };
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(box);
  const S = {
    yaw: -0.2,
    pitch: 0.16,
    zoom: 1,
    tz: 1,
    fx: 0,
    fy: 0,
    fz: 0,
    tfx: 0,
    tfy: 0,
    tfz: 0,
    mx: 0,
    my: 0,
    idle: 0,
    drag: false,
    px: 0,
    py: 0,
    dx: 0,
    dy: 0,
    hover: null,
    vy: 0,
    inside: false,
  };
  const sides = {};
  const viewport = () => ({ W, H, dpr });
  const camera = createCamera({ state: S, viewport });
  const { project, P3, pick, proj } = camera;

  const choose = (id) => {
    setSel(id);
    if (id) {
      const n = BY[id];
      S.tfx = n.p[0] * TUNE.focusFactor;
      S.tfy = n.p[1] * TUNE.focusFactor;
      S.tfz = n.p[2] * TUNE.focusFactor;
      S.tz = TUNE.focusZoom;
    } else {
      S.tfx = S.tfy = S.tfz = 0;
      S.tz = 1;
    }
  };

  const input = attachInput({ canvas, state: S, camera, choose });
  attachKeyboardNav({ canvas, state: S, choose, pick });
  root.__stack = { S, proj, choose, pick, nodes: NODES, RH, YM };
  S.idle = performance.now();
  let raf = 0;
  const t0 = performance.now();
  const frame = (now) => {
    if (!visible) {
      raf = requestAnimationFrame(frame);
      return;
    }
    const t = (now - t0) / 1000;
    const idle =
      now - S.idle > TUNE.idleAfterMs &&
      !S.inside &&
      !S.drag &&
      input.ptrs.size === 0;
    if (idle) S.yaw += TUNE.idleSpinPerFrame;
    else if (!S.drag) S.vy *= TUNE.flingDamping;
    if (!S.drag && !idle) S.yaw += S.vy;
    S.zoom = lerp(S.zoom, S.tz, TUNE.easeZoom);
    S.fx = lerp(S.fx, S.tfx, TUNE.easeFocus);
    S.fy = lerp(S.fy, S.tfy, TUNE.easeFocus);
    S.fz = lerp(S.fz, S.tfz, TUNE.easeFocus);
    project();
    const act = S.hover || selId;
    const near = act ? links(act) : [];
    project();
    drawScene({
      ctx,
      W,
      H,
      dpr,
      t,
      S,
      selId,
      proj,
      P3,
      CURVES,
      BY,
      NODES,
      paths,
      sides,
      rasters,
      act: S.hover || selId,
      near: S.hover || selId ? links(S.hover || selId) : [],
    });
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  destroyFn = () => {
    cancelAnimationFrame(raf);
    ro.disconnect();
    input.destroy();
  };
  root.__destroy = () => {
    destroyFn();
    root.innerHTML = "";
    root.__stk = 0;
  };
}

export function autoMount() {
  document.querySelectorAll("[data-stack-map]").forEach(mount);
}

window.StackMap = { mount, autoMount };
if (document.readyState === "loading")
  document.addEventListener("DOMContentLoaded", autoMount);
else autoMount();
