import { useMemo, useState } from "react";
import { Columns2, Rows3, RefreshCw } from "lucide-react";
import { computeLineDiff, toSideBySideRows } from "../utils/diff";

interface BeforeAfterDiffProps {
  beforeCode: string;
  afterCode: string;
  filename: string;
  onApplyAndRescan?: () => void;
  isScanning?: boolean;
}

export function BeforeAfterDiff({
  beforeCode,
  afterCode,
  filename,
  onApplyAndRescan,
  isScanning = false,
}: BeforeAfterDiffProps) {
  const [viewMode, setViewMode] = useState<"split" | "unified">("split");

  const { lines, addedCount, removedCount } = useMemo(
    () => computeLineDiff(beforeCode, afterCode),
    [beforeCode, afterCode]
  );

  const sideBySideRows = useMemo(() => toSideBySideRows(lines), [lines]);
  const hasChanges = addedCount > 0 || removedCount > 0;

  return (
    <div className="bg-[#111827] border border-slate-800/90 rounded-xl overflow-hidden">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-slate-800/80 bg-[#0F1524]">
        <div className="flex flex-wrap items-center gap-2.5 text-xs min-w-0">
          <span className="font-medium text-slate-200 truncate max-w-[200px]">
            {filename || "Audited Code"}
          </span>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span className="font-mono tabular-nums text-red-400">
            -{removedCount} removed
          </span>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span className="font-mono tabular-nums text-emerald-400">
            +{addedCount} added
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-0.5 bg-[#0B0F19] border border-slate-800 rounded-lg">
            <button
              type="button"
              onClick={() => setViewMode("split")}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === "split"
                  ? "bg-slate-800 text-slate-100"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Columns2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Side-by-Side</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("unified")}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === "unified"
                  ? "bg-slate-800 text-slate-100"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Rows3 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Unified</span>
            </button>
          </div>

          {onApplyAndRescan && hasChanges && (
            <button
              type="button"
              onClick={onApplyAndRescan}
              disabled={isScanning}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 disabled:bg-emerald-500/60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isScanning ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              <span>Apply Patch &amp; Rescan</span>
            </button>
          )}
        </div>
      </div>

      {!hasChanges ? (
        <div className="p-6 text-sm text-slate-400 bg-[#0B0F19]">
          No line changes were needed — your original code matches the patched output.
        </div>
      ) : viewMode === "split" ? (
        <div className="bg-[#0B0F19] overflow-x-auto max-h-[580px] overflow-y-auto">
          <div className="min-w-[680px]">
            <div className="grid grid-cols-2 border-b border-slate-800/80 bg-[#0D121E] text-[11px] font-semibold">
              <div className="px-4 py-2 text-red-300 border-r border-slate-800/80">
                Before (Scanned Input)
              </div>
              <div className="px-4 py-2 text-emerald-300">
                After (Patched Secure Code)
              </div>
            </div>

            <div className="divide-y divide-slate-900/60 font-mono text-xs leading-6">
              {sideBySideRows.map((row, index) => (
                <div key={index} className="grid grid-cols-2">
                  {/* Left: Before */}
                  <div
                    className={`flex border-r border-slate-800/80 min-w-0 ${
                      row.left.kind === "removed"
                        ? "bg-red-950/30 text-red-200"
                        : row.left.kind === "empty"
                          ? "bg-slate-950/60 text-slate-600"
                          : "text-slate-300"
                    }`}
                  >
                    <span className="w-10 pr-2.5 pl-2 text-right text-slate-600 select-none shrink-0 tabular-nums">
                      {row.left.lineNumber ?? ""}
                    </span>
                    <span className="w-4 text-center select-none shrink-0 text-red-400">
                      {row.left.kind === "removed" ? "-" : " "}
                    </span>
                    <span className="pr-3 whitespace-pre overflow-x-auto">
                      {row.left.text || " "}
                    </span>
                  </div>

                  {/* Right: After */}
                  <div
                    className={`flex min-w-0 ${
                      row.right.kind === "added"
                        ? "bg-emerald-950/25 text-emerald-100"
                        : row.right.kind === "empty"
                          ? "bg-slate-950/60 text-slate-600"
                          : "text-slate-300"
                    }`}
                  >
                    <span className="w-10 pr-2.5 pl-2 text-right text-slate-600 select-none shrink-0 tabular-nums">
                      {row.right.lineNumber ?? ""}
                    </span>
                    <span className="w-4 text-center select-none shrink-0 text-emerald-400">
                      {row.right.kind === "added" ? "+" : " "}
                    </span>
                    <span className="pr-3 whitespace-pre overflow-x-auto">
                      {row.right.text || " "}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-[#0B0F19] overflow-auto max-h-[580px] py-2 font-mono text-xs leading-6">
          <table className="w-full border-collapse">
            <tbody>
              {lines.map((line, index) => (
                <tr
                  key={index}
                  className={
                    line.kind === "removed"
                      ? "bg-red-950/30 text-red-200"
                      : line.kind === "added"
                        ? "bg-emerald-950/25 text-emerald-100"
                        : "text-slate-300 hover:bg-slate-900/40"
                  }
                >
                  <td className="w-10 pr-2 pl-2 text-right text-slate-600 select-none tabular-nums">
                    {line.beforeLine ?? ""}
                  </td>
                  <td className="w-10 pr-2 pl-1 text-right text-slate-600 select-none tabular-nums border-r border-slate-800/70">
                    {line.afterLine ?? ""}
                  </td>
                  <td className="w-5 text-center select-none font-semibold">
                    {line.kind === "removed" ? (
                      <span className="text-red-400">-</span>
                    ) : line.kind === "added" ? (
                      <span className="text-emerald-400">+</span>
                    ) : (
                      " "
                    )}
                  </td>
                  <td className="pr-4 whitespace-pre">{line.text || " "}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
