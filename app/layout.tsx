import type { Metadata } from "next";
import { PageMotion } from "@/components/page-motion";
import "./globals.css";

export const metadata: Metadata = {
  title: "RuangSaldo — Keuangan & Patungan",
  description: "Kelola keuangan pribadi dan patungan grup dengan mudah.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body>
        <PageMotion>{children}</PageMotion>
      </body>
    </html>
  );
}
