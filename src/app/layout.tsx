import "./globals.css";
import Link from "next/link";
import { Activity, Dumbbell, Footprints, Settings, Sparkles } from "lucide-react";
import { OwnerOnly, OwnerPairing } from "@/components/OwnerAccess";

export const metadata = {
  title: "Garmin Training Analytics | Running & Gym",
  description: "Personal dashboard for Garmin Connect workout tracking and progression",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#0A0C10] text-gray-100 flex flex-col">
        <OwnerPairing />
        {/* Navigation Bar */}
        <header className="sticky top-0 z-50 border-b border-white/10 bg-[#0E1118]/80 backdrop-blur-md">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
            {/* Brand Logo */}
            <Link href="/" className="flex items-center gap-3 group">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/20 group-hover:scale-105 transition-transform">
                <Activity className="w-5 h-5 text-white" />
              </div>
              <div>
                <span className="font-bold text-lg tracking-tight bg-gradient-to-r from-white via-gray-200 to-gray-400 bg-clip-text text-transparent">
                  GARMIN CONNECT
                </span>
                <span className="ml-2 text-xs font-semibold px-2 py-0.5 rounded-full bg-cyan-950/80 text-cyan-400 border border-cyan-800/50">
                  Analytics
                </span>
              </div>
            </Link>

            {/* Navigation Links */}
            <nav className="hidden md:flex items-center gap-1">
              <Link
                href="/"
                className="flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium text-gray-300 hover:text-white hover:bg-white/5 transition-colors"
              >
                <Activity className="w-4 h-4 text-cyan-400" />
                <span>Dashboard</span>
              </Link>
              <Link
                href="/today"
                className="flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium text-gray-300 hover:text-white hover:bg-white/5 transition-colors"
              >
                <Sparkles className="w-4 h-4 text-orange-300" />
                <span>Today</span>
              </Link>
              <Link
                href="/exercises"
                className="flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium text-gray-300 hover:text-white hover:bg-white/5 transition-colors"
              >
                <Dumbbell className="w-4 h-4 text-orange-400" />
                <span>Exercises</span>
              </Link>
              <Link
                href="/running"
                className="flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium text-gray-300 hover:text-white hover:bg-white/5 transition-colors"
              >
                <Footprints className="w-4 h-4 text-emerald-400" />
                <span>Running</span>
              </Link>
              <OwnerOnly><Link
                href="/settings"
                className="flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium text-gray-300 hover:text-white hover:bg-white/5 transition-colors"
              >
                <Settings className="w-4 h-4 text-gray-400" />
                <span>Settings</span>
              </Link></OwnerOnly>
            </nav>

            {/* Settings Quick Icon */}
            <div className="flex items-center gap-3">
              <OwnerOnly><Link
                href="/settings"
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium bg-white/5 hover:bg-white/10 text-gray-200 border border-white/10 transition-colors"
                title="Settings"
              >
                <Settings className="w-3.5 h-3.5 text-cyan-400" />
                <span className="hidden sm:inline">Settings</span>
              </Link></OwnerOnly>
            </div>
          </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-24 md:pb-8">
          {children}
        </main>

        {/* Mobile Bottom Navigation Bar */}
        <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-[#0E1118]/95 backdrop-blur-xl border-t border-white/10 px-1 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] flex items-center justify-around shadow-2xl">
          <Link
            href="/"
            className="flex flex-col items-center gap-1 py-1 px-2 rounded-xl text-gray-300 hover:text-cyan-400 transition-colors"
          >
            <Activity className="w-5 h-5 text-cyan-400" />
            <span className="text-[10px] font-semibold">Home</span>
          </Link>
          <Link
            href="/today"
            className="flex flex-col items-center gap-1 py-1 px-2 rounded-xl text-gray-300 hover:text-orange-300 transition-colors"
          >
            <Sparkles className="w-5 h-5 text-orange-300" />
            <span className="text-[10px] font-semibold">Today</span>
          </Link>
          <Link
            href="/exercises"
            className="flex flex-col items-center gap-1 py-1 px-2 rounded-xl text-gray-300 hover:text-orange-400 transition-colors"
          >
            <Dumbbell className="w-5 h-5 text-orange-400" />
            <span className="text-[10px] font-semibold">Exercises</span>
          </Link>
          <Link
            href="/running"
            className="flex flex-col items-center gap-1 py-1 px-2 rounded-xl text-gray-300 hover:text-emerald-400 transition-colors"
          >
            <Footprints className="w-5 h-5 text-emerald-400" />
            <span className="text-[10px] font-semibold">Running</span>
          </Link>
          <OwnerOnly><Link
            href="/settings"
            className="flex flex-col items-center gap-1 py-1 px-2 rounded-xl text-gray-300 hover:text-blue-400 transition-colors"
          >
            <Settings className="w-5 h-5 text-gray-400" />
            <span className="text-[10px] font-semibold">Settings</span>
          </Link></OwnerOnly>
        </nav>

        {/* Footer */}
        <footer className="hidden md:block border-t border-white/5 bg-[#0A0C10] py-6 text-center text-xs text-gray-500">
          <p>Garmin Connect Training Analytics & Progression • Personal Dashboard</p>
        </footer>
      </body>
    </html>
  );
}

