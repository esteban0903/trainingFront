"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, Copy, KeyRound, Loader2, LogOut, ShieldAlert, ShieldCheck, X } from "lucide-react";
import { checkOwner, getOwnerToken, setOwnerToken, useOwner } from "@/lib/owner";

/** Settings card: shows whether this device can edit; linked devices can copy the pairing link for another one. */
export function OwnerAccessCard() {
  const { loading, protected: isProtected, owner } = useOwner();
  const [copied, setCopied] = useState(false);
  const [key, setKey] = useState("");
  const [keyMsg, setKeyMsg] = useState<string | null>(null);

  /** Link this device by pasting the key (needed in the Android app, which has no address bar). */
  const linkWithKey = async () => {
    const token = key.trim();
    if (!token) return;
    const res = await checkOwner(token);
    if (res.protected && res.owner) {
      setOwnerToken(token);
      setKey("");
      setKeyMsg(null);
    } else {
      setKeyMsg("That key is not valid.");
    }
  };

  const copyPairingLink = async () => {
    const token = getOwnerToken();
    if (!token) return;
    const url = `${window.location.origin}/#pair=${encodeURIComponent(token)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt("Copy this link and open it once on your other device:", url);
    }
  };

  return (
    <div className="card space-y-3 p-5 sm:p-6">
      <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
        <KeyRound className="w-5 h-5 text-sky-400" />
        Owner access
      </h2>

      {loading ? (
        <Loader2 className="w-4 h-4 animate-spin text-gray-400" />
      ) : !isProtected ? (
        <p className="text-xs text-amber-300 flex items-start gap-2">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          Protection is off: anyone with the link can make changes. Set ADMIN_TOKEN (and CRON_SECRET) on the backend to
          make the app read-only for visitors.
        </p>
      ) : owner ? (
        <>
          <p className="text-xs text-emerald-300 flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            This device is linked: it can sync and edit. It stays linked until you unlink it. Visitors can only look.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={copyPairingLink}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-gray-200"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? "Link copied" : "Copy link for another device"}
            </button>
            <button
              onClick={() => setOwnerToken(null)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs font-bold text-rose-300"
            >
              <LogOut className="w-3.5 h-3.5" /> Unlink this device
            </button>
          </div>
          <p className="text-xs text-gray-400">
            The link contains your key: open it once on your phone or computer and don&apos;t share it.
          </p>
        </>
      ) : (
        <>
          <p className="text-xs text-gray-400">
            Read-only on this device. Open your pairing link on it once, or paste your key below: it will be remembered.
          </p>
          <div className="flex gap-2">
            <input
              type="password"
              value={key}
              onChange={(e) => setKey(e.target.value)}
              placeholder="Owner key"
              autoComplete="off"
              className="input flex-1"
            />
            <button
              onClick={linkWithKey}
              className="px-3 py-2 rounded-xl bg-sky-500 text-black text-xs font-bold disabled:opacity-50"
              disabled={!key.trim()}
            >
              Link
            </button>
          </div>
          {keyMsg && <p className="text-xs text-rose-300">{keyMsg}</p>}
        </>
      )}
    </div>
  );
}

/**
 * Mounted once in the layout: opening <app>/settings#pair=<key> links the device
 * without typing anything. The key is in the #fragment, so it never reaches a server log.
 */
export function OwnerPairing() {
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    const m = window.location.hash.match(/pair=([^&]+)/);
    if (!m) return;
    const token = decodeURIComponent(m[1]);
    window.history.replaceState(null, "", window.location.pathname + window.location.search);
    checkOwner(token).then((res) => {
      if (res.protected && res.owner) {
        setOwnerToken(token);
        setMsg("This device is now linked: you can edit from here.");
      } else {
        setMsg("That pairing link is not valid anymore.");
      }
      setTimeout(() => setMsg(null), 5000);
    });
  }, []);

  if (!msg) return null;
  return (
    <div className="fixed bottom-24 md:bottom-6 left-1/2 -translate-x-1/2 z-[70] px-4 py-2.5 rounded-xl bg-surface border border-sky-500/40 text-xs font-bold text-sky-200 shadow-xl">
      {msg}
    </div>
  );
}

/** Renders its children only on linked devices (or when protection is off). */
export function OwnerOnly({ children }: { children: React.ReactNode }) {
  const { owner } = useOwner();
  return owner ? <>{children}</> : null;
}

const WELCOME_HIDDEN_KEY = "visitor_welcome_hidden";

/** Shown on the home page to visitors only: what this app is and where to look. */
export function VisitorWelcome() {
  const { loading, protected: isProtected, owner } = useOwner();
  const [hidden, setHidden] = useState(true);

  useEffect(() => {
    try {
      setHidden(window.sessionStorage.getItem(WELCOME_HIDDEN_KEY) === "1");
    } catch {
      setHidden(false);
    }
  }, []);

  if (loading || !isProtected || owner || hidden) return null;

  const close = () => {
    setHidden(true);
    try {
      window.sessionStorage.setItem(WELCOME_HIDDEN_KEY, "1");
    } catch {}
  };

  const links = [
    { href: "/today", label: "✨ Today's plan" },
    { href: "/exercises", label: "🏋️ Exercises & progress" },
    { href: "/running", label: "🏃 Running" },
  ];

  return (
    <div className="relative overflow-hidden rounded-2xl border border-sky-500/30 bg-gradient-to-br from-sky-950/60 via-surface to-surface p-5 sm:p-6">
      <button
        onClick={close}
        className="absolute top-3 right-3 p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10"
        aria-label="Close welcome message"
      >
        <X className="w-4 h-4" />
      </button>
      <span className="text-xs font-bold uppercase tracking-wider text-sky-300">Welcome 👋</span>
      <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-white">Esteban Training</h1>
      <p className="mt-2 max-w-2xl text-sm text-gray-300 leading-relaxed">
        This is Esteban&apos;s training log, synced automatically from his Garmin watch. Here you&apos;ll find every gym
        day and run, the loads and reps of each exercise, how they&apos;ve progressed over time and what&apos;s coming
        next.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        {links.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className="px-3 py-1.5 rounded-xl bg-white/5 border border-line-strong text-xs font-bold text-gray-200 hover:border-sky-400/50 hover:text-white"
          >
            {l.label}
          </Link>
        ))}
      </div>
    </div>
  );
}
