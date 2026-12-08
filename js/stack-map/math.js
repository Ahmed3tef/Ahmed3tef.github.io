// Small shared helpers: brand-colour brightening, easing, and HTML escaping.
export function bright(hex) {
  const r = parseInt(hex.slice(0, 2), 16),
    g = parseInt(hex.slice(2, 4), 16),
    b = parseInt(hex.slice(4, 6), 16);
  const l = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  if (l < 0.34)
    return [
      r + (255 - r) * 0.74,
      g + (255 - g) * 0.74,
      b + (255 - b) * 0.74,
    ].map(Math.round);
  return [r, g, b];
}

export const lerp = (a, b, t) => a + (b - a) * t;

export const esc = (s) =>
  s.replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
  );
