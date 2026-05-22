import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "RegexAI",
  description: "AI Regex Builder - Powered by Xiaomi MiMo V2.5",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body style={{ margin: 0 }}>{children}</body>
    </html>
  );
}
