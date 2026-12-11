/* Hand-drawn ingredients that fly around the hero dish. */

export function Tomato({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      <defs>
        <radialGradient id="tg" cx="0.35" cy="0.35" r="0.75">
          <stop offset="0" stopColor="#ff7a5c" />
          <stop offset="0.55" stopColor="#e0281b" />
          <stop offset="1" stopColor="#9c120b" />
        </radialGradient>
      </defs>
      <circle cx="50" cy="55" r="38" fill="url(#tg)" />
      <ellipse cx="36" cy="40" rx="9" ry="6" fill="#fff" opacity="0.45" transform="rotate(-30 36 40)" />
      <path d="M50 22c-4-10-16-12-22-8 8 2 12 6 14 10-10-2-18 2-20 8 8-2 16-2 22 1-4 6-4 12-2 16 4-6 8-10 8-14 2 4 8 8 14 10-2-6-4-12-8-14 8 0 16-2 20-8-8-2-16-1-22 3 0-6 4-10 10-14-8-2-14 2-14 10Z" fill="#2f8a2b" />
    </svg>
  );
}

export function Chili({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 60 140" className={className} aria-hidden>
      <defs>
        <linearGradient id="cg" x1="0" x2="1">
          <stop offset="0" stopColor="#ff4a2e" />
          <stop offset="1" stopColor="#a8120a" />
        </linearGradient>
      </defs>
      <path d="M30 22c14 4 20 18 18 40-2 26-12 52-30 70 6-24 6-46 2-66-3-16 0-38 10-44Z" fill="url(#cg)" />
      <path d="M34 34c4 14 4 30 0 46" stroke="#fff" strokeOpacity=".35" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M30 24c-2-8 2-16 10-20" stroke="#2f7a28" strokeWidth="5" fill="none" strokeLinecap="round" />
      <path d="M22 26c6-6 14-6 20 0-6 4-14 4-20 0Z" fill="#2f8a2b" />
    </svg>
  );
}

export function Basil({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 80" className={className} aria-hidden>
      <path d="M8 60C20 18 70 4 94 14 84 48 46 74 8 60Z" fill="#3c9a35" />
      <path d="M8 60C34 44 60 30 92 16" stroke="#7fcf6a" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M30 46l-6-14M46 38l-4-16M62 30l-2-14M40 44l14 6M58 34l14 4" stroke="#7fcf6a" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function Garlic({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 110" className={className} aria-hidden>
      <path d="M50 14c10 14 38 30 38 56 0 20-18 32-38 32S12 90 12 70c0-26 28-42 38-56Z" fill="#f4ecdf" />
      <path d="M50 18c-6 22-8 52 0 82M50 18c6 22 8 52 0 82M30 40c-8 20-6 44 6 58M70 40c8 20 6 44-6 58" stroke="#d9c8b0" strokeWidth="2.5" fill="none" />
      <path d="M44 16c0-6 4-12 6-14 2 2 6 8 6 14" fill="#c9b08a" />
      <path d="M58 30c8 6 18 16 20 30" stroke="#b98aa8" strokeWidth="3" fill="none" strokeLinecap="round" opacity=".6" />
    </svg>
  );
}

export function Mushroom({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      <path d="M38 52h24l4 36c0 6-32 6-32 0Z" fill="#efe3cf" />
      <path d="M8 54C8 26 28 10 50 10s42 16 42 44c-10 6-74 6-84 0Z" fill="#c9a27c" />
      <path d="M8 54c10 6 74 6 84 0" stroke="#9e7655" strokeWidth="3" fill="none" />
      <ellipse cx="36" cy="28" rx="10" ry="5" fill="#fff" opacity=".3" transform="rotate(-20 36 28)" />
    </svg>
  );
}

export function Olive({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 60 60" className={className} aria-hidden>
      <circle cx="30" cy="30" r="22" fill="#2b2b2b" />
      <circle cx="30" cy="30" r="8" fill="#5a1f1f" />
      <ellipse cx="22" cy="20" rx="6" ry="3" fill="#fff" opacity=".35" transform="rotate(-30 22 20)" />
    </svg>
  );
}

export function Lemon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      <circle cx="50" cy="50" r="44" fill="#f7d23b" />
      <circle cx="50" cy="50" r="38" fill="#fff6c9" />
      {Array.from({ length: 8 }, (_, i) => (
        <path key={i} d="M50 50 L50 16 A34 34 0 0 1 74 26 Z" fill="#f9dc5c" transform={`rotate(${i * 45} 50 50)`} stroke="#fff6c9" strokeWidth="3" />
      ))}
    </svg>
  );
}
