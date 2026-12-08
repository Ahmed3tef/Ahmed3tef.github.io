// Scroll-driven slide navigation: wheel, touch swipe and up/down keys move one slide.
import {
  SLIDE,
  SLIDE_ACTIVE,
  END_OVERLAY,
  END_OVERLAY_ON,
  STACK_MAP,
  NAV_BUTTON,
} from "./dom-contract.js";

export const GESTURE = {
  cooldownMs: 850,
  gapMs: 200,
  wheelThresholdPx: 24,
  swipeMinPx: 55,
  swipeAxisSlopPx: 10,
};

const slides = () => document.querySelectorAll(SLIDE);

function activeIndex() {
  const all = slides();
  for (let i = 0; i < all.length; i++) {
    if (all[i].classList.contains(SLIDE_ACTIVE)) return i;
  }
  return -1;
}

function overlayOn() {
  const end = document.querySelector(END_OVERLAY);
  return !!(end && end.classList.contains(END_OVERLAY_ON));
}

export function initSlideNavigation() {
  let acc = 0;
  let lastWheel = 0;
  let lastChange = 0;
  let awaitingIdle = false;

  function step(dir) {
    const now = performance.now();
    if (now - lastChange < GESTURE.cooldownMs) return false;
    if (overlayOn()) return false;
    const all = slides();
    if (!all.length) return false;
    const i = activeIndex();
    if (i < 0) return false;
    if (dir > 0 && i >= all.length - 1) return false;
    if (dir < 0 && i <= 0) return false;
    const btn = document.querySelector(
      dir > 0 ? NAV_BUTTON.next : NAV_BUTTON.prev,
    );
    if (!btn) {
      // The app no longer exposes the slide buttons this module drives.
      console.warn(
        "[navigation] no slide button found for",
        dir > 0 ? "next" : "previous",
      );
      return false;
    }
    btn.click();
    lastChange = now;
    return true;
  }

  window.addEventListener(
    "wheel",
    (e) => {
      if (e.ctrlKey || e.metaKey) return;
      if (e.defaultPrevented) return;
      const now = performance.now();
      const gap = now - lastWheel;
      lastWheel = now;
      let d = e.deltaY;
      if (e.deltaMode === 1) d *= 16;
      else if (e.deltaMode === 2) d *= window.innerHeight;
      if (gap > GESTURE.gapMs) {
        acc = 0;
        awaitingIdle = false;
      }
      e.preventDefault();
      if (awaitingIdle || d === 0) return;
      acc += d;
      if (Math.abs(acc) < GESTURE.wheelThresholdPx) return;
      const dir = acc > 0 ? 1 : -1;
      acc = 0;
      if (step(dir)) awaitingIdle = true;
    },
    { passive: false },
  );

  let tsY = null;
  let tsX = null;
  document.addEventListener(
    "touchstart",
    (e) => {
      if (e.target && e.target.closest && e.target.closest(STACK_MAP)) {
        tsY = null;
        return;
      }
      if (e.touches.length !== 1) {
        tsY = null;
        return;
      }
      tsY = e.touches[0].clientY;
      tsX = e.touches[0].clientX;
    },
    { passive: true },
  );
  document.addEventListener(
    "touchend",
    (e) => {
      if (tsY === null) return;
      const t = e.changedTouches[0];
      const dy = tsY - t.clientY;
      const dx = tsX - t.clientX;
      tsY = null;
      if (Math.abs(dy) < GESTURE.swipeMinPx) return;
      if (Math.abs(dy) <= Math.abs(dx) + GESTURE.swipeAxisSlopPx) return;
      step(dy > 0 ? 1 : -1);
    },
    { passive: true },
  );

  window.addEventListener("keydown", (e) => {
    if (e.defaultPrevented) return;
    if (e.key === "ArrowDown") {
      if (step(1)) e.preventDefault();
    } else if (e.key === "ArrowUp") {
      if (step(-1)) e.preventDefault();
    }
  });

  return { step };
}

initSlideNavigation();
