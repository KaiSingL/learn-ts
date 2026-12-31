import { useState } from "react";
import { AlertCircle, Check, Copy } from "lucide-react";
import { highlight } from "../lib/highlight.jsx";

function legacyCopy(text) {
  if (typeof document === "undefined") return false;
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.top = "-1000px";
  document.body.appendChild(area);
  area.select();
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch (err) {
    ok = false;
  }
  document.body.removeChild(area);
  return ok;
}

export default function CodeBlock({
  code,
  label,
  lang = "ts",
  tone = "default",
  badge,
  note,
  className = "",
}) {
  const [copied, setCopied] = useState(false);

  function copy() {
    function done() {
      setCopied(true);
      if (typeof window !== "undefined") {
        window.setTimeout(function () {
          setCopied(false);
        }, 1200);
      }
    }
    if (typeof navigator !== "undefined" && navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(code).then(done, function () {
        if (legacyCopy(code)) done();
      });
    } else if (legacyCopy(code)) {
      done();
    }
  }

  const isDanger = tone === "danger";
  const borderClass = isDanger ? "border-danger/45" : "border-line";
  const headerClass = isDanger ? "border-danger/30 bg-card" : "border-transparent bg-card";

  const copyBtn = (
    <button
      type="button"
      onClick={copy}
      className="btn h-7 px-2.5"
      aria-label={copied ? "Copied code" : "Copy code"}
    >
      {copied ? <Check size={12} className="text-good" /> : <Copy size={12} />}
      <span>{copied ? "Copied" : "Copy"}</span>
    </button>
  );

  return (
    <div
      className={
        "relative overflow-hidden bg-card " + (isDanger ? "border " + borderClass : "") + " " + className
      }
    >
      {label || badge ? (
        <div className={"flex items-center justify-between gap-2 bg-card px-1 py-2 " + headerClass}>
          <div className="flex min-w-0 items-center gap-2">
            {isDanger ? <AlertCircle size={13} className="shrink-0 text-danger" /> : null}
            {label ? (
              <span
                className={
                  "mono truncate text-[10.5px] uppercase tracking-[0.12em] " +
                  (isDanger ? "text-danger" : "text-muted")
                }
              >
                {label}
              </span>
            ) : null}
            {badge ? (
              <span
                className={
                  "mono shrink-0 rounded-[4px] border px-1.5 py-0.5 text-[10px] font-semibold " +
                  (isDanger
                    ? "border-danger/45 bg-danger/15 text-danger"
                    : "border-good/35 bg-good/10 text-good")
                }
              >
                {badge}
              </span>
            ) : null}
          </div>
          {copyBtn}
        </div>
      ) : (
        <div className="absolute right-2.5 top-2.5 z-10 opacity-85 transition-opacity hover:opacity-100">
          {copyBtn}
        </div>
      )}
      <pre className="code mono scrollbar-auto-hide whitespace-pre-wrap break-words bg-card p-1 text-[12.5px] leading-[1.75] text-ink sm:p-2">
        <code>{highlight(code, lang)}</code>
      </pre>
      {note ? (
        <div
          className={
            "border-t px-3.5 py-2 text-[12px] leading-[1.75] " +
            (isDanger ? "border-danger/25 bg-card text-ink/85" : "border-line bg-card text-muted")
          }
        >
          {note}
        </div>
      ) : null}
    </div>
  );
}
