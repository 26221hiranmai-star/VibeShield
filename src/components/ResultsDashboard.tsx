import { useMemo, useState } from "react";
import {
  ArrowUpRight,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Columns2,
  Copy,
  Download,
  FileCode2,
  FileDown,
  FileText,
  Lightbulb,
  RefreshCw,
  Shield,
  ShieldCheck,
} from "lucide-react";
import type {
  AuditResult,
  RescanComparison,
  SampleCode,
  Severity,
} from "../types";
import { getPatchedFilename, severityWeight } from "../utils/languageDetect";
import { BeforeAfterDiff } from "./BeforeAfterDiff";
import { SecurityGauge } from "./SecurityGauge";
import { VulnerabilityCard } from "./VulnerabilityCard";

interface ResultsDashboardProps {
  audit: AuditResult | null;
  scannedCode: string;
  isScanning: boolean;
  filename: string;
  isSample: boolean;
  sampleLabel?: string;
  rescanComparison: RescanComparison | null;
  samples: SampleCode[];
  onSelectSample: (sample: SampleCode) => void;
  onRescan: () => void;
  onApplyPatchAndRescan: () => void;
  onExportMarkdown: () => void;
  onExportPdf: () => void;
  onCopyMarkdown: () => void;
  onToast: (type: "success" | "error" | "info", title: string, description?: string) => void;
}

type ResultTab = "vulnerabilities" | "diff" | "patched";
type SeverityFilter = "All" | Severity;

function getBarColor(score: number): string {
  if (score >= 80) return "bg-emerald-400";
  if (score >= 50) return "bg-amber-400";
  if (score >= 25) return "bg-orange-400";
  return "bg-red-500";
}

function getScoreTextColor(score: number): string {
  if (score >= 80) return "text-emerald-400";
  if (score >= 50) return "text-amber-400";
  if (score >= 25) return "text-orange-400";
  return "text-red-400";
}

export function ResultsDashboard({
  audit,
  scannedCode,
  isScanning,
  filename,
  isSample,
  sampleLabel,
  rescanComparison,
  samples,
  onSelectSample,
  onRescan,
  onApplyPatchAndRescan,
  onExportMarkdown,
  onExportPdf,
  onCopyMarkdown,
  onToast,
}: ResultsDashboardProps) {
  const [activeTab, setActiveTab] = useState<ResultTab>("vulnerabilities");
  const [severityFilter, setSeverityFilter] = useState<SeverityFilter>("All");
  const [copiedPatched, setCopiedPatched] = useState(false);

  const sortedVulnerabilities = useMemo(() => {
    if (!audit) return [];
    return [...audit.vulnerabilities].sort(
      (a, b) => severityWeight(a.severity) - severityWeight(b.severity)
    );
  }, [audit]);

  const counts = useMemo(() => {
    const map = { Critical: 0, High: 0, Medium: 0, Low: 0 };
    for (const vuln of sortedVulnerabilities) {
      if (vuln.severity in map) {
        map[vuln.severity] += 1;
      }
    }
    return map;
  }, [sortedVulnerabilities]);

  const filteredVulnerabilities = useMemo(() => {
    if (severityFilter === "All") return sortedVulnerabilities;
    return sortedVulnerabilities.filter((v) => v.severity === severityFilter);
  }, [sortedVulnerabilities, severityFilter]);

  const patchedFilename = useMemo(() => {
    if (!audit) return "patched-code.txt";
    return getPatchedFilename(filename, audit.detectedLanguage);
  }, [audit, filename]);

  const patchedLines = useMemo(() => {
    if (!audit?.patchedFile) return [];
    return audit.patchedFile.split("\n");
  }, [audit]);

  const breakdownItems = useMemo(() => {
    if (!audit?.scoreBreakdown) return [];
    return [
      { label: "Secrets Protection", score: audit.scoreBreakdown.secretsProtection },
      { label: "Database & Access Rules", score: audit.scoreBreakdown.databaseSecurity },
      { label: "Prompt & Input Safety", score: audit.scoreBreakdown.promptAndInputSafety },
      { label: "Auth & Session Hygiene", score: audit.scoreBreakdown.authAndSessionHygiene },
    ];
  }, [audit]);

  async function handleCopyPatchedFile() {
    if (!audit?.patchedFile) return;
    try {
      await navigator.clipboard.writeText(audit.patchedFile);
      setCopiedPatched(true);
      onToast("success", "Patched file copied", "Ready to paste back into your project.");
      setTimeout(() => setCopiedPatched(false), 1800);
    } catch {
      onToast("error", "Copy failed", "Your browser blocked clipboard access.");
    }
  }

  function handleDownloadPatchedFile() {
    if (!audit?.patchedFile) return;
    const blob = new Blob([audit.patchedFile], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = patchedFilename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    onToast("success", "Patched file downloaded", patchedFilename);
  }

  // Loading State
  if (isScanning) {
    return (
      <section aria-label="Security audit in progress" className="flex flex-col gap-4">
        <div className="bg-[#111827] border border-slate-800/90 rounded-xl p-6 flex items-center gap-6 animate-pulse">
          <div className="w-28 h-28 rounded-full bg-slate-800/80 shrink-0" />
          <div className="flex-1 space-y-3">
            <div className="h-5 w-48 bg-slate-800 rounded" />
            <div className="h-4 w-full bg-slate-800/70 rounded" />
            <div className="h-4 w-3/4 bg-slate-800/70 rounded" />
          </div>
        </div>

        <div className="bg-[#111827] border border-slate-800/90 rounded-xl p-5 space-y-4 animate-pulse">
          <div className="h-5 w-64 bg-slate-800 rounded" />
          <div className="h-4 w-40 bg-slate-800/70 rounded" />
          <div className="h-20 w-full bg-slate-800/60 rounded-lg" />
          <div className="h-24 w-full bg-slate-800/60 rounded-lg" />
        </div>

        <div className="bg-[#111827] border border-slate-800/90 rounded-xl p-5 space-y-4 animate-pulse">
          <div className="h-5 w-56 bg-slate-800 rounded" />
          <div className="h-16 w-full bg-slate-800/60 rounded-lg" />
        </div>
      </section>
    );
  }

  // Empty State
  if (!audit) {
    return (
      <section
        aria-label="Audit results empty state"
        className="bg-[#111827] border border-slate-800/90 rounded-xl p-6 sm:p-8 flex flex-col justify-between min-h-[520px]"
      >
        <div className="space-y-6">
          <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
            <Shield className="w-6 h-6 text-emerald-400" aria-hidden="true" />
          </div>

          <div className="space-y-2 max-w-xl">
            <h2 className="font-display text-xl font-bold text-slate-100">
              Plain-English security audit for AI-built apps
            </h2>
            <p className="text-sm text-slate-400 leading-relaxed">
              Before you share your prototype or connect real users, scan your React components, backend API routes, database rules, or environment files for hidden security gaps.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-800/80">
            <div className="space-y-1">
              <div className="text-xs font-semibold text-emerald-400">01. Paste or import</div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Drop in code from Cursor, Lovable, Bolt, or AI Studio, or fetch any public GitHub file.
              </p>
            </div>
            <div className="space-y-1">
              <div className="text-xs font-semibold text-emerald-400">02. Inspect &amp; compare</div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Review a 0–100 security score, detailed explanations, recommendations, and line-by-line diffs.
              </p>
            </div>
            <div className="space-y-1">
              <div className="text-xs font-semibold text-emerald-400">03. Rescan &amp; export</div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Verify fixes with Rescan and download clean PDF or Markdown security audit reports.
              </p>
            </div>
          </div>
        </div>

        <div className="pt-6 mt-6 border-t border-slate-800/80 space-y-3">
          <div className="text-xs font-semibold text-slate-300">
            Try a clearly labeled vulnerable sample
          </div>
          <div className="flex flex-wrap gap-2.5">
            {samples.map((sample) => (
              <button
                key={sample.id}
                type="button"
                onClick={() => onSelectSample(sample)}
                className="px-3.5 py-2 text-xs font-medium text-slate-200 bg-[#0B0F19] border border-slate-700/80 hover:border-emerald-500/60 hover:text-emerald-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Sample: {sample.label}
              </button>
            ))}
          </div>
        </div>
      </section>
    );
  }

  // Populated Results State
  const totalIssues = sortedVulnerabilities.length;

  return (
    <section aria-label="Security audit results" className="flex flex-col gap-4">
      {/* Explicit Sample Data Banner when inspecting sample code */}
      {isSample && (
        <div className="bg-amber-950/20 border border-amber-800/50 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="text-amber-200">
            <span className="font-semibold">Sample Data</span>
            <span aria-hidden="true" className="mx-2 text-amber-500/60">·</span>
            <span className="text-amber-300/90">
              Showing live scan results for built-in vulnerable example ({sampleLabel || filename}).
            </span>
          </div>
        </div>
      )}

      {/* Rescan Verification Delta Banner */}
      {rescanComparison && (
        <div
          className={`rounded-xl px-4 py-3 border flex flex-wrap items-center justify-between gap-3 text-xs ${
            rescanComparison.scoreDelta > 0
              ? "bg-emerald-950/25 border-emerald-800/60 text-emerald-200"
              : rescanComparison.scoreDelta < 0
                ? "bg-red-950/25 border-red-800/60 text-red-200"
                : "bg-[#111827] border-slate-800 text-slate-300"
          }`}
        >
          <div className="flex flex-wrap items-center gap-2 font-medium">
            <ArrowUpRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              Rescan verification: Score{" "}
              <span className="font-mono tabular-nums font-semibold">
                {rescanComparison.previousScore} → {rescanComparison.newScore}
              </span>{" "}
              (
              {rescanComparison.scoreDelta >= 0
                ? `+${rescanComparison.scoreDelta}`
                : rescanComparison.scoreDelta}{" "}
              pts)
            </span>
            <span aria-hidden="true" className="opacity-50">·</span>
            <span className="font-mono tabular-nums">
              {rescanComparison.issuesResolved > 0
                ? `${rescanComparison.issuesResolved} ${
                    rescanComparison.issuesResolved === 1 ? "issue" : "issues"
                  } resolved`
                : rescanComparison.newIssueCount === 0
                  ? "All issues verified fixed"
                  : `${rescanComparison.newIssueCount} issues remaining`}
            </span>
          </div>
        </div>
      )}

      {/* Security Score Dashboard Card */}
      <div className="bg-[#111827] border border-slate-800/90 rounded-xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
          <SecurityGauge score={audit.securityScore} riskLevel={audit.riskLevel} />

          <div className="flex-1 min-w-0 space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
              <span className="font-medium text-slate-300">{audit.detectedLanguage}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {totalIssues} {totalIssues === 1 ? "issue" : "issues"} found
              </span>
              {filename && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-slate-400 truncate max-w-[200px]">
                    {filename}
                  </span>
                </>
              )}
            </div>

            <p className="text-sm sm:text-[15px] text-slate-100 leading-relaxed">
              {audit.summary}
            </p>

            {/* Unboxed tabular severity breakdown */}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono tabular-nums">
              <span className={counts.Critical > 0 ? "text-red-400 font-semibold" : "text-slate-500"}>
                {counts.Critical} Critical
              </span>
              <span aria-hidden="true" className="text-slate-700">·</span>
              <span className={counts.High > 0 ? "text-orange-400 font-semibold" : "text-slate-500"}>
                {counts.High} High
              </span>
              <span aria-hidden="true" className="text-slate-700">·</span>
              <span className={counts.Medium > 0 ? "text-amber-400 font-semibold" : "text-slate-500"}>
                {counts.Medium} Medium
              </span>
              <span aria-hidden="true" className="text-slate-700">·</span>
              <span className={counts.Low > 0 ? "text-slate-300 font-semibold" : "text-slate-500"}>
                {counts.Low} Low
              </span>
            </div>

            {/* Action & Export Row */}
            <div className="pt-2 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onRescan}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Rescan</span>
              </button>

              {totalIssues > 0 && audit.patchedFile?.trim() && (
                <button
                  type="button"
                  onClick={onApplyPatchAndRescan}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-emerald-300 bg-emerald-950/30 border border-emerald-700/60 hover:bg-emerald-900/40 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Apply Fix &amp; Rescan</span>
                </button>
              )}

              <button
                type="button"
                onClick={onExportPdf}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-100 bg-[#0B0F19] border border-slate-700/90 hover:border-emerald-500/60 hover:text-emerald-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FileDown className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Download PDF Report</span>
              </button>

              <button
                type="button"
                onClick={onExportMarkdown}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-200 bg-[#0B0F19] border border-slate-700/80 hover:border-slate-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Export Markdown</span>
              </button>

              <button
                type="button"
                onClick={onCopyMarkdown}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-300 bg-[#0B0F19] border border-slate-800 hover:border-slate-600 hover:text-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ClipboardCheck className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Copy Checklist</span>
              </button>
            </div>
          </div>
        </div>

        {/* Category Score Breakdown */}
        {breakdownItems.length > 0 && (
          <div className="pt-4 border-t border-slate-800/80">
            <div className="text-xs font-semibold text-slate-300 mb-3">
              Category security scores
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
              {breakdownItems.map((item) => {
                const val = Math.max(0, Math.min(100, Math.round(item.score)));
                return (
                  <div key={item.label} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-300">{item.label}</span>
                      <span className={`font-mono tabular-nums font-semibold ${getScoreTextColor(val)}`}>
                        {val}/100
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-slate-800/90 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${getBarColor(val)}`}
                        style={{ width: `${val}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Automatic Security Recommendations */}
      {audit.recommendations && audit.recommendations.length > 0 && (
        <div className="bg-[#111827] border border-slate-800/90 rounded-xl p-5 space-y-3.5">
          <div className="flex items-center gap-2">
            <Lightbulb className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
            <h3 className="font-display text-sm font-semibold text-slate-100">
              Automatic Security Recommendations
            </h3>
          </div>

          <div className="divide-y divide-slate-800/80">
            {audit.recommendations.map((rec) => {
              const priorityColor =
                rec.priority === "Immediate"
                  ? "text-red-400"
                  : rec.priority === "Recommended"
                    ? "text-amber-400"
                    : "text-emerald-400";
              return (
                <div key={rec.id} className="py-3 first:pt-0 last:pb-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                    <span className={`font-semibold ${priorityColor}`}>{rec.priority}</span>
                    <span aria-hidden="true" className="text-slate-600">·</span>
                    <span className="font-semibold text-slate-100 text-sm">{rec.title}</span>
                  </div>
                  <p className="text-xs sm:text-[13px] text-slate-300 leading-relaxed">
                    {rec.actionSteps}
                  </p>
                  <p className="text-xs text-emerald-400/90">
                    Outcome: {rec.benefit}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Results View Tabs & Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-[#111827] border border-slate-800/90 rounded-lg overflow-x-auto max-w-full">
          <button
            type="button"
            onClick={() => setActiveTab("vulnerabilities")}
            className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === "vulnerabilities"
                ? "bg-slate-800 text-slate-100"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="tabular-nums">Vulnerabilities ({totalIssues})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("diff")}
            className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === "diff"
                ? "bg-slate-800 text-slate-100"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <Columns2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Before &amp; After Diff</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("patched")}
            className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === "patched"
                ? "bg-slate-800 text-slate-100"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <FileCode2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Full Patched File</span>
          </button>
        </div>

        {activeTab === "vulnerabilities" && totalIssues > 0 && (
          <div
            role="group"
            aria-label="Filter vulnerabilities by severity"
            className="flex flex-wrap items-center gap-1 p-1 bg-[#111827] border border-slate-800/90 rounded-lg"
          >
            {(["All", "Critical", "High", "Medium", "Low"] as SeverityFilter[]).map((level) => {
              const count = level === "All" ? totalIssues : counts[level];
              return (
                <button
                  key={level}
                  type="button"
                  onClick={() => setSeverityFilter(level)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 tabular-nums cursor-pointer ${
                    severityFilter === level
                      ? "bg-slate-800 text-slate-100"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {level} ({count})
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Active Tab Content */}
      {activeTab === "vulnerabilities" ? (
        totalIssues === 0 ? (
          <div className="bg-[#111827] border border-emerald-900/50 rounded-xl p-6 flex items-start gap-4">
            <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <h3 className="font-display text-base font-semibold text-slate-100">
                No major vulnerabilities found
              </h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                This file looks solid against the selected security focus areas. Still remember to keep secrets out of browser code and test permissions before launch.
              </p>
            </div>
          </div>
        ) : filteredVulnerabilities.length === 0 ? (
          <div className="bg-[#111827] border border-slate-800/90 rounded-xl p-6 flex items-center justify-between gap-4">
            <p className="text-sm text-slate-400">
              No {severityFilter} severity issues in this scan.
            </p>
            <button
              type="button"
              onClick={() => setSeverityFilter("All")}
              className="px-3 py-1.5 text-xs font-medium text-emerald-300 bg-[#0B0F19] border border-slate-700 rounded-lg hover:border-emerald-500/60 transition-colors cursor-pointer"
            >
              Show all issues
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredVulnerabilities.map((vuln) => (
              <VulnerabilityCard key={vuln.id} vulnerability={vuln} />
            ))}
          </div>
        )
      ) : activeTab === "diff" ? (
        <BeforeAfterDiff
          beforeCode={scannedCode}
          afterCode={audit.patchedFile}
          filename={filename || audit.detectedLanguage}
          onApplyAndRescan={onApplyPatchAndRescan}
          isScanning={isScanning}
        />
      ) : (
        <div className="bg-[#111827] border border-slate-800/90 rounded-xl overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-slate-800/80 bg-[#0F1524]">
            <div className="flex items-center gap-2 text-xs text-slate-300 min-w-0">
              <FileCode2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
              <span className="font-mono truncate">{patchedFilename}</span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span className="text-slate-400 tabular-nums shrink-0">
                {patchedLines.length} lines
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCopyPatchedFile}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 bg-[#0B0F19] border border-slate-700/80 hover:border-slate-500 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copiedPatched ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                    <span className="text-emerald-300">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Copy Full File</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleDownloadPatchedFile}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Download Patched File</span>
              </button>
            </div>
          </div>

          <div className="max-h-[580px] overflow-auto bg-[#0B0F19] py-3">
            <table className="w-full border-collapse font-mono text-xs leading-6">
              <tbody>
                {patchedLines.map((line, index) => (
                  <tr key={index} className="hover:bg-slate-900/50">
                    <td className="w-12 pr-3 pl-2 text-right text-slate-600 select-none tabular-nums align-top">
                      {index + 1}
                    </td>
                    <td className="pr-4 pl-2 text-slate-200 whitespace-pre">
                      {line || " "}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
