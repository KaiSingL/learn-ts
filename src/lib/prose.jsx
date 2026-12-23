// Renders prose with backtick-delimited inline code spans.
export function Prose({ text }) {
  if (!text || text.indexOf("`") === -1) return text;
  const parts = text.split(/(`[^`]+`)/g);
  return parts.map(function (part, index) {
    if (part.length >= 2 && part[0] === "`" && part[part.length - 1] === "`") {
      return (
        <code
          key={index}
          className="mono rounded-[4px] border border-line bg-card2 px-1.5 py-[1px] text-[0.9em] text-highlight box-decoration-clone"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return part;
  });
}
