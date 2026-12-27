import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { Providers } from "@/components/providers";
import { isAuthConfigured } from "@/lib/auth";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: "WacaLaku — Analitik Transaksi & Bundling Kafe",
  description:
    "Ubah CSV kasir menjadi strategi bundling dan pola jam sibuk secara lokal di browser.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const authEnabled = isAuthConfigured();

  return (
    <html lang="id" className={plusJakarta.variable}>
      <body className="font-sans">
        <Providers authEnabled={authEnabled}>{children}</Providers>
      </body>
    </html>
  );
}
