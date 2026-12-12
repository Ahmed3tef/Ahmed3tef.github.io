// Scroll-driven slide navigation: wheel, touch swipe and up/down keys move one slide.
import {
  SLIDE,
  SLIDE_ACTIVE,
  END_OVERLAY,
  END_OVERLAY_ON,
  STACK_MAP,
  NAV_BUTTON,
  SCROLLABLE,
} from "./dom-contract.js";

export const GESTURE = {
  cooldownMs: 850,
  gapMs: 200,
  wheelThresholdPx: 24,
  swipeMinPx: 55,
  swipeAxisSlopPx: 10,
};

const slides = () => document.querySelectorAll(SLIDE);

// A slide whose content is taller than the slide scrolls inside the slide.
// The class is set from measurements, so a slide that fits never shows a
// scrollbar and never captures a gesture it does not need.
function activeContent() {
  const slide = document.querySelector(`${SLIDE}.${SLIDE_ACTIVE}`);
  return slide ? slide.firstElementChild : null;
}

function measureActiveSlide() {
  const content = activeContent();
  if (!content) return;
  // Measure with the class left in place: scrollHeight and clientHeight do not
  // depend on it, and toggling would reset the reader's scroll position.
  const overflows = content.scrollHeight - content.clientHeight > 2;
  if (overflows && !content.classList.contains(SCROLLABLE)) {
    content.classList.add(SCROLLABLE);
    content.scrollTop = 0;
  } else if (!overflows && content.classList.contains(SCROLLABLE)) {
    content.classList.remove(SCROLLABLE);
  }
}

// The nearest ancestor (inside the active slide) that scrolls and can still
// move in the given direction, or null.
function scrollableFrom(target, dir) {
  if (!target || typeof target.closest !== "function") return null;
  const box = target.closest(`.${SCROLLABLE}`);
  if (!box) return null;
  if (dir > 0) {
    return box.scrollTop + box.clientHeight < box.scrollHeight - 1 ? box : null;
  }
  return box.scrollTop > 1 ? box : null;
}

function watchSlideContent() {
  // navigation.js can run before the app has committed its first render, so
  // wait for the deck, then follow its class changes and any change in the
  // height of the active slide's content (fonts, images, rotation).
  const attach = (deck) => {
    let timer = 0;
    const schedule = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        measureActiveSlide();
        // Late webfonts and images can change the height after first paint.
        setTimeout(measureActiveSlide, 250);
      }, 40);
    };
    new MutationObserver(schedule).observe(deck, {
      attributes: true,
      attributeFilter: ["class"],
      subtree: true,
    });
    if (typeof ResizeObserver === "function") {
      const ro = new ResizeObserver(schedule);
      let observed = null;
      const follow = () => {
        const content = activeContent();
        if (content && content !== observed) {
          if (observed) ro.unobserve(observed);
          observed = content;
          ro.observe(content);
        }
      };
      new MutationObserver(follow).observe(deck, {
        attributes: true,
        attributeFilter: ["class"],
        subtree: true,
      });
      follow();
    }
    window.addEventListener("resize", schedule);
    window.addEventListener("load", schedule);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(schedule);
    schedule();
  };

  const deck = document.querySelector(".dk");
  if (deck) {
    attach(deck);
    return;
  }
  const wait = new MutationObserver(() => {
    const found = document.querySelector(".dk");
    if (!found) return;
    wait.disconnect();
    attach(found);
  });
  wait.observe(document.body, { childList: true, subtree: true });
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
      // A slide that scrolls keeps the gesture until it reaches its end.
      if (scrollableFrom(e.target, d)) return;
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
  let tsInScroller = false;
  document.addEventListener(
    "touchstart",
    (e) => {
      tsInScroller = !!(e.target && e.target.closest && e.target.closest(`.${SCROLLABLE}`));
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
      if (tsInScroller) {
        tsY = null;
        return;
      }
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

  watchSlideContent();

  return { step, measureActiveSlide };
}

initSlideNavigation();
