// Builds the node and edge lists from the spec, then wires the real relationships.
import { ICONS } from "./data/tool-icons.js";
import { PROJ } from "./data/tool-projects.js";
import { CORES, HUBS, SATS, RADIUS, SHARED, FOUND } from "./data/graph-spec.js";

export const NODES = [];
export const EDGES = [];
(function build() {
  const add = (id, label, icon, hex, kind, p) =>
    NODES.push({
      id,
      label,
      icon: icon ? ICONS[icon] : undefined,
      hex,
      kind,
      proj: PROJ[id] || [],
      p,
    });
  CORES.forEach(([id, label, icon, hex, p]) =>
    add(id, label, icon, hex, "core", p),
  );
  HUBS.forEach(([id, label, icon, hex, p]) =>
    add(id, label, icon, hex, "hub", p),
  );
  HUBS.forEach(([cid, , , , c], ci) => {
    const list = SATS[cid];
    const n = list.length;
    list.forEach(([id, label, icon, hex], i) => {
      const y = n === 1 ? 0 : 1 - (2 * (i + 0.5)) / n;
      const r = Math.sqrt(1 - y * y);
      const a = i * 2.399963 + ci * 1.7;
      const rad = RADIUS[cid] * (0.82 + (0.3 * ((i * 5) % 4)) / 3);
      add(id, label, icon, hex, "sat", [
        c[0] + Math.cos(a) * r * rad,
        c[1] + y * rad * 0.95,
        c[2] + Math.sin(a) * r * rad,
      ]);
      EDGES.push([cid, id]);
    });
  });
  SHARED.forEach(([id, label, icon, hex, p]) =>
    add(
      id,
      label,
      icon,
      hex,
      id === "js" || id === "ts" || id === "ai" ? "shared" : "sat",
      p,
    ),
  );
  FOUND.forEach(([id, label, icon, hex, p]) =>
    add(id, label, icon, hex, "dim", p),
  );
  const E = (a, bs) => bs.forEach((b) => EDGES.push([a, b]));
  // One edge per real relationship: a leaf hangs off its own parent only, a hub off its core, and the
  // cores off the shared foundations. Nothing else is wired, so selecting a leaf lights one branch.
  E("fe", [
    "react",
    "angular",
    "html",
    "css",
    "sass",
    "js",
    "ts",
    "cr",
    "git",
    "ai",
  ]);
  E("be", [
    "node",
    "nest",
    "mongo",
    "mysql",
    "supabase",
    "jest",
    "js",
    "ts",
    "cr",
    "git",
    "ai",
  ]);
  E("nest", ["typeorm", "prisma", "drizzle"]);
  E("ai", ["claude", "gpt", "antigravity"]);
})();

// Every node id that shares an edge with `id`.
export const links = (id) =>
  EDGES.filter((e) => e[0] === id || e[1] === id).map((e) =>
    e[0] === id ? e[1] : e[0],
  );
