import { useCallback, useState } from "react";
import { AboutPage } from "./components/AboutPage";
import { CodeEditorPanel } from "./components/CodeEditorPanel";
import { Header } from "./components/Header";
import { ResultsDashboard } from "./components/ResultsDashboard";
import { ScanHistoryView } from "./components/ScanHistoryView";
import { ToastContainer } from "./components/ToastContainer";
import { FOCUS_AREA_OPTIONS, VULNERABLE_SAMPLES } from "./data/samples";
import type {
  ActivePage,
  AuditResult,
  FocusAreaId,
  RescanComparison,
  SampleCode,
  ScanHistoryEntry,
  ScanSourceKind,
  ToastMessage,
} from "./types";
import {
  clearScanHistory,
  deleteScanFromHistory,
  loadScanHistory,
  saveScanToHistory,
} from "./utils/historyStore";
import { buildMarkdownReport } from "./utils/languageDetect";
import { downloadPdfReport } from "./utils/pdfReport";

export default function App() {
  const [activePage, setActivePage] = useState<ActivePage>("auditor");
  const [code, setCode] = useState("");
  const [scannedCode, setScannedCode] = useState("");
  const [filename, setFilename] = useState("");
  const [sourceKind, setSourceKind] = useState<ScanSourceKind>("custom");
  const [sampleLabel, setSampleLabel] = useState<string | undefined>(undefined);
  const [selectedFocusAreas, setSelectedFocusAreas] = useState<FocusAreaId[]>(
    FOCUS_AREA_OPTIONS.map((item) => item.id)
  );
  const [audit, setAudit] = useState<AuditResult | null>(null);
  const [rescanComparison, setRescanComparison] = useState<RescanComparison | null>(null);
  const [history, setHistory] = useState<ScanHistoryEntry[]>(() => loadScanHistory());
  const [isScanning, setIsScanning] = useState(false);
  const [isFetchingGithub, setIsFetchingGithub] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = useCallback(
    (type: ToastMessage["type"], title: string, description?: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, type, title, description }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 4500);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  function handleCodeEdit(nextValue: string) {
    setCode(nextValue);
    if (sourceKind === "sample" && nextValue !== code) {
      // Preserve sample provenance if user is editing a sample to verify a fix, or clear only when emptied
      if (!nextValue.trim()) {
        setSourceKind("custom");
        setSampleLabel(undefined);
      }
    }
  }

  function handleClearCode() {
    setCode("");
    setScannedCode("");
    setFilename("");
    setSourceKind("custom");
    setSampleLabel(undefined);
    setAudit(null);
    setRescanComparison(null);
  }

  function handleToggleFocusArea(id: FocusAreaId) {
    setSelectedFocusAreas((prev) => {
      if (prev.includes(id)) {
        if (prev.length === 1) {
          addToast(
            "info",
            "Keep at least one focus area selected",
            "VibeShield needs at least one security category to check."
          );
          return prev;
        }
        return prev.filter((item) => item !== id);
      }
      return [...prev, id];
    });
  }

  function handleSelectSample(sample: SampleCode) {
    setCode(sample.code);
    setScannedCode("");
    setFilename(sample.filename);
    setSourceKind("sample");
    setSampleLabel(sample.label);
    setAudit(null);
    setRescanComparison(null);
    setActivePage("auditor");
    addToast(
      "info",
      `Loaded sample: ${sample.label}`,
      "Marked as Sample Data. Click 'Scan Code' to run a live audit."
    );
  }

  async function handleFetchGithub(url: string): Promise<boolean> {
    if (!url.trim()) {
      addToast("error", "GitHub URL required", "Please paste a public GitHub file link first.");
      return false;
    }

    setIsFetchingGithub(true);
    try {
      const response = await fetch("/api/fetch-github", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const data = (await response.json()) as {
        content?: string;
        filename?: string;
        error?: string;
      };

      if (!response.ok || !data.content) {
        addToast(
          "error",
          "Could not fetch GitHub file",
          data.error || "Check that the URL points to a public file."
        );
        return false;
      }

      setCode(data.content);
      setScannedCode("");
      setFilename(data.filename || "github-file.txt");
      setSourceKind("github");
      setSampleLabel(undefined);
      setAudit(null);
      setRescanComparison(null);
      addToast("success", "GitHub file loaded", `${data.filename || "File"} is ready to scan.`);
      return true;
    } catch {
      addToast("error", "Network error", "Unable to reach the server to fetch that GitHub URL.");
      return false;
    } finally {
      setIsFetchingGithub(false);
    }
  }

  async function executeAudit(options?: {
    overrideCode?: string;
    overrideFilename?: string;
    overrideSourceKind?: ScanSourceKind;
    overrideSampleLabel?: string;
    overrideFocusAreas?: FocusAreaId[];
    isRescan?: boolean;
    previousAuditForCompare?: AuditResult | null;
  }) {
    if (isScanning) return;

    const targetCode = options?.overrideCode ?? code;
    const targetFilename = options?.overrideFilename ?? filename;
    const targetSourceKind = options?.overrideSourceKind ?? sourceKind;
    const targetSampleLabel = options?.overrideSampleLabel ?? sampleLabel;
    const targetFocusAreas = options?.overrideFocusAreas ?? selectedFocusAreas;
    const previousAudit =
      options?.previousAuditForCompare !== undefined ? options.previousAuditForCompare : audit;

    if (!targetCode.trim()) {
      addToast(
        "error",
        "No code to scan",
        "Paste some code, fetch a GitHub file, or load a vulnerable sample first."
      );
      return;
    }

    const activeLabels = FOCUS_AREA_OPTIONS.filter((opt) =>
      targetFocusAreas.includes(opt.id)
    ).map((opt) => opt.label);

    setActivePage("auditor");
    setIsScanning(true);
    try {
      const response = await fetch("/api/audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: targetCode,
          filename: targetFilename,
          focusAreas: activeLabels,
        }),
      });

      const data = (await response.json()) as AuditResult & { error?: string };
      if (!response.ok) {
        addToast(
          "error",
          "Security audit failed",
          data.error || "An unexpected error occurred while analyzing your code."
        );
        return;
      }

      const newIssueCount = data.vulnerabilities?.length ?? 0;

      if (options?.isRescan && previousAudit) {
        const prevScore = previousAudit.securityScore;
        const prevCount = previousAudit.vulnerabilities?.length ?? 0;
        setRescanComparison({
          previousScore: prevScore,
          newScore: data.securityScore,
          scoreDelta: data.securityScore - prevScore,
          previousIssueCount: prevCount,
          newIssueCount,
          issuesResolved: Math.max(0, prevCount - newIssueCount),
          scannedAt: new Date().toISOString(),
        });
      } else {
        setRescanComparison(null);
      }

      setAudit(data);
      setScannedCode(targetCode);

      const historyEntry: ScanHistoryEntry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        createdAt: new Date().toISOString(),
        filename: targetFilename || "Pasted Snippet",
        sourceKind: targetSourceKind,
        sampleLabel: targetSampleLabel,
        isSample: targetSourceKind === "sample",
        code: targetCode,
        focusAreas: targetFocusAreas,
        audit: data,
      };
      setHistory(saveScanToHistory(historyEntry));

      addToast(
        newIssueCount === 0 ? "success" : "info",
        options?.isRescan ? "Rescan verification complete" : "Security audit complete",
        newIssueCount === 0
          ? `Score: ${data.securityScore}/100. No major risks found.`
          : `Score: ${data.securityScore}/100. Found ${newIssueCount} ${
              newIssueCount === 1 ? "issue" : "issues"
            } to review.`
      );
    } catch {
      addToast(
        "error",
        "Connection error",
        "Could not reach the audit server. Please try again."
      );
    } finally {
      setIsScanning(false);
    }
  }

  function handleHeaderScan() {
    executeAudit({ isRescan: Boolean(audit) });
  }

  function handleRescanCurrent() {
    executeAudit({ isRescan: true, previousAuditForCompare: audit });
  }

  function handleApplyPatchAndRescan() {
    if (!audit?.patchedFile?.trim()) return;
    const patched = audit.patchedFile;
    const prev = audit;
    setCode(patched);
    executeAudit({
      overrideCode: patched,
      isRescan: true,
      previousAuditForCompare: prev,
    });
  }

  function handleOpenHistoryEntry(entry: ScanHistoryEntry) {
    setCode(entry.code);
    setScannedCode(entry.code);
    setFilename(entry.filename === "Pasted Snippet" ? "" : entry.filename);
    setSourceKind(entry.sourceKind);
    setSampleLabel(entry.sampleLabel);
    setSelectedFocusAreas(
      entry.focusAreas.length > 0
        ? entry.focusAreas
        : FOCUS_AREA_OPTIONS.map((item) => item.id)
    );
    setAudit(entry.audit);
    setRescanComparison(null);
    setActivePage("auditor");
    addToast("info", "Loaded scan from history", entry.filename);
  }

  function handleRescanHistoryEntry(entry: ScanHistoryEntry) {
    const cleanFilename = entry.filename === "Pasted Snippet" ? "" : entry.filename;
    setCode(entry.code);
    setFilename(cleanFilename);
    setSourceKind(entry.sourceKind);
    setSampleLabel(entry.sampleLabel);
    setSelectedFocusAreas(
      entry.focusAreas.length > 0
        ? entry.focusAreas
        : FOCUS_AREA_OPTIONS.map((item) => item.id)
    );
    executeAudit({
      overrideCode: entry.code,
      overrideFilename: cleanFilename,
      overrideSourceKind: entry.sourceKind,
      overrideSampleLabel: entry.sampleLabel,
      overrideFocusAreas: entry.focusAreas,
      isRescan: true,
      previousAuditForCompare: entry.audit,
    });
  }

  function handleDeleteHistoryEntry(id: string) {
    setHistory(deleteScanFromHistory(id));
    addToast("info", "Scan removed from history");
  }

  function handleClearHistory() {
    setHistory(clearScanHistory());
    addToast("info", "Scan history cleared");
  }

  function handleExportMarkdown() {
    if (!audit) return;
    const markdown = buildMarkdownReport(audit, filename, {
      isSample: sourceKind === "sample",
      sampleLabel,
    });
    const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "vibeshield-audit-report.md";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    addToast(
      "success",
      "Markdown report downloaded",
      "Share vibeshield-audit-report.md or paste it into your AI coding assistant."
    );
  }

  function handleExportPdf() {
    if (!audit) return;
    try {
      const outName = downloadPdfReport(audit, {
        filename,
        isSample: sourceKind === "sample",
        sampleLabel,
      });
      addToast("success", "PDF report downloaded", outName);
    } catch {
      addToast("error", "PDF generation failed", "Could not generate PDF report.");
    }
  }

  async function handleCopyMarkdown() {
    if (!audit) return;
    try {
      const markdown = buildMarkdownReport(audit, filename, {
        isSample: sourceKind === "sample",
        sampleLabel,
      });
      await navigator.clipboard.writeText(markdown);
      addToast(
        "success",
        "Checklist copied to clipboard",
        "Paste it straight into Cursor, Lovable, Bolt, or AI Studio to apply the fixes."
      );
    } catch {
      addToast("error", "Copy failed", "Your browser blocked clipboard access.");
    }
  }

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[#0B0F19] text-slate-100">
      <Header
        activePage={activePage}
        onNavigate={setActivePage}
        historyCount={history.length}
        samples={VULNERABLE_SAMPLES}
        onSelectSample={handleSelectSample}
        onRunScan={handleHeaderScan}
        isScanning={isScanning}
      />

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-5 sm:py-6">
        {activePage === "auditor" ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5 lg:sticky lg:top-22">
              <CodeEditorPanel
                code={code}
                onCodeChange={handleCodeEdit}
                filename={filename}
                isSample={sourceKind === "sample"}
                sampleLabel={sampleLabel}
                hasPreviousAudit={Boolean(audit)}
                onClearCode={handleClearCode}
                selectedFocusAreas={selectedFocusAreas}
                onToggleFocusArea={handleToggleFocusArea}
                focusOptions={FOCUS_AREA_OPTIONS}
                onFetchGithub={handleFetchGithub}
                isFetchingGithub={isFetchingGithub}
                onRunAudit={() => executeAudit({ isRescan: Boolean(audit) })}
                isScanning={isScanning}
              />
            </div>

            <div className="lg:col-span-7">
              <ResultsDashboard
                audit={audit}
                scannedCode={scannedCode}
                isScanning={isScanning}
                filename={filename}
                isSample={sourceKind === "sample"}
                sampleLabel={sampleLabel}
                rescanComparison={rescanComparison}
                samples={VULNERABLE_SAMPLES}
                onSelectSample={handleSelectSample}
                onRescan={handleRescanCurrent}
                onApplyPatchAndRescan={handleApplyPatchAndRescan}
                onExportMarkdown={handleExportMarkdown}
                onExportPdf={handleExportPdf}
                onCopyMarkdown={handleCopyMarkdown}
                onToast={addToast}
              />
            </div>
          </div>
        ) : activePage === "history" ? (
          <ScanHistoryView
            entries={history}
            onOpenEntry={handleOpenHistoryEntry}
            onRescanEntry={handleRescanHistoryEntry}
            onDeleteEntry={handleDeleteHistoryEntry}
            onClearHistory={handleClearHistory}
            onGoToAuditor={() => setActivePage("auditor")}
          />
        ) : (
          <AboutPage onGoToAuditor={() => setActivePage("auditor")} />
        )}
      </main>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
