// Scrollbars stay out of the reading surface while idle and appear only
// for the area actually being scrolled. Hovering the window must not
// reveal the root scrollbar, and neither must wheel, touch or scroll
// keys aimed at a fixed lesson page or a nested area: the root bar
// appears only when the root itself actually scrolls, or when input
// targets the page outside any nested scroller and the root is
// scrollable at all. It hides again after a short idle timeout. Nested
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

export function rootIsScrollable(doc) {
  const root = doc && doc.documentElement;
  if (!root) return false;
  return root.scrollHeight > root.clientHeight + 1;
}

export function installScrollbarAutoHide(doc = document, win = window) {
  if (!doc || !win || typeof doc.addEventListener !== "function") return function () {};
  const root = doc.documentElement;

  function isRootTarget(target) {
    return target === doc || target === root || target === doc.body;
  }

  function onScroll(event) {
    // A scroll event names the area that actually scrolled. Only a root
    // scroll reveals the root bar; a nested scroll reveals that area.
    if (isRootTarget(event.target)) {
      revealScrollbar(root);
      return;
    }
    const scroller = closestScroller(event.target);
    if (scroller) revealScrollbar(scroller);
  }

  function onWheelOrTouch(event) {
    const scroller = closestScroller(event.target);
    if (scroller) {
      // Input inside a nested area belongs to that area. If it chains
      // to the root at the boundary, the root scroll event reveals the
      // root bar then, when the root is really moving.
      revealScrollbar(scroller);
      return;
    }
    // Outside any nested scroller the page itself is the target, but
    // only reveal the root bar when the root can scroll at all. On the
    // fixed-height lesson page it cannot, and flashing its bar there
    // was the defect.
    if (rootIsScrollable(doc)) revealScrollbar(root);
  }

  function onKeyDown(event) {
    if (!SCROLL_KEYS.has(event.key)) return;
    const scroller = closestScroller(event.target) || closestScroller(doc.activeElement);
    if (scroller) {
      revealScrollbar(scroller);
      return;
    }
    if (rootIsScrollable(doc)) revealScrollbar(root);
  }

  // Scroll does not bubble, so capture it at the document to catch every
  // nested scroller as well as the root.
  doc.addEventListener("scroll", onScroll, { capture: true, passive: true });
  doc.addEventListener("wheel", onWheelOrTouch, { capture: true, passive: true });
  doc.addEventListener("touchstart", onWheelOrTouch, { capture: true, passive: true });
  doc.addEventListener("touchmove", onWheelOrTouch, { capture: true, passive: true });
  win.addEventListener("keydown", onKeyDown, true);

  return function uninstall() {
    doc.removeEventListener("scroll", onScroll, { capture: true });
    doc.removeEventListener("wheel", onWheelOrTouch, { capture: true });
    doc.removeEventListener("touchstart", onWheelOrTouch, { capture: true });
    doc.removeEventListener("touchmove", onWheelOrTouch, { capture: true });
    win.removeEventListener("keydown", onKeyDown, true);
  };
}
