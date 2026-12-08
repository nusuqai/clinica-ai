"use client";

import { useEffect, useSyncExternalStore } from "react";

// The clinics a platform admin opened most recently, kept in localStorage and
// listed in the sidebar — work on the console hops between a handful of
// clinics, and this turns "find it in the table again" into one click.

export interface RecentClinic {
  id: string;
  name: string;
  logoUrl: string | null;
}

const KEY = "platform:recent-clinics";
const EVENT = "platform:recent-clinics";
const MAX = 5;

function read(): RecentClinic[] {
  try {
    const raw = localStorage.getItem(KEY);
    const list = raw ? (JSON.parse(raw) as RecentClinic[]) : [];
    return Array.isArray(list) ? list.slice(0, MAX) : [];
  } catch {
    return [];
  }
}

// useSyncExternalStore needs a stable snapshot: re-read only when it changed.
let cachedRaw: string | null = null;
let cached: RecentClinic[] = [];
function snapshot(): RecentClinic[] {
  const raw = typeof window === "undefined" ? null : localStorage.getItem(KEY);
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cached = read();
  }
  return cached;
}
const EMPTY: RecentClinic[] = [];

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function useRecentClinics(): RecentClinic[] {
  return useSyncExternalStore(subscribe, snapshot, () => EMPTY);
}

/** Moves `clinic` to the top of the list (rendered by the clinic page). */
export function RememberClinic({ clinic }: { clinic: RecentClinic }) {
  const { id, name, logoUrl } = clinic;
  useEffect(() => {
    const next = [{ id, name, logoUrl }, ...read().filter((c) => c.id !== id)].slice(0, MAX);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
      window.dispatchEvent(new Event(EVENT));
    } catch {
      // Storage full or disabled — the list is a convenience, not state.
    }
  }, [id, name, logoUrl]);
  return null;
}
