import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import "./globals.css";
import { PwaRuntime } from "@/components/pwa/pwa-runtime";

export const metadata: Metadata = {
  title: "Ponele Tick",
  description: "Organizá tu día, tus planes y tus tareas.",
  icons: {icon:"/icons/icon-192.png",apple:"/icons/icon-192.png"},
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#10121d" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es" className={`dark ${GeistSans.variable}`}>
      <body className="min-h-dvh bg-background font-sans text-foreground antialiased">
        <PwaRuntime/>
        {children}
      </body>
    </html>
  );
}
