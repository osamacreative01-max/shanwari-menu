/* A painted orange brush stroke behind a block of text. */
export default function Brush({ children, className = "", tone = "orange" }: { children: React.ReactNode; className?: string; tone?: "orange" | "peach" }) {
  const fill = tone === "orange" ? "#ee7d12" : "#f8c99a";
  return (
    <div className={`relative isolate ${className}`}>
      <svg viewBox="0 0 600 420" preserveAspectRatio="none" className="absolute inset-0 -z-10 h-full w-full" aria-hidden>
        <path
          fill={fill}
          d="M18 46c40-14 96-10 150-18 60-9 118-2 176-8 70-7 150-6 222 2 14 2 22 14 18 28-6 20 6 36 4 58-3 30-10 52-6 82 4 34 2 66-4 98-4 22 6 40-2 62-6 16-22 22-40 20-62-6-120 6-186 4-66-2-128 8-196 2-46-4-84 6-124-4-16-4-26-18-22-34 6-24-6-46-2-72 4-30 10-58 6-88-4-34-4-66 2-96 2-16 4-36 4-44Z"
        />
        <path fill={fill} opacity=".55" d="M6 70c-6 10 2 22-2 30M590 120c8 8 2 20 6 28M10 330c-8 6-2 18-6 24M584 340c8 10 0 20 6 30" stroke={fill} strokeWidth="6" strokeLinecap="round" />
      </svg>
      {children}
    </div>
  );
}
