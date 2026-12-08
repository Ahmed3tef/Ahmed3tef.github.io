// Keyboard access for the map. Arrow keys walk to the nearest node in that direction,
// Enter selects it, Escape closes the card. Nothing here changes the pointer experience.
import { NODES } from "./graph.js";

export function attachKeyboardNav({ canvas, state: S, choose, pick }) {
  canvas.tabIndex = 0;
  canvas.setAttribute("role", "application");
  canvas.setAttribute(
    "aria-label",
    "Interactive 3D map of tools. Use the arrow keys to move between tools, Enter to select one, Escape to close.",
  );
  const step = (dx, dy) => {
    const from = S.hover && pick ? NODES.find((n) => n.id === S.hover) : null;
    if (!from) return null;
    let best = null;
    let bestScore = Infinity;
    for (const n of NODES) {
      if (n.id === from.id) continue;
      const ax = n.p[0] - from.p[0];
      const ay = n.p[1] - from.p[1];
      const along = ax * dx + ay * dy;
      if (along <= 0.05) continue;
      const across = Math.abs(ax * dy - ay * dx);
      const score = along + across * 2;
      if (score < bestScore) {
        bestScore = score;
        best = n.id;
      }
    }
    return best;
  };
  const onKey = (e) => {
    const dirs = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, 1],
      ArrowDown: [0, -1],
    };
    if (dirs[e.key]) {
      e.preventDefault();
      e.stopPropagation();
      const next = step(...dirs[e.key]);
      if (next) S.hover = next;
      return;
    }
    if (e.key === "Enter" || e.key === " ") {
      if (!S.hover) return;
      e.preventDefault();
      e.stopPropagation();
      choose(S.hover);
      return;
    }
    if (e.key === "Escape") {
      e.preventDefault();
      choose(null);
    }
  };
  canvas.addEventListener("keydown", onKey);
  canvas.addEventListener("blur", () => {
    S.hover = null;
  });
}
