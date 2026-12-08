import type { Metadata, Viewport } from "next";
import { Quicksand } from "next/font/google";
import type { ReactNode } from "react";

import { Providers } from "@/components/shared/Providers";

import "./globals.css";

const quicksand = Quicksand({ subsets: ["latin"], variable: "--font-quicksand", display: "swap" });

export const metadata: Metadata = {
  title: "QR Bites — Table QR Menu & Kitchen Orders",
  description:
    "Diners scan a table QR code, browse the menu, and order straight to the kitchen. Live kitchen board, admin menu management, and printable table QR codes.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/icons/icon-192.png",
    apple: "/icons/icon-192.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // without this, env(safe-area-inset-bottom) is 0 on iPhones
  viewportFit: "cover",
  themeColor: "#C293F1",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={quicksand.variable}>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
