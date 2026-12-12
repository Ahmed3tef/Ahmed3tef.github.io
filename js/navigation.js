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

// A few slides sit a hairline taller than the slide box at some viewport
// sizes. That is not content anyone can read, and letting it capture a wheel
// gesture costs the reader a scroll before the deck moves, so only a real
// overflow makes a slide scroll.
const OVERFLOW_MIN_PX = 24;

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

// A slide whose content is taller than the slide scrolls inside the slide.
// The class is set from measurements, so a slide that fits never captures a
// gesture it does not need.
function activeContent() {
  const slide = document.querySelector(`${SLIDE}.${SLIDE_ACTIVE}`);
  return slide ? slide.firstElementChild : null;
}

function overflowOf(box) {
  return box ? box.scrollHeight - box.clientHeight : 0;
}

// The deck re-renders once after its first paint (measured heading scales,
// mounted map). Measuring before that marks a slide as overflowing for a frame,
// so the class waits for the load event and two frames after it.
let layoutReady = false;

function measureActiveSlide() {
  if (!layoutReady) return;
  const content = activeContent();
  if (!content) return;
  const overflows = overflowOf(content) > OVERFLOW_MIN_PX;
  if (overflows && !content.classList.contains(SCROLLABLE)) {
    content.classList.add(SCROLLABLE);
    content.scrollTop = 0;
  } else if (!overflows && content.classList.contains(SCROLLABLE)) {
    content.classList.remove(SCROLLABLE);
  }
}

function markLayoutReady() {
  if (layoutReady) return;
  layoutReady = true;
  const run = () => {
    measureActiveSlide();
    setTimeout(measureActiveSlide, 120);
  };
  requestAnimationFrame(() => requestAnimationFrame(run));
}

// The slide content that can still scroll in this direction, or null. Only an
// element that really has room left keeps the gesture; otherwise the deck
// takes it and moves on.
function scrollerFrom(target, dir) {
  if (!target || typeof target.closest !== "function") return null;
  const box = target.closest(`.${SCROLLABLE}`);
  if (!box || overflowOf(box) <= OVERFLOW_MIN_PX) return null;
  if (dir > 0) return box.scrollTop + box.clientHeight < box.scrollHeight - 1 ? box : null;
  return box.scrollTop > 1 ? box : null;
}

function watchSlideContent() {
  // navigation.js can run before the app has committed its first render, so
  // wait for the deck, then follow its class changes and any change in the
  // height of the active slide's content (rotation, images, a resize).
  const attach = (deck) => {
    let timer = 0;
    const schedule = () => {
      clearTimeout(timer);
      timer = setTimeout(measureActiveSlide, 60);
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
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(schedule);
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
      // A slide with room left to scroll keeps the gesture until it reaches
      // its end; a slide that cannot scroll hands it to the deck.
      if (scrollerFrom(e.target, d)) return;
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
  let tsScroller = null;
  document.addEventListener(
    "touchstart",
    (e) => {
      tsScroller = null;
      if (e.target && e.target.closest && e.target.closest(STACK_MAP)) {
        tsY = null;
        return;
      }
      if (e.touches.length !== 1) {
        tsY = null;
        return;
      }
      tsScroller =
        e.target && e.target.closest ? e.target.closest(`.${SCROLLABLE}`) : null;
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
      const dir = dy > 0 ? 1 : -1;
      tsY = null;
      const held = tsScroller;
      tsScroller = null;
      if (Math.abs(dy) < GESTURE.swipeMinPx) return;
      if (Math.abs(dy) <= Math.abs(dx) + GESTURE.swipeAxisSlopPx) return;
      // A swipe that started inside a slide that can still scroll in this
      // direction belongs to that scroll; once it is at its end, the deck moves.
      if (scrollerFrom(held, dir)) return;
      step(dir);
    },
    { passive: true },
  );

  window.addEventListener("keydown", (e) => {
    if (e.defaultPrevented) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      const dir = e.key === "ArrowDown" ? 1 : -1;
      const box = scrollerFrom(activeContent(), dir);
      if (box) {
        box.scrollBy({ top: dir * box.clientHeight * 0.8, behavior: "smooth" });
        e.preventDefault();
        return;
      }
      if (step(dir)) e.preventDefault();
    }
  });

  watchSlideContent();
  if (document.readyState === "complete") markLayoutReady();
  else window.addEventListener("load", markLayoutReady, { once: true });

  return { step, measureActiveSlide };
}

initSlideNavigation();
