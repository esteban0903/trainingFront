"use client";

import { useState } from "react";
import { Check, Copy, MessageCircle, Share2, X } from "lucide-react";
import { Spinner } from "@/components/ui";
import { useBackToClose } from "@/lib/useBackClose";

/** Preview of a WhatsApp-formatted text with Copy / Share / WhatsApp buttons. */
export function ShareTextSheet({ title, text, loading, error, onClose }: {
  title: string;
  text: string | null;
  loading?: boolean;
  error?: string | null;
  onClose: () => void;
}) {
  useBackToClose(true, onClose);
  const [copied, setCopied] = useState(false);
  const canShare = typeof navigator !== "undefined" && !!navigator.share;

  const copy = async () => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="pb-safe fixed inset-0 z-[60] flex animate-fadeIn items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center" onClick={onClose}>
      <div className="flex max-h-[92vh] w-full animate-slideUp flex-col rounded-t-3xl border border-emerald-500/25 bg-surface shadow-2xl sm:max-w-lg sm:rounded-2xl"
           onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3.5">
          <span className="flex items-center gap-2 text-sm font-bold text-white">
            <MessageCircle className="h-4 w-4 text-emerald-300" /> {title}
          </span>
          <button type="button" onClick={onClose} className="rounded-xl p-2 text-gray-400 hover:bg-white/10" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          {loading ? (
            <p className="flex items-center gap-2 text-sm text-gray-400"><Spinner /> Building the summary…</p>
          ) : error ? (
            <p className="text-sm text-rose-300">{error}</p>
          ) : (
            <pre className="whitespace-pre-wrap break-words rounded-xl bg-[#0b141a] p-3 font-sans text-[13px] leading-relaxed text-[#e9edef]">{text}</pre>
          )}
        </div>
        <div className="flex gap-2 border-t border-line p-3">
          <button type="button" onClick={copy} disabled={!text} className="btn-secondary flex-1">
            {copied ? <Check className="h-4 w-4 text-emerald-300" /> : <Copy className="h-4 w-4" />}
            {copied ? "Copied" : "Copy"}
          </button>
          {canShare ? (
            <button type="button" disabled={!text} className="btn-primary flex-1" onClick={() => text && navigator.share({ text }).catch(() => undefined)}>
              <Share2 className="h-4 w-4" /> Share
            </button>
          ) : (
            <a className="btn-primary flex-1 text-center" target="_blank" rel="noreferrer"
               href={text ? `https://wa.me/?text=${encodeURIComponent(text)}` : undefined}>
              <MessageCircle className="h-4 w-4" /> WhatsApp
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
