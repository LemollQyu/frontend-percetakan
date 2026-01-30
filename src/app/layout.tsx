import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Percetakan",
  description: "Frontend percetakan",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="min-h-screen font-monterat-tipis">{children}</body>
    </html>
  );
}
