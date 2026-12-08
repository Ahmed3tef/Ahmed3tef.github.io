// One frame of the map: depth dust, curved edges with travelling pulses, nodes and labels.
// The body is the original draw code, unchanged; everything it needs arrives in `view`.
import { NARROW, SIZE } from "./config.js";
import { bright, lerp } from "./math.js";

export function drawScene(view) {
  const {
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
    agImg,
    act,
    near,
  } = view;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);
  // depth dust
  ctx.fillStyle = "rgba(114,230,194,0.22)";
  for (let i = 0; i < 46; i++) {
    const a = i * 12.9898,
      x = (((Math.sin(a) * 43758.5453) % 1) + 1) % 1,
      y = (((Math.sin(a * 1.7) * 24634.6345) % 1) + 1) % 1;
    ctx.fillRect(
      x * W + S.mx * -10 * (1 + (i % 3)),
      y * H + S.my * -8 * (1 + (i % 3)),
      1.4,
      1.4,
    );
  }
  // neural edges: curved, branching, glowing, with travelling pulses
  ctx.globalCompositeOperation = "lighter";
  ctx.lineCap = "round";
  for (const cv of CURVES) {
    const A = proj[cv.a],
      B = proj[cv.b],
      C = P3(cv.c);
    const on = !!act && (cv.a === act || cv.b === act);
    const fade = act && !on ? 0.09 : 1;
    const al = Math.min(A.a, B.a) * fade;
    const ca = bright(BY[cv.a].hex).join(","),
      cb = bright(BY[cv.b].hex).join(",");
    const gr = ctx.createLinearGradient(A.x, A.y, B.x, B.y);
    const base = on ? 0.95 : cv.main ? 0.5 : 0.17;
    gr.addColorStop(0, `rgba(${ca},${base * al})`);
    gr.addColorStop(1, `rgba(${cb},${base * al})`);
    ctx.strokeStyle = gr;
    const ws = Math.min(1.3, (A.s + B.s) / 2);
    ctx.globalAlpha = 0.2;
    ctx.lineWidth = (on ? 6 : cv.main ? 4 : 2.4) * ws;
    ctx.beginPath();
    ctx.moveTo(A.x, A.y);
    ctx.quadraticCurveTo(C.x, C.y, B.x, B.y);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.lineWidth = (on ? 2.2 : cv.main ? 1.4 : 0.8) * ws;
    ctx.beginPath();
    ctx.moveTo(A.x, A.y);
    ctx.quadraticCurveTo(C.x, C.y, B.x, B.y);
    ctx.stroke();
    for (const br of cv.br) {
      const tt = br.t,
        q = [0, 1, 2].map(
          (k) =>
            (1 - tt) * (1 - tt) * BY[cv.a].p[k] +
            2 * (1 - tt) * tt * cv.c[k] +
            tt * tt * BY[cv.b].p[k],
        );
      const Q = P3(q),
        T = P3(br.tip),
        K = P3(br.c);
      ctx.strokeStyle = `rgba(${cb},${0.3 * al})`;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(Q.x, Q.y);
      ctx.quadraticCurveTo(K.x, K.y, T.x, T.y);
      ctx.stroke();
      const sg = ctx.createRadialGradient(T.x, T.y, 0, T.x, T.y, 7 * T.s);
      sg.addColorStop(0, `rgba(${cb},${0.6 * al})`);
      sg.addColorStop(1, `rgba(${cb},0)`);
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(T.x, T.y, 7 * T.s, 0, 7);
      ctx.fill();
    }
    for (let i = 0; i < cv.np; i++) {
      const u = (t * cv.sp + cv.ph + i / Math.max(1, cv.np)) % 1;
      const at = (w) => ({
        x: (1 - w) * (1 - w) * A.x + 2 * (1 - w) * w * C.x + w * w * B.x,
        y: (1 - w) * (1 - w) * A.y + 2 * (1 - w) * w * C.y + w * w * B.y,
      });
      const p = at(u),
        q = at(Math.max(0, u - 0.07)),
        ps = lerp(A.s, B.s, u);
      const tg = ctx.createLinearGradient(q.x, q.y, p.x, p.y);
      tg.addColorStop(0, "rgba(180,255,235,0)");
      tg.addColorStop(1, `rgba(220,255,245,${0.9 * fade})`);
      ctx.strokeStyle = tg;
      ctx.lineWidth = 2 * Math.max(0.6, ps);
      ctx.beginPath();
      ctx.moveTo(q.x, q.y);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      const rr = (on ? 14 : 11) * Math.max(0.6, ps);
      const gg = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, rr);
      gg.addColorStop(0, `rgba(235,255,250,${0.95 * fade})`);
      gg.addColorStop(0.3, `rgba(114,230,194,${0.5 * fade})`);
      gg.addColorStop(1, "rgba(114,230,194,0)");
      ctx.fillStyle = gg;
      ctx.beginPath();
      ctx.arc(p.x, p.y, rr, 0, 7);
      ctx.fill();
    }
  }
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 1;
  // Label placement: choose a spot per node that avoids other labels and node circles.
  const lbl = {};
  {
    const placed = [];
    const circ = NODES.map((m) => {
      const q = proj[m.id];
      const rr = SIZE[m.kind] * q.s * 0.5;
      return [q.x - rr - 2, q.y - rr - 2, q.x + rr + 2, q.y + rr + 2];
    });
    const hit = (b) => {
      if (b[0] < 2 || b[2] > W - 2 || b[1] < 2 || b[3] > H - (NARROW ? 36 : 28))
        return true;
      for (const c of placed)
        if (
          b[0] < c[2] + 9 &&
          b[2] > c[0] - 9 &&
          b[1] < c[3] + 4 &&
          b[3] > c[1] - 4
        )
          return true;
      for (const c of circ)
        if (b[0] < c[2] && b[2] > c[0] && b[1] < c[3] && b[3] > c[1])
          return true;
      return false;
    };
    const rank = (n) =>
      n.kind === "core"
        ? 0
        : n.kind === "hub"
          ? 1
          : n.kind === "shared"
            ? 2
            : n.kind === "sat"
              ? 3
              : 4;
    const ord = [...NODES].sort(
      (a, b) => rank(a) - rank(b) || proj[b.id].z - proj[a.id].z,
    );
    for (const n of ord) {
      const p = proj[n.id];
      const r = SIZE[n.kind] * p.s * 0.5;
      const fs = Math.round(
        (n.kind === "core"
          ? 15
          : n.kind === "hub"
            ? 13.5
            : n.kind === "dim"
              ? 11
              : 11.5) * Math.min(1.25, Math.max(0.92, p.s / 1.05)),
      );
      ctx.font = `600 ${fs}px ui-monospace, Menlo, Consolas, monospace`;
      const tw = ctx.measureText(n.label.toUpperCase()).width,
        th = Math.round(fs * 1.3);
      const opts = [
        [p.x, p.y + r + 4, "center"],
        [p.x, p.y - r - 4 - th, "center"],
        [p.x + r + 5, p.y - th / 2, "left"],
        [p.x - r - 5, p.y - th / 2, "right"],
        [p.x + r * 0.75 + 4, p.y + r * 0.75, "left"],
        [p.x - r * 0.75 - 4, p.y + r * 0.75, "right"],
        [p.x, p.y + r + 4 + th + 2, "center"],
        [p.x, p.y - r - 4 - th * 2 - 2, "center"],
      ];
      const box = (i) => {
        const [bx, by, al] = opts[i];
        const x0 = al === "center" ? bx - tw / 2 : al === "left" ? bx : bx - tw;
        return [x0, by, x0 + tw, by + th];
      };
      let chosen = -1;
      const c0 = sides[n.id];
      if (c0 != null && c0 < opts.length && !hit(box(c0))) chosen = c0;
      if (chosen < 0)
        for (let i = 0; i < opts.length; i++) {
          if (!hit(box(i))) {
            chosen = i;
            break;
          }
        }
      if (chosen < 0) {
        delete sides[n.id];
        continue;
      }
      placed.push(box(chosen));
      sides[n.id] = chosen;
      lbl[n.id] = {
        x: opts[chosen][0],
        y: opts[chosen][1],
        fs,
        al: opts[chosen][2],
      };
    }
  }
  // nodes, far to near
  const order = [...NODES].sort((m, n) => proj[m.id].z - proj[n.id].z);
  for (const n of order) {
    const p = proj[n.id];
    const isAct = n.id === act,
      isNear = near.includes(n.id);
    const dimmed = act ? !(isAct || isNear) : false;
    const r = SIZE[n.kind] * p.s * 0.5 * (isAct ? 1.12 : 1);
    const baseA = (n.kind === "dim" ? 0.7 : 1) * p.a;
    ctx.globalAlpha = dimmed ? 0.16 : baseA;
    const bc = bright(n.hex),
      rgb = bc.join(",");
    const bob = 0;
    const x = p.x,
      y = p.y + bob;
    ctx.globalCompositeOperation = "lighter";
    for (const [kk, aa] of [
      [3.2, 0.1],
      [2.2, 0.16],
      [1.55, 0.3],
    ]) {
      const glow = ctx.createRadialGradient(x, y, r * 0.4, x, y, r * kk);
      glow.addColorStop(0, `rgba(${rgb},${(isAct ? 1.6 : 1) * aa * 1.5})`);
      glow.addColorStop(1, `rgba(${rgb},0)`);
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y, r * kk, 0, 7);
      ctx.fill();
    }
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "rgba(8,13,24,0.94)";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 7);
    ctx.fill();
    ctx.strokeStyle = `rgba(${rgb},0.95)`;
    ctx.lineWidth = Math.max(1.2, 1.8 * p.s);
    ctx.stroke();
    if (
      n.id === "antigravity" &&
      agImg &&
      agImg.complete &&
      agImg.naturalWidth
    ) {
      ctx.drawImage(agImg, x - r * 0.62, y - r * 0.62, r * 1.24, r * 1.24);
    } else if (paths[n.id]) {
      ctx.save();
      ctx.translate(x, y);
      const k = (r * 1.12) / 24;
      ctx.scale(k, k);
      ctx.translate(-12, -12);
      ctx.fillStyle = "#" + n.hex;
      ctx.fill(paths[n.id]);
      ctx.restore();
    } else {
      const mono =
        n.label.length <= 3
          ? n.label.toUpperCase()
          : n.label
              .replace(/[^A-Za-z ]/g, "")
              .split(" ")
              .map((w) => w[0])
              .join("")
              .slice(0, 3)
              .toUpperCase();
      ctx.fillStyle = "#" + n.hex;
      ctx.font = `700 ${Math.round(r * 0.82)}px Impact, "Arial Narrow", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(mono, x, y + 1);
    }
    const L =
      lbl[n.id] ||
      (n.id === act || n.id === S.hover
        ? { x: p.x, y: p.y + r + 4, fs: 13, al: "center" }
        : null);
    if (L) {
      ctx.globalAlpha = dimmed ? 0.18 : Math.min(1, 0.45 + p.a * 0.75);
      ctx.font = `600 ${L.fs}px ui-monospace, Menlo, Consolas, monospace`;
      ctx.textAlign = L.al;
      ctx.textBaseline = "top";
      ctx.lineJoin = "round";
      ctx.lineWidth = 3.2;
      ctx.strokeStyle = "rgba(4,8,15,0.92)";
      ctx.strokeText(n.label.toUpperCase(), L.x, L.y);
      ctx.fillStyle =
        n.kind === "dim" ? "rgba(198,208,228,0.98)" : "rgba(242,247,255,0.99)";
      ctx.fillText(n.label.toUpperCase(), L.x, L.y);
    }
    ctx.globalAlpha = 1;
  }
}
