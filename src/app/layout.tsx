import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { PROFILE_DESCRIPTION, PROFILE_TITLE, SITE_URL } from "@/lib/site-metadata";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: PROFILE_TITLE,
    template: "%s | Simeon Akinrinola",
  },
  description: PROFILE_DESCRIPTION,
  authors: [{ name: "Simeon Akinrinola", url: SITE_URL }],
  creator: "Simeon Akinrinola",
  publisher: "Simeon Akinrinola",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
