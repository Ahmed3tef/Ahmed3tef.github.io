// Viewport flags and every tuning number the map runs on, named once.
export const NARROW = typeof window !== "undefined" && window.innerWidth <= 640;
export const YS = 3.4;
export const SPN = NARROW ? 2.3 : 1;

// Node radius by kind, in map units.
export const SIZE = { core: 78, hub: 62, sat: 38, shared: 52, dim: 28 };

// Interaction and camera tuning. Each value is the original constant, named.
export const TUNE = {
  orbitYawPerPx: 0.0072,
  orbitPitchPerPx: 0.0058,
  flingPerPx: 0.0004,
  pitchLimit: 1.1,
  zoomMin: 0.4,
  zoomMax: 1.6,
  zoomPerWheelPx: 0.0012,
  pinchSettleMs: 350,
  tapSlopPx: 6,
  idleAfterMs: 1500,
  idleSpinPerFrame: 0.0022,
  flingDamping: 0.94,
  easeZoom: 0.08,
  easeFocus: 0.07,
  focusFactor: 0.8,
  focusZoom: 0.62,
  canvasMinW: 280,
  canvasMinH: 360,
  maxDpr: 2,
};
