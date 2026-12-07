"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { Eye, EyeOff } from "lucide-react";

const PrivacyContext = createContext(false);

export function FinancialPrivacy({ children }: { children: React.ReactNode }) {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    setHidden(localStorage.getItem("ruangsado.hide-financial-amounts") === "true");
  }, []);

  function toggle() {
    setHidden((current) => {
      localStorage.setItem("ruangsado.hide-financial-amounts", String(!current));
      return !current;
    });
  }

  return (
    <PrivacyContext.Provider value={hidden}>
      {children}
      <button
        type="button"
        onClick={toggle}
        aria-label={hidden ? "Tampilkan nominal keuangan" : "Samarkan nominal keuangan"}
        title={hidden ? "Tampilkan nominal keuangan" : "Samarkan nominal keuangan"}
        className="fixed bottom-4 right-4 z-50 flex items-center gap-2 rounded-full bg-zinc-900 px-3 py-3 text-sm font-medium text-white shadow-lg transition hover:bg-zinc-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 sm:bottom-5 sm:right-5 sm:px-4"
      >
        {hidden ? <Eye size={17} /> : <EyeOff size={17} />}
        <span className="hidden sm:inline">{hidden ? "Tampilkan nominal" : "Samarkan nominal"}</span>
      </button>
    </PrivacyContext.Provider>
  );
}

export function FinancialAmount({ value }: { value: string }) {
  const hidden = useContext(PrivacyContext);
  return <>{hidden ? "••••••" : value}</>;
}
