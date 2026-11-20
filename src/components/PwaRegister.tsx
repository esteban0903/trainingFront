"use client";

import { useEffect, useState } from "react";
import { WifiOff } from "lucide-react";

/** Registers the service worker (production only) and shows a quiet banner while offline. */
export default function PwaRegister() {
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    // Android app (WebView): if the real inset isn't reported, leave room for the 3-button bar.
    try {
      const probe = document.createElement("div");
      probe.style.cssText = "position:fixed;bottom:0;height:0;padding-bottom:env(safe-area-inset-bottom,0px);visibility:hidden";
      document.body.appendChild(probe);
      const inset = parseFloat(getComputedStyle(probe).paddingBottom) || 0;
      probe.remove();
      const ua = navigator.userAgent || "";
      const androidApp = /Android/.test(ua) && (/; wv\)/.test(ua) || !!(window as unknown as { Capacitor?: unknown }).Capacitor);
      if (inset < 1 && androidApp) document.documentElement.style.setProperty("--safe-bottom", "48px");
    } catch {}
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
    const update = () => setOffline(!navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  if (!offline) return null;
  return (
    <div
      role="status"
      className="fixed inset-x-0 top-0 z-[80] flex items-center justify-center gap-2 bg-amber-500/90 px-3 py-1.5 text-xs font-semibold text-black backdrop-blur"
    >
      <WifiOff className="h-3.5 w-3.5" /> You&apos;re offline — showing the last saved data
    </div>
  );
}
