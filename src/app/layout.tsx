import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Nexus LLM Workbench — Multi-Model Streaming Studio & Arena",
  description:
    "Open-source Next.js 15 + React 19 multi-provider AI chat workbench featuring true SSE streaming, side-by-side Model Arena, prompt presets, and live token/cost telemetry.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="antialiased selection:bg-cyan-500/30 selection:text-cyan-100">
        {children}
      </body>
    </html>
  );
}
