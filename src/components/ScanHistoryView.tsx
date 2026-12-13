import { useMemo, useState } from "react";
import { Clock, Eye, RefreshCw, ShieldCheck, Trash2 } from "lucide-react";
import type { ScanHistoryEntry } from "../types";

interface ScanHistoryViewProps {
  entries: ScanHistoryEntry[];
  onOpenEntry: (entry: ScanHistoryEntry) => void;
  onRescanEntry: (entry: ScanHistoryEntry) => void;
  onDeleteEntry: (id: string) => void;
  onClearHistory: () => void;
  onGoToAuditor: () => void;
}

type HistoryFilter = "all" | "real" | "sample";

function getScoreTone(score: number): string {
  if (score >= 80) return "text-emerald-400";
  if (score >= 50) return "text-amber-400";
  if (score >= 25) return "text-orange-400";
  return "text-red-400";
}

export function ScanHistoryView({
  entries,
  onOpenEntry,
  onRescanEntry,
  onDeleteEntry,
  onClearHistory,
  onGoToAuditor,
}: ScanHistoryViewProps) {
  const [filter, setFilter] = useState<HistoryFilter>("all");
  const [confirmClear, setConfirmClear] = useState(false);

  const filteredEntries = useMemo(() => {
    if (filter === "real") return entries.filter((e) => !e.isSample);
    if (filter === "sample") return entries.filter((e) => e.isSample);
    return entries;
  }, [entries, filter]);

  const realCount = useMemo(() => entries.filter((e) => !e.isSample).length, [entries]);
  const sampleCount = useMemo(() => entries.filter((e) => e.isSample).length, [entries]);

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-bold text-slate-100">Scan History</h1>
          <p className="text-sm text-slate-400">
            Completed security audits saved locally in your browser. Built-in example runs are clearly labeled as Sample Data.
          </p>
        </div>

        {entries.length > 0 && (
          <div className="flex items-center gap-2 shrink-0">
            {confirmClear ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onClearHistory();
                    setConfirmClear(false);
                  }}
                  className="px-3 py-2 text-xs font-semibold text-red-200 bg-red-950/60 border border-red-800 hover:bg-red-900/60 rounded-lg transition-colors cursor-pointer"
                >
                  Confirm Clear All
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="px-3 py-2 text-xs font-medium text-slate-300 bg-[#111827] border border-slate-700 rounded-lg hover:text-white transition-colors cursor-pointer"
                >
                  Cancel
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-300 bg-[#111827] border border-slate-800 hover:border-red-800/70 hover:text-red-300 rounded-lg transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Clear History</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Filter Bar */}
      {entries.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-[#111827] border border-slate-800/90 rounded-lg">
            <button
              type="button"
              onClick={() => setFilter("all")}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors tabular-nums cursor-pointer ${
                filter === "all"
                  ? "bg-slate-800 text-slate-100"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              All ({entries.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter("real")}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors tabular-nums cursor-pointer ${
                filter === "real"
                  ? "bg-slate-800 text-slate-100"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Your Code ({realCount})
            </button>
            <button
              type="button"
              onClick={() => setFilter("sample")}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors tabular-nums cursor-pointer ${
                filter === "sample"
                  ? "bg-slate-800 text-slate-100"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Sample Data ({sampleCount})
            </button>
          </div>
        </div>
      )}

      {/* Empty State */}
      {entries.length === 0 ? (
        <div className="bg-[#111827] border border-slate-800/90 rounded-xl p-8 text-center space-y-4">
          <div className="w-12 h-12 mx-auto rounded-xl bg-slate-800/80 border border-slate-700/80 flex items-center justify-center">
            <Clock className="w-6 h-6 text-slate-400" aria-hidden="true" />
          </div>
          <div className="space-y-1.5 max-w-md mx-auto">
            <h2 className="font-display text-lg font-semibold text-slate-100">
              No previous scans yet
            </h2>
            <p className="text-sm text-slate-400 leading-relaxed">
              Run your first real code scan or test one of the built-in samples in the Auditor. Every completed scan will appear here so you can compare scores or rescan later.
            </p>
          </div>
          <button
            type="button"
            onClick={onGoToAuditor}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-lg transition-colors cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            <span>Open Security Auditor</span>
          </button>
        </div>
      ) : filteredEntries.length === 0 ? (
        <div className="bg-[#111827] border border-slate-800/90 rounded-xl p-6 text-sm text-slate-400 flex items-center justify-between gap-4">
          <span>No scans match this filter.</span>
          <button
            type="button"
            onClick={() => setFilter("all")}
            className="px-3 py-1.5 text-xs font-medium text-emerald-300 bg-[#0B0F19] border border-slate-700 rounded-lg cursor-pointer"
          >
            Show all scans
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredEntries.map((entry) => {
            const vulnCount = entry.audit.vulnerabilities.length;
            const criticalCount = entry.audit.vulnerabilities.filter(
              (v) => v.severity === "Critical"
            ).length;
            const formattedTime = new Date(entry.createdAt).toLocaleString(undefined, {
              month: "short",
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            });

            return (
              <article
                key={entry.id}
                className="bg-[#111827] border border-slate-800/90 rounded-xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-4 min-w-0">
                  <div className="w-16 shrink-0 text-center py-2 px-1 rounded-lg bg-[#0B0F19] border border-slate-800">
                    <div
                      className={`font-display text-lg font-bold tabular-nums leading-none ${getScoreTone(
                        entry.audit.securityScore
                      )}`}
                    >
                      {entry.audit.securityScore}
                    </div>
                    <div className="text-[10px] font-mono text-slate-500 mt-1 tabular-nums">
                      / 100
                    </div>
                  </div>

                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <h2 className="font-display text-sm sm:text-base font-semibold text-slate-100 truncate max-w-full">
                        {entry.filename || "Pasted Snippet"}
                      </h2>
                      {entry.isSample && (
                        <span className="text-xs font-semibold text-amber-300">
                          · Sample Data ({entry.sampleLabel || "Example"})
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-400">
                      <span className="text-slate-300">{entry.audit.detectedLanguage}</span>
                      <span aria-hidden="true" className="text-slate-600">·</span>
                      <span className="tabular-nums">
                        {vulnCount} {vulnCount === 1 ? "issue" : "issues"}
                        {criticalCount > 0 ? ` (${criticalCount} critical)` : ""}
                      </span>
                      <span aria-hidden="true" className="text-slate-600">·</span>
                      <span className="font-mono tabular-nums text-slate-500">
                        {formattedTime}
                      </span>
                    </div>

                    <p className="text-xs text-slate-400 line-clamp-1 pt-0.5">
                      {entry.audit.summary}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0 md:justify-end">
                  <button
                    type="button"
                    onClick={() => onOpenEntry(entry)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-200 bg-[#0B0F19] border border-slate-700/80 hover:border-slate-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>View Report</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onRescanEntry(entry)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Rescan</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeleteEntry(entry.id)}
                    aria-label={`Delete scan ${entry.filename || "Pasted Snippet"}`}
                    className="p-2 text-slate-500 hover:text-red-400 bg-[#0B0F19] border border-slate-800 hover:border-red-900/60 rounded-lg transition-colors shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
