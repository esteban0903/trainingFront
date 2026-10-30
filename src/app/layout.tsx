import "./globals.css";
import Link from "next/link";
import { Inter } from "next/font/google";
import { Activity } from "lucide-react";
import { OwnerPairing } from "@/components/OwnerAccess";
import { DesktopNav, MobileNav } from "@/components/AppNav";
import PwaRegister from "@/components/PwaRegister";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

export const metadata = {
  title: "Training | Gym & Running",
  description: "Personal training log synced from Garmin: gym progression, running and weekly planning.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icons/icon-192.png", apple: "/icons/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "Training", statusBarStyle: "black-translucent" as const },
};

export const viewport = {
  themeColor: "#090B10",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover" as const,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`dark ${inter.variable}`}>
      <body className="flex min-h-screen flex-col bg-canvas font-sans text-gray-100">
        <OwnerPairing />
        <PwaRegister />

        <header className="sticky top-0 z-50 border-b border-line bg-canvas-2/70 backdrop-blur-xl">
          <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <Link href="/today" className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-500 text-black">
                <Activity className="h-4 w-4" strokeWidth={2.5} />
              </span>
              <span className="text-base font-semibold tracking-tight text-white">Training</span>
            </Link>
            <DesktopNav />
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-28 pt-6 sm:px-6 sm:pt-8 md:pb-10 lg:px-8">{children}</main>

        <MobileNav />
      </body>
    </html>
  );
}
