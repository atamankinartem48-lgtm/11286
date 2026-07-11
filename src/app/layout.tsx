import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster as Sonner } from "@/components/ui/sonner";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "TVWave — Платформа каналов",
  description:
    "Создай аккаунт — получи персональный канал автоматически. Настраивай, публикуй и открывай новые каналы в ленте.",
  keywords: ["каналы", "TVWave", "Next.js", "Prisma", "сообщество"],
  authors: [{ name: "TVWave" }],
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/icon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icon-16.png", sizes: "16x16", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    title: "TVWave — Платформа каналов",
    description:
      "Создай аккаунт — получи персональный канал автоматически. Настраивай, публикуй и открывай новые каналы в ленте.",
    images: [{ url: "/og-image.png", width: 1200, height: 630, alt: "TVWave" }],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "TVWave — Платформа каналов",
    description: "Создай аккаунт — получи персональный канал автоматически.",
    images: ["/og-image.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        {children}
        <Sonner position="top-right" richColors closeButton />
      </body>
    </html>
  );
}
