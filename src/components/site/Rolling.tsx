import { money } from "@/lib/utils";

/**
 * A price whose digits roll to the new value when it changes (size picked,
 * option added, cart updated). Plain text for screen readers; reduced motion
 * turns the roll off through the global CSS rule.
 */
export default function Rolling({ cents, className = "" }: { cents: number; className?: string }) {
  const text = money(cents);
  const chars = [...text];
  return (
    <span className={`relative inline-flex tabular-nums ${className}`}>
      <span className="sr-only">{text}</span>
      <span aria-hidden className="inline-flex select-none items-end">
        {chars.map((ch, i) => {
          // Key from the right so the cents keep their column when the euros gain a digit.
          const key = chars.length - i;
          if (!/\d/.test(ch)) return <span key={`c${key}`} className="roll-char whitespace-pre">{ch}</span>;
          const d = Number(ch);
          return (
            <span key={`d${key}`} className="roll-digit">
              {/* the current digit sizes the box, so a narrow 1 keeps its natural width */}
              <span className="invisible">{ch}</span>
              <span className="roll-strip" style={{ transform: `translateY(-${d * 10}%)` }}>
                {"0123456789".split("").map((n) => (
                  <span key={n}>{n}</span>
                ))}
              </span>
            </span>
          );
        })}
      </span>
    </span>
  );
}
