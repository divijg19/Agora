import type { Metadata } from "next";
import { Inter, VT323 } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
});

const vt323 = VT323({
  variable: "--font-mono",
  weight: "400",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Agora | Where ideas fight",
  description:
    "Agora is a live AI debate arena. Pick two fighters, set a topic, and watch a structured argument unfold.",
  metadataBase: new URL("https://agora-web.vercel.app"),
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
