// The card that opens when a tool is selected.
import { BY } from "./layout.js";
import { CONTAINS } from "./data/graph-spec.js";
import { esc } from "./math.js";

export function createCard({ el, onClose }) {
  const setSelection = (id) => {
    if (!id) {
      el.classList.remove("is-on");
      return;
    }
    const n = BY[id];
    const sub =
      n.kind === "core"
        ? "Core area"
        : n.kind === "hub"
          ? "Main tool"
          : n.kind === "shared"
            ? "Shared across both cores"
            : "Tool";
    const chips = (
      n.kind === "core"
        ? CONTAINS[n.id]
        : n.proj.length
          ? n.proj
          : ["Skill I use"]
    )
      .map((p) => "<span>" + esc(p) + "</span>")
      .join("");
    el.innerHTML =
      '<div class="stk3d-k">Selected tool</div>' +
      '<div class="stk3d-nm">' +
      esc(n.label) +
      "</div>" +
      '<div class="stk3d-sub">' +
      sub +
      "</div>" +
      '<div class="stk3d-chips">' +
      chips +
      "</div>" +
      '<button type="button" class="stk3d-x">Back to the full map</button>';
    el.querySelector(".stk3d-x").onclick = () => onClose();
    el.classList.add("is-on");
  };
  return { el, setSelection };
}
