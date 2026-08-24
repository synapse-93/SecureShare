import { useState } from "react";
import type { SecurityRecipe } from "@secureshare/shared";

export const STORAGE_KEY = "veil_history";
const MAX_ENTRIES = 50;

/**
 * A single capsule entry in local creator history.
 *
 * SECURITY — intentionally excludes all sensitive fields.
 * NEVER store: plaintext · password · DEK · KEK · fragment · decryption key.
 */
export type HistoryEntry = {
  id: string;
  recipe: SecurityRecipe;
  createdAt: string;
  expiresAt: string;
  maxViews: number;
  requiresPassword: boolean;
  burnAfterRead: boolean;
};

export function readStorage(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as HistoryEntry[]) : [];
  } catch {
    return [];
  }
}

export function writeStorage(entries: HistoryEntry[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  } catch {
    /* quota exceeded or unavailable */
  }
}

export function clearStorage(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* storage unavailable */
  }
}

export function useHistory() {
  const [entries, setEntries] = useState<HistoryEntry[]>(readStorage);

  function addEntry(entry: HistoryEntry): void {
    setEntries((prev) => {
      const updated = [entry, ...prev].slice(0, MAX_ENTRIES);
      writeStorage(updated);
      return updated;
    });
  }

  function clearHistory(): void {
    setEntries([]);
    clearStorage();
  }

  return { entries, addEntry, clearHistory };
}
