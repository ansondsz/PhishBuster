import type { Metadata, Viewport } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "PhishBuster · Machine-Learning URL Scanner", description: "Check a link before you trust it. Analyze URLs using machine-learning signals with PhishBuster." };
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#020b1b" };
export default function RootLayout({ children }: { children: React.ReactNode }) { return <html lang="en"><body>{children}</body></html>; }
