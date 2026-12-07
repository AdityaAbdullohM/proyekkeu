"use client";

import { animate, stagger } from "animejs";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

export function PageMotion({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const targets = document.querySelectorAll(
      "main > *, main .motion-in, main .motion-card",
    );
    if (!targets.length) return;

    const entrance = animate(targets, {
      opacity: [0, 1],
      translateY: [16, 0],
      delay: stagger(65),
      duration: 560,
      ease: "outCubic",
    });

    return () => {
      entrance.revert();
    };
  }, [pathname]);

  return <>{children}</>;
}
