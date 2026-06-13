import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CryptoExchange — Secure Digital Asset Trading",
  description:
    "Trade cryptocurrencies securely with institutional-grade security, real-time market data, and lightning-fast execution.",
  keywords: ["crypto", "exchange", "bitcoin", "trading", "blockchain"],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
