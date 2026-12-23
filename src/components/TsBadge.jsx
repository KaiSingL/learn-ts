// The favicon's TS tile, rendered in-page. Keeps the exact artwork from the
// data:image/svg+xml icon in index.html (32x32, rx 6, #3178C6 tile, white TS).
export default function TsBadge({ className = "h-7 w-7" }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={className + " shrink-0"}>
      <rect width="32" height="32" rx="6" fill="#3178C6" />
      <text
        x="27.5"
        y="25.5"
        fontFamily="-apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
        fontSize="15.5"
        fontWeight="800"
        letterSpacing="-0.4"
        textAnchor="end"
        fill="#FFFFFF"
      >
        TS
      </text>
    </svg>
  );
}
