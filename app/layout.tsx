import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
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
  metadataBase: new URL("https://shopveracity.vercel.app"),

  title: "ShopVeracity | Discover More. Shop Better.",

  description:
    "Discover great products and exciting deals from trusted online marketplaces with ShopVeracity.",

  openGraph: {
    title: "ShopVeracity | Discover More. Shop Better.",
    description:
      "Explore amazing products, compare deals and discover trusted online marketplaces.",
    url: "https://shopveracity.vercel.app",
    siteName: "ShopVeracity",
    type: "website",
    locale: "en_GH",
  },

  twitter: {
    card: "summary_large_image",
    title: "ShopVeracity | Discover More. Shop Better.",
    description:
      "Discover great products and better deals with ShopVeracity.",
  },
};

export default function RootLayout({
  children,
}: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {children}
      </body>
    </html>
  );
}