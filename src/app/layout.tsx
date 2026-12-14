import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import AdminRouteNotice from "@/components/routes/AdminRouteNotice";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: {
    default: "建德筆記 CanyonNote",
    template: "%s | 建德筆記 CanyonNote",
  },
  description: "溯溪與溪降探訪紀錄。瀏覽個人 GPX 軌跡、地形與影像，查看歷次行程紀錄。",
  metadataBase: new URL("https://canyonnote.com"),
  openGraph: {
    type: "website",
    url: "https://canyonnote.com",
    siteName: "建德筆記 CanyonNote",
    title: "建德筆記 CanyonNote",
    description: "溯溪與溪降探訪紀錄。瀏覽個人 GPX 軌跡、地形與影像，查看歷次行程紀錄。",
    locale: "zh_TW",
    images: [
      {
        url: "/og-image.svg",
        width: 1200,
        height: 630,
        alt: "建德筆記 CanyonNote — 溯溪與溪降探訪紀錄",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "建德筆記 CanyonNote",
    description: "溯溪與溪降探訪紀錄。瀏覽個人 GPX 軌跡、地形與影像，查看歷次行程紀錄。",
    images: ["/og-image.svg"],
  },
  icons: {
    icon: "/favicon.ico",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="zh-TW"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#F6F4EE] text-[#1F2A1F]">{children}<AdminRouteNotice /></body>
    </html>
  );
}
