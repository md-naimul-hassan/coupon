"use client";

import { useCallback, useSyncExternalStore } from "react";

const KEY = "couponcode:recent-searches";
const MAX = 5;
const EMPTY: string[] = [];
const listeners = new Set<() => void>();
let snapshot: string[] | null = null;

function read(): string[] {
  if (snapshot) return snapshot;
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    snapshot = Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string").slice(0, MAX) : [];
  } catch {
    snapshot = [];
  }
  return snapshot;
}

function write(next: string[]) {
  snapshot = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Storage may be unavailable (private mode); keep the in-memory copy.
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Recent queries kept in this browser only. Safe when storage is blocked. */
export function useRecentSearches() {
  const recent = useSyncExternalStore(subscribe, read, () => EMPTY);
  const remember = useCallback((q: string) => {
    const query = q.trim();
    if (!query) return;
    const current = read();
    write([query, ...current.filter((x) => x.toLowerCase() !== query.toLowerCase())].slice(0, MAX));
  }, []);
  const clear = useCallback(() => write([]), []);
  return { recent, remember, clear };
}
