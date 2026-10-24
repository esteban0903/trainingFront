"use client";

import { useEffect, useState } from "react";
import { Check, Copy, KeyRound, Link2, Loader2, LogOut, ShieldAlert, ShieldCheck } from "lucide-react";
import { checkOwner, getOwnerToken, setOwnerToken, useOwner } from "@/lib/owner";

/** Settings card: link this device once (key or pairing link) so it can edit forever. */
export function OwnerAccessCard() {
  const { loading, protected: isProtected, owner } = useOwner();
  const [key, setKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const link = async () => {
    const token = key.trim();
    if (!token) return;
    setBusy(true);
    setError(null);
    const res = await checkOwner(token);
    setBusy(false);
    if (res.protected && res.owner) {
      setOwnerToken(token);
      setKey("");
    } else {
      setError("That key is not correct.");
    }
  };

  const copyPairingLink = async () => {
    const token = getOwnerToken();
    if (!token) return;
    const url = `${window.location.origin}/settings#pair=${encodeURIComponent(token)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt("Copy this link and open it once on your other device:", url);
    }
  };

  return (
    <div className="bg-[#12151D] rounded-3xl p-5 sm:p-6 border border-white/10 space-y-3">
      <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
        <KeyRound className="w-5 h-5 text-cyan-400" />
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
          <p className="text-[10px] text-gray-500">
            The link contains your key: open it once on your phone or computer and don&apos;t share it.
          </p>
        </>
      ) : (
        <>
          <p className="text-xs text-gray-400">
            Read-only on this device. If this is your phone or computer, enter your owner key once (or open the pairing
            link) and it will be remembered.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              link();
            }}
            className="flex gap-2"
          >
            <input
              type="password"
              value={key}
              onChange={(e) => setKey(e.target.value)}
              placeholder="Owner key"
              autoComplete="current-password"
              className="input"
            />
            <button
              type="submit"
              disabled={busy || !key.trim()}
              className="shrink-0 inline-flex items-center gap-1.5 px-3 rounded-xl bg-cyan-500 text-black text-xs font-black disabled:opacity-60"
            >
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Link2 className="w-4 h-4" />}
              Link device
            </button>
          </form>
          {error && <p className="text-xs text-rose-300">{error}</p>}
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
    <div className="fixed bottom-24 md:bottom-6 left-1/2 -translate-x-1/2 z-[70] px-4 py-2.5 rounded-xl bg-[#12151D] border border-cyan-500/40 text-xs font-bold text-cyan-200 shadow-xl">
      {msg}
    </div>
  );
}
