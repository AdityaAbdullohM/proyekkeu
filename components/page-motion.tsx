"use client";

import { animate, stagger } from "animejs";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

export function PageMotion({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const targets = document.querySelectorAll<HTMLElement>(
      "main > .motion-in, main .motion-card",
    );
    if (!targets.length) return;

    const entrance = animate(targets, {
      opacity: [0, 1],
      translateY: [12, 0],
      delay: stagger(45),
      duration: 420,
      ease: "out(3)",
    });

    return () => {
      entrance.revert();
    };
  }, [pathname]);

  return <>{children}</>;
}
