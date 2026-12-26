import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Jeevan — Life Companion for Parents",
  description: "Daily voice check-in, medicine safety, food & sugar check, physio and family alerts for parents. Built for the Longevity track.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
