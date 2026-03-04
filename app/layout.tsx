import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Project Timeline – Matic",
  description: "Interactive Gantt chart synced with Linear",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
