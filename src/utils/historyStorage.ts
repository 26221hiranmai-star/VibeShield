import type { ScanHistoryEntry } from "../types";

const STORAGE_KEY = "vibeshield_scan_history_v1";
const MAX_HISTORY_ENTRIES = 25;

export function loadScanHistory(): ScanHistoryEntry[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is ScanHistoryEntry =>
        Boolean(item) &&
        typeof item === "object" &&
        typeof (item as ScanHistoryEntry).id === "string" &&
        typeof (item as ScanHistoryEntry).timestamp === "string" &&
        typeof (item as ScanHistoryEntry).code === "string" &&
        Boolean((item as ScanHistoryEntry).audit)
    );
  } catch {
    return [];
  }
}

export function saveScanToHistory(entry: ScanHistoryEntry): ScanHistoryEntry[] {
  const existing = loadScanHistory();
  const updated = [entry, ...existing.filter((item) => item.id !== entry.id)].slice(
    0,
    MAX_HISTORY_ENTRIES
  );
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors gracefully
  }
  return updated;
}

export function deleteHistoryEntry(id: string): ScanHistoryEntry[] {
  const existing = loadScanHistory();
  const updated = existing.filter((item) => item.id !== id);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage errors
  }
  return updated;
}

export function clearScanHistory(): ScanHistoryEntry[] {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
  return [];
}
