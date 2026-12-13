import { useMemo, useRef, useState } from "react";
import { Check, Code2, Download, Globe, Loader2, RefreshCw, ShieldAlert, Trash2 } from "lucide-react";
import type { FocusAreaId, FocusAreaOption } from "../types";
import { detectLanguage } from "../utils/languageDetect";

interface CodeEditorPanelProps {
  code: string;
  onCodeChange: (value: string) => void;
  filename: string;
  isSample: boolean;
  sampleLabel?: string;
  hasPreviousAudit: boolean;
  onClearCode: () => void;
  selectedFocusAreas: FocusAreaId[];
  onToggleFocusArea: (id: FocusAreaId) => void;
  focusOptions: FocusAreaOption[];
  onFetchGithub: (url: string) => Promise<boolean>;
  isFetchingGithub: boolean;
  onRunAudit: () => void;
  isScanning: boolean;
}

export function CodeEditorPanel({
  code,
  onCodeChange,
  filename,
  isSample,
  sampleLabel,
  hasPreviousAudit,
  onClearCode,
  selectedFocusAreas,
  onToggleFocusArea,
  focusOptions,
  onFetchGithub,
  isFetchingGithub,
  onRunAudit,
  isScanning,
}: CodeEditorPanelProps) {
  const [activeTab, setActiveTab] = useState<"paste" | "github">("paste");
  const [githubUrl, setGithubUrl] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);

  const lineCount = useMemo(() => {
    if (!code) return 1;
    return code.split("\n").length;
  }, [code]);

  const detectedLang = useMemo(() => {
    if (!code.trim()) return "Waiting for code";
    return detectLanguage(code, filename);
  }, [code, filename]);

  function handleScrollSync() {
    if (textareaRef.current && gutterRef.current) {
      gutterRef.current.scrollTop = textareaRef.current.scrollTop;
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      onRunAudit();
      return;
    }

    if (e.key === "Tab") {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const updated = code.substring(0, start) + "  " + code.substring(end);
      onCodeChange(updated);
      requestAnimationFrame(() => {
        if (textareaRef.current) {
          textareaRef.current.selectionStart = start + 2;
          textareaRef.current.selectionEnd = start + 2;
        }
      });
    }
  }

  async function handleGithubSubmit(e: React.FormEvent) {
    e.preventDefault();
    const ok = await onFetchGithub(githubUrl);
    if (ok) {
      setActiveTab("paste");
    }
  }

  return (
    <section
      aria-label="Code input panel"
      className="flex flex-col bg-[#111827] border border-slate-800/90 rounded-xl overflow-hidden"
    >
      {/* Tab Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 pt-3 pb-3 border-b border-slate-800/80 bg-[#0F1524]">
        <div className="flex items-center gap-1 p-1 bg-[#0B0F19] border border-slate-800 rounded-lg max-w-full overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab("paste")}
            className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === "paste"
                ? "bg-slate-800 text-slate-100"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <Code2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Paste Code / Config</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("github")}
            className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === "github"
                ? "bg-slate-800 text-slate-100"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <Globe className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>GitHub Raw URL</span>
          </button>
        </div>

        {code.trim().length > 0 && activeTab === "paste" && (
          <button
            type="button"
            onClick={onClearCode}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-400 hover:text-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Clear</span>
          </button>
        )}
      </div>

      {/* Tab Content */}
      {activeTab === "paste" ? (
        <div className="flex flex-col">
          {/* Quiet unboxed metadata strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-b border-slate-800/70 bg-[#0D121E] text-xs text-slate-400">
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <span className="text-slate-300 font-medium truncate">
                {detectedLang}
              </span>
              {filename && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-slate-400 truncate max-w-[180px]">
                    {filename}
                  </span>
                </>
              )}
              {isSample && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-amber-300 font-medium">
                    Sample ({sampleLabel || "Example"})
                  </span>
                </>
              )}
            </div>
            <div className="font-mono tabular-nums text-slate-500 shrink-0">
              {lineCount} {lineCount === 1 ? "line" : "lines"}
            </div>
          </div>

          {/* Line-Numbered Code Editor */}
          <div className="relative flex h-[300px] sm:h-[380px] bg-[#0B0F19]">
            <div
              ref={gutterRef}
              aria-hidden="true"
              className="w-11 sm:w-12 py-3.5 pr-2.5 sm:pr-3 text-right font-mono text-xs leading-6 text-slate-600 select-none overflow-hidden bg-[#0D121E] border-r border-slate-800/70 shrink-0 tabular-nums"
            >
              {Array.from({ length: lineCount }, (_, idx) => (
                <div key={idx}>{idx + 1}</div>
              ))}
            </div>

            <textarea
              ref={textareaRef}
              value={code}
              onChange={(e) => onCodeChange(e.target.value)}
              onScroll={handleScrollSync}
              onKeyDown={handleKeyDown}
              spellCheck={false}
              autoCapitalize="off"
              autoComplete="off"
              autoCorrect="off"
              aria-label="Source code or configuration to audit"
              placeholder={
                "Paste React code, API routes, .env variables, Supabase SQL, or Firebase rules here...\n\nTip: Click 'Load Vulnerable Sample' in the header to test an example right away."
              }
              className="code-editor flex-1 w-full h-full py-3.5 px-3 sm:px-4 bg-transparent text-slate-100 placeholder:text-slate-600 font-mono text-[13px] leading-6 resize-none focus:outline-none overflow-auto whitespace-pre"
            />
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleGithubSubmit}
          className="flex flex-col justify-between min-h-[333px] sm:h-[413px] p-4 sm:p-5 bg-[#0B0F19]"
        >
          <div className="space-y-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-100">
                Import a public GitHub file
              </h2>
              <p className="text-sm text-slate-400 mt-1 leading-relaxed">
                Paste either a standard GitHub file link or a raw.githubusercontent.com URL. VibeShield fetches the text safely and loads it into the scanner.
              </p>
            </div>

            <div className="space-y-2">
              <label htmlFor="github-url-input" className="block text-xs font-medium text-slate-300">
                Public GitHub file URL
              </label>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  id="github-url-input"
                  type="url"
                  value={githubUrl}
                  onChange={(e) => setGithubUrl(e.target.value)}
                  placeholder="https://github.com/owner/repo/blob/main/src/App.tsx"
                  className="flex-1 px-3.5 py-2.5 text-sm font-mono bg-[#111827] border border-slate-700/90 rounded-lg text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                />
                <button
                  type="submit"
                  disabled={isFetchingGithub}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 disabled:bg-emerald-500/60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isFetchingGithub ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      <span>Fetching...</span>
                    </>
                  ) : (
                    <>
                      <Download className="w-4 h-4" aria-hidden="true" />
                      <span>Fetch File</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="pt-2 space-y-1.5 text-xs text-slate-400 break-all">
              <div className="font-medium text-slate-300">Supported public formats</div>
              <div>github.com/username/project/blob/main/firestore.rules</div>
              <div>raw.githubusercontent.com/username/project/main/src/api.ts</div>
              <div>gist.github.com/username/gist-id</div>
            </div>
          </div>

          <div className="text-xs text-slate-500 border-t border-slate-800/80 pt-3 mt-4">
            Private repositories are not accessible without credentials; paste private files directly in the code editor tab.
          </div>
        </form>
      )}

      {/* Scan Focus Areas Checklist */}
      <div className="p-4 border-t border-slate-800/90 bg-[#111827] space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-semibold text-slate-300 tracking-wide">
            Scan focus areas
          </h2>
          <span className="text-xs text-slate-500 tabular-nums">
            {selectedFocusAreas.length} of {focusOptions.length} active
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {focusOptions.map((option) => {
            const checked = selectedFocusAreas.includes(option.id);
            return (
              <label
                key={option.id}
                className={`flex items-start gap-2.5 p-2.5 rounded-lg border transition-colors cursor-pointer select-none ${
                  checked
                    ? "bg-[#0F172A] border-slate-700 text-slate-100"
                    : "bg-[#0B0F19]/60 border-slate-800/80 text-slate-400 hover:border-slate-700"
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => onToggleFocusArea(option.id)}
                  className="sr-only"
                />
                <span
                  aria-hidden="true"
                  className={`mt-0.5 w-4 h-4 rounded flex items-center justify-center border shrink-0 transition-colors ${
                    checked
                      ? "bg-emerald-500 border-emerald-500 text-slate-950"
                      : "bg-[#0B0F19] border-slate-600"
                  }`}
                >
                  {checked && <Check className="w-3 h-3 stroke-[3]" />}
                </span>
                <span className="min-w-0">
                  <span className="block text-xs font-medium leading-snug">
                    {option.label}
                  </span>
                  <span className="block text-[11px] text-slate-500 mt-0.5 leading-snug">
                    {option.shortDescription}
                  </span>
                </span>
              </label>
            );
          })}
        </div>

        <div className="pt-2 flex items-center justify-between gap-4">
          <span className="hidden sm:inline text-xs text-slate-500">
            Press <kbd className="px-1.5 py-0.5 font-mono text-[11px] bg-slate-800 border border-slate-700 rounded text-slate-300">Ctrl</kbd> + <kbd className="px-1.5 py-0.5 font-mono text-[11px] bg-slate-800 border border-slate-700 rounded text-slate-300">Enter</kbd> to scan
          </span>

          <button
            type="button"
            onClick={onRunAudit}
            disabled={isScanning}
            className="w-full sm:w-auto sm:ml-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 disabled:bg-emerald-500/60 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 cursor-pointer"
          >
            {isScanning ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>Analyzing Code...</span>
              </>
            ) : hasPreviousAudit ? (
              <>
                <RefreshCw className="w-4 h-4" aria-hidden="true" />
                <span>Rescan Code</span>
              </>
            ) : (
              <>
                <ShieldAlert className="w-4 h-4" aria-hidden="true" />
                <span>Run Security Audit</span>
              </>
            )}
          </button>
        </div>
      </div>
    </section>
  );
}
