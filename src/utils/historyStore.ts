import type { ScanHistoryEntry } from "../types";

const STORAGE_KEY = "vibeshield_scan_history_v1";
const MAX_ENTRIES = 30;

export function loadScanHistory(): ScanHistoryEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is ScanHistoryEntry =>
        Boolean(item && typeof item.id === "string" && item.audit && typeof item.code === "string")
    );
  } catch {
    return [];
  }
}

export function saveScanToHistory(entry: ScanHistoryEntry): ScanHistoryEntry[] {
  const existing = loadScanHistory();
  const next = [entry, ...existing.filter((item) => item.id !== entry.id)].slice(0, MAX_ENTRIES);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors gracefully
  }
  return next;
}

export function deleteScanFromHistory(id: string): ScanHistoryEntry[] {
  const next = loadScanHistory().filter((item) => item.id !== id);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function clearScanHistory(): ScanHistoryEntry[] {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
  return [];
}
