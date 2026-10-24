/**
 * Owner access
 * ------------
 * Anyone with the link can look at the app; only the owner can change things.
 * The owner's key (ADMIN_TOKEN on the backend) is typed once in Settings and kept
 * in this browser; api.ts sends it on every request that changes data.
 * The backend is what enforces it: hiding buttons here is only for a clean UI.
 */

import { useCallback, useEffect, useState } from "react";

const STORAGE_KEY = "owner_token";
const CHANGE_EVENT = "owner-token-change";
const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";

export function getOwnerToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setOwnerToken(token: string | null): void {
  if (typeof window === "undefined") return;
  try {
    if (token) window.localStorage.setItem(STORAGE_KEY, token);
    else window.localStorage.removeItem(STORAGE_KEY);
  } catch {}
  cached = null;
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export interface OwnerState {
  loading: boolean;
  /** write protection is configured on the backend */
  protected: boolean;
  /** this browser can make changes */
  owner: boolean;
}

let cached: Promise<OwnerState> | null = null;

export function checkOwner(token: string | null = getOwnerToken()): Promise<OwnerState> {
  return fetch(`${API_BASE}/auth/check`, {
    cache: "no-store",
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  })
    .then(async (res) => {
      if (!res.ok) throw new Error(String(res.status));
      const j = await res.json();
      return { loading: false, protected: !!j.protected, owner: !!j.owner };
    })
    .catch(() => ({ loading: false, protected: false, owner: true })); // older backend: no protection
}

export function useOwner(): OwnerState & { refresh: () => void } {
  const [state, setState] = useState<OwnerState>({ loading: true, protected: false, owner: false });

  const refresh = useCallback(() => {
    if (!cached) cached = checkOwner();
    cached.then(setState);
  }, []);

  useEffect(() => {
    refresh();
    const onChange = () => {
      cached = null;
      refresh();
    };
    window.addEventListener(CHANGE_EVENT, onChange);
    window.addEventListener("storage", onChange);
    return () => {
      window.removeEventListener(CHANGE_EVENT, onChange);
      window.removeEventListener("storage", onChange);
    };
  }, [refresh]);

  return { ...state, refresh };
}
