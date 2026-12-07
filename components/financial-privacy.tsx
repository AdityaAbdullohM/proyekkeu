"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";

const PrivacyContext = createContext({ hidden: false, toggle: () => {} });

export function FinancialPrivacy({ children }: { children: React.ReactNode }) {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    setHidden(localStorage.getItem("ruangsado.hide-financial-amounts") === "true");
  }, []);

  function toggle() {
    setHidden((current) => {
      const next = !current;
      localStorage.setItem("ruangsado.hide-financial-amounts", String(next));
      return next;
    });
  }

  return (
    <PrivacyContext.Provider value={{ hidden, toggle }}>
      {children}
    </PrivacyContext.Provider>
  );
}

export function FinancialPrivacyToggle() {
  const { hidden, toggle } = useContext(PrivacyContext);

  return (
    <Button
      variant="outline"
      type="button"
      onClick={toggle}
      aria-label={hidden ? "Tampilkan nominal keuangan" : "Samarkan nominal keuangan"}
      title={hidden ? "Tampilkan nominal keuangan" : "Samarkan nominal keuangan"}
      className="h-auto rounded-full border-white/30 bg-white/10 px-3 py-2 text-white shadow-sm backdrop-blur hover:bg-white/20 hover:text-white focus-visible:ring-white focus-visible:ring-offset-emerald-700"
    >
      {hidden ? <Eye size={17} /> : <EyeOff size={17} />}
      <span className="hidden sm:inline">{hidden ? "Tampilkan nominal" : "Samarkan nominal"}</span>
    </Button>
  );
}

export function FinancialAmount({ value }: { value: string }) {
  const { hidden } = useContext(PrivacyContext);
  return <>{hidden ? "••••••" : value}</>;
}
