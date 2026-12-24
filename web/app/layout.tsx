import "@fontsource-variable/geist";
import "@fontsource/instrument-serif";
import "@fontsource-variable/noto-sans-devanagari";
import type { Metadata, Viewport } from "next";
import { Shell } from "@/components/shell";
import "./globals.css";

export const metadata: Metadata = { title: "SetuFamily", description: "Maa ki baat, chat mein khoye nahi." };
export const viewport: Viewport = { themeColor: "#151a2d", viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body><Shell>{children}</Shell></body>
    </html>
  );
}
