"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useCrossTabSync } from "@/lib/store";

/** Adds `.in` to every `.reveal` block as it scrolls into view. */
function useReveal() {
  const path = usePathname();
  useEffect(() => {
    const els = document.querySelectorAll(".reveal:not(.in)");
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            io.unobserve(e.target);
          }
        }),
      { threshold: 0.12 },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [path]);
}

export default function Providers({ children }: { children: React.ReactNode }) {
  useCrossTabSync();
  useReveal();
  return <>{children}</>;
}
