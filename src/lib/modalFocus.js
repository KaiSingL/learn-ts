// Shared modal focus behaviour: Tab stays inside the open dialog and focus
// returns to the control that opened it. Used by the diagram modal, the
// search palette and the mobile navigation drawer.
export function focusableElements(container) {
  if (!container || typeof container.querySelectorAll !== "function") return [];
  return Array.from(
    container.querySelectorAll(
      'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )
  ).filter(function (element) {
    return !element.hasAttribute("disabled") && element.getAttribute("aria-hidden") !== "true";
  });
}

export function trapTabKey(event, container) {
  if (event.key !== "Tab" || !container) return false;
  const focusable = focusableElements(container);
  if (focusable.length === 0) {
    event.preventDefault();
    return true;
  }
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  const active = container.ownerDocument ? container.ownerDocument.activeElement : null;
  if (event.shiftKey && (active === first || !container.contains(active))) {
    event.preventDefault();
    last.focus();
    return true;
  }
  if (!event.shiftKey && (active === last || !container.contains(active))) {
    event.preventDefault();
    first.focus();
    return true;
  }
  return false;
}

export function restoreFocus(element) {
  if (element && typeof element.focus === "function" && element.isConnected !== false) {
    element.focus();
    return true;
  }
  return false;
}
