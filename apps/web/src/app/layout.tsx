import type { Metadata } from "next";
import { Inter, VT323 } from "next/font/google";
import { urls } from "@/lib/endpoints";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const vt323 = VT323({
  variable: "--font-vt323",
  weight: "400",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Agora | Where ideas fight",
  description:
    "Agora is a live AI debate arena. Pick two fighters, set a topic, and watch a structured argument unfold.",
  metadataBase: new URL(urls.web),
  alternates: { canonical: "/" },
  openGraph: {
    title: "Agora | Where ideas fight",
    description:
      "A live AI debate arena with structured turns, personas, and a verdict.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Agora | Where ideas fight",
    description:
      "A live AI debate arena with structured turns, personas, and a verdict.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${vt323.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
