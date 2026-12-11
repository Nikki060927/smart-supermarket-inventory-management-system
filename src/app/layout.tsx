import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FreshMart Supermarket — Smart Inventory & POS System",
  description:
    "User-friendly supermarket inventory, barcode POS billing, demand forecasting, and smart reorder management system.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900">
        {children}
      </body>
    </html>
  );
}
