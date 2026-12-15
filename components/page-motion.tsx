"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { LoaderCircle } from "lucide-react";
import { Suspense, useEffect, useRef, useState } from "react";

export function PageMotion({ children }: { children: React.ReactNode }) {
  return <>
    {children}
    <Suspense fallback={null}><NavigationSpinner /></Suspense>
  </>;
}

function NavigationSpinner() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const routeKey = `${pathname}?${searchParams.toString()}`;
  const [visible, setVisible] = useState(false);
  const safetyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setVisible(false);
    if (safetyTimer.current) clearTimeout(safetyTimer.current);

    function beginNavigation(destination: URL) {
      const current = `${window.location.pathname}${window.location.search}`;
      const next = `${destination.pathname}${destination.search}`;
      if (destination.origin !== window.location.origin || current === next) return;

      if (safetyTimer.current) clearTimeout(safetyTimer.current);
      setVisible(true);
      safetyTimer.current = setTimeout(() => setVisible(false), 12000);
    }

    function handleClick(event: MouseEvent) {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (!(event.target instanceof Element)) return;
      const anchor = event.target.closest("a[href]");
      if (!(anchor instanceof HTMLAnchorElement) || anchor.target === "_blank" || anchor.hasAttribute("download")) return;
      beginNavigation(new URL(anchor.href, window.location.href));
    }

    function handleSubmit(event: SubmitEvent) {
      if (!(event.target instanceof HTMLFormElement) || event.target.method.toLowerCase() !== "get") return;
      const form = event.target;
      const destination = new URL(form.action, window.location.href);
      new FormData(form).forEach((value, key) => {
        if (typeof value === "string") destination.searchParams.set(key, value);
      });
      beginNavigation(destination);
    }

    document.addEventListener("click", handleClick);
    document.addEventListener("submit", handleSubmit);
    return () => {
      document.removeEventListener("click", handleClick);
      document.removeEventListener("submit", handleSubmit);
      if (safetyTimer.current) clearTimeout(safetyTimer.current);
    };
  }, [routeKey]);

  if (!visible) return null;

  return <div className="fixed inset-0 z-[200] grid place-items-center bg-zinc-950/20 px-4 backdrop-blur-[2px]" role="status" aria-live="polite">
    <div className="flex min-w-52 flex-col items-center rounded-2xl border border-white/80 bg-white/95 px-8 py-7 text-center shadow-2xl shadow-zinc-950/15 backdrop-blur-xl">
      <span className="grid h-12 w-12 place-items-center rounded-full bg-emerald-50 text-emerald-700">
        <LoaderCircle aria-hidden="true" className="animate-spin" size={27} strokeWidth={2.2} />
      </span>
      <span className="mt-4 text-sm font-semibold text-zinc-900">Memuat halaman</span>
      <span className="mt-1 text-xs text-zinc-500">Sebentar, ya...</span>
    </div>
  </div>;
}
