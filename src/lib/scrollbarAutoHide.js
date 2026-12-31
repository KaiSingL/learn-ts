// Scrollbars stay out of the reading surface while idle and appear only
// for the area actually being scrolled. Hovering the window must not reveal
// the root scrollbar: the root bar appears on active wheel, touch, keyboard
// or scroll input, then hides again after a short idle timeout. Nested
// areas also reveal on hover and focus-within through CSS.
export const SCROLLBAR_IDLE_MS = 900;

const timers = new WeakMap();
const SCROLL_KEYS = new Set([
  "ArrowDown",
  "ArrowUp",
  "ArrowLeft",
  "ArrowRight",
  "PageDown",
  "PageUp",
  "Home",
  "End",
  " ",
]);

export function revealScrollbar(element, idleMs = SCROLLBAR_IDLE_MS) {
  if (!element || !element.classList) return;
  element.classList.add("scrollbar-active");
  const previous = timers.get(element);
  if (previous) clearTimeout(previous);
  timers.set(
    element,
    setTimeout(function () {
      element.classList.remove("scrollbar-active");
      timers.delete(element);
    }, idleMs)
  );
}

function closestScroller(node) {
  if (!node || node.nodeType !== 1 || typeof node.closest !== "function") return null;
  return node.closest(".scrollbar-auto-hide, textarea");
}

export function installScrollbarAutoHide(doc = document, win = window) {
  if (!doc || !win || typeof doc.addEventListener !== "function") return function () {};
  const root = doc.documentElement;

  function revealForEvent(event, fallbackToRoot) {
    const target = event.target;
    if (target === doc || target === root || target === doc.body) {
      revealScrollbar(root);
      return;
    }
    const scroller = closestScroller(target);
    if (scroller) revealScrollbar(scroller);
    else if (fallbackToRoot) revealScrollbar(root);
  }

  function onScroll(event) {
    revealForEvent(event, false);
  }
  function onWheel(event) {
    revealForEvent(event, true);
  }
  function onTouch(event) {
    revealForEvent(event, true);
  }
  function onKeyDown(event) {
    if (!SCROLL_KEYS.has(event.key)) return;
    const scroller = closestScroller(event.target) || closestScroller(doc.activeElement);
    revealScrollbar(scroller || root);
  }

  // Scroll does not bubble, so capture it at the document to catch every
  // nested scroller as well as the root.
  doc.addEventListener("scroll", onScroll, { capture: true, passive: true });
  doc.addEventListener("wheel", onWheel, { capture: true, passive: true });
  doc.addEventListener("touchstart", onTouch, { capture: true, passive: true });
  doc.addEventListener("touchmove", onTouch, { capture: true, passive: true });
  win.addEventListener("keydown", onKeyDown, true);

  return function uninstall() {
    doc.removeEventListener("scroll", onScroll, { capture: true });
    doc.removeEventListener("wheel", onWheel, { capture: true });
    doc.removeEventListener("touchstart", onTouch, { capture: true });
    doc.removeEventListener("touchmove", onTouch, { capture: true });
    win.removeEventListener("keydown", onKeyDown, true);
  };
}
