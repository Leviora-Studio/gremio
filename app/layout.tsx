// SPDX-License-Identifier: AGPL-3.0-only
// Copyright (C) 2026 Leviora Studio

import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AppLiveRefresh } from "@/components/AppLiveRefresh";
import { ServiceWorkerRegister } from "@/components/ServiceWorkerRegister";
import { Toaster } from "@/components/ui/Toaster";

export const metadata: Metadata = {
  title: "Gremio",
  description: "Anträge in Gremien einreichen und verwalten",
  applicationName: "Gremio",
  // Standalone-Verhalten auf iOS (Android nutzt das Web-App-Manifest).
  appleWebApp: { capable: true, statusBarStyle: "default", title: "Gremio" },
};

export const viewport: Viewport = {
  themeColor: "#1d4ed8",
  width: "device-width",
  initialScale: 1,
  // Zoom auf Touch-Geräten komplett sperren: verhindert den iOS-Auto-Zoom beim
  // Fokussieren von Feldern UND manuelles Pinch-Zoom — damit niemand die untere
  // Tab-Navigation der installierten App wegzoomen kann. In der Standalone-PWA
  // wird das respektiert. Desktop-Browser-Zoom (Strg +/−) bleibt unberührt.
  maximumScale: 1,
  userScalable: false,
  // Bildschirmtastatur verkleinert nur den SICHTBAREN Viewport, nicht das
  // Layout. So bleibt `window.innerHeight` konstant (die VisualViewport-
  // Erkennung in BottomNav greift damit auch auf Android zuverlässig) und die
  // feste Tab-Leiste wird nicht über die Tastatur nach oben geschoben.
  interactiveWidget: "resizes-visual",
  // Damit env(safe-area-inset-*) auf Geräten mit Notch/Home-Indikator greift
  // (untere Tab-Leiste). Auf Desktop ohne Wirkung.
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="de">
      <body>
        {children}
        <AppLiveRefresh />
        <ServiceWorkerRegister />
        <Toaster />
      </body>
    </html>
  );
}
