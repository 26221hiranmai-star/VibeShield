import { useEffect, useRef, useState } from "react";
import { ChevronDown, Loader2, Menu, Play, ShieldCheck, X } from "lucide-react";
import type { ActivePage, SampleCode } from "../types";

interface HeaderProps {
  activePage: ActivePage;
  onNavigate: (page: ActivePage) => void;
  historyCount: number;
  samples: SampleCode[];
  onSelectSample: (sample: SampleCode) => void;
  onRunScan: () => void;
  isScanning: boolean;
}

export function Header({
  activePage,
  onNavigate,
  historyCount,
  samples,
  onSelectSample,
  onRunScan,
  isScanning,
}: HeaderProps) {
  const [sampleMenuOpen, setSampleMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setSampleMenuOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setSampleMenuOpen(false);
        setMobileMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  function handleNavClick(page: ActivePage) {
    onNavigate(page);
    setMobileMenuOpen(false);
  }

  return (
    <header className="sticky top-0 z-30 bg-[#0B0F19]/95 backdrop-blur-md border-b border-slate-800/90">
      <div className="max-w-[1440px] mx-auto h-14 sm:h-16 px-4 sm:px-6 flex items-center justify-between gap-4 md:gap-8">
        {/* Zone 1: Brand wordmark */}
        <button
          type="button"
          onClick={() => handleNavClick("auditor")}
          className="flex items-center gap-2.5 text-slate-100 hover:text-white transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded-md px-1 py-1 cursor-pointer"
        >
          <ShieldCheck className="w-6 h-6 text-emerald-400 shrink-0" aria-hidden="true" />
          <span className="font-display text-lg font-bold tracking-tight">VibeShield</span>
        </button>

        {/* Zone 2: Desktop single-line nav links */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6 text-sm font-medium">
          <button
            type="button"
            onClick={() => handleNavClick("auditor")}
            className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activePage === "auditor"
                ? "text-emerald-400 underline underline-offset-8 decoration-2"
                : "text-slate-300 hover:text-white hover:underline underline-offset-8"
            }`}
          >
            Auditor
          </button>

          <button
            type="button"
            onClick={() => handleNavClick("history")}
            className={`py-1 transition-colors whitespace-nowrap shrink-0 tabular-nums cursor-pointer ${
              activePage === "history"
                ? "text-emerald-400 underline underline-offset-8 decoration-2"
                : "text-slate-300 hover:text-white hover:underline underline-offset-8"
            }`}
          >
            Scan History{historyCount > 0 ? ` (${historyCount})` : ""}
          </button>

          <button
            type="button"
            onClick={() => handleNavClick("about")}
            className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activePage === "about"
                ? "text-emerald-400 underline underline-offset-8 decoration-2"
                : "text-slate-300 hover:text-white hover:underline underline-offset-8"
            }`}
          >
            About Us
          </button>
        </nav>

        {/* Zone 3: Actions + Mobile toggle */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <div className="relative hidden sm:block" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setSampleMenuOpen((prev) => !prev)}
              aria-expanded={sampleMenuOpen}
              aria-haspopup="menu"
              className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-200 bg-[#111827] border border-slate-700/80 rounded-lg hover:bg-slate-800/80 hover:border-slate-600 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 cursor-pointer"
            >
              <span>Load Vulnerable Sample</span>
              <ChevronDown
                className={`w-4 h-4 text-slate-400 transition-transform duration-150 ${
                  sampleMenuOpen ? "rotate-180" : ""
                }`}
                aria-hidden="true"
              />
            </button>

            {sampleMenuOpen && (
              <div
                role="menu"
                aria-label="Vulnerable code samples"
                className="absolute right-0 mt-2 w-80 bg-[#111827] border border-slate-700/90 rounded-xl shadow-2xl py-1.5 z-40"
              >
                <div className="px-4 py-1.5 text-[11px] font-medium text-amber-300 border-b border-slate-800/80">
                  Sample Data (Built-in vulnerable examples)
                </div>
                {samples.map((sample) => (
                  <button
                    key={sample.id}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onSelectSample(sample);
                      setSampleMenuOpen(false);
                    }}
                    className="w-full text-left px-4 py-2.5 hover:bg-slate-800/80 transition-colors focus-visible:outline-none focus-visible:bg-slate-800 cursor-pointer"
                  >
                    <div className="text-sm font-medium text-slate-100">{sample.label}</div>
                    <div className="text-xs text-slate-400 mt-0.5 line-clamp-1">
                      {sample.description}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onRunScan}
            disabled={isScanning}
            aria-busy={isScanning}
            className="inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 text-sm font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 disabled:bg-emerald-500/60 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0F19] cursor-pointer"
          >
            {isScanning ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                <span>Scanning...</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current shrink-0" aria-hidden="true" />
                <span>Scan Code</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileMenuOpen}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg bg-[#111827] border border-slate-800 text-slate-200 hover:border-slate-600 transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? (
              <X className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Menu className="w-5 h-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-800/90 bg-[#0F1524] px-4 py-3 space-y-3">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            <button
              type="button"
              onClick={() => handleNavClick("auditor")}
              className={`text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                activePage === "auditor"
                  ? "bg-slate-800 text-emerald-400"
                  : "text-slate-200 hover:bg-slate-800/60"
              }`}
            >
              Auditor
            </button>
            <button
              type="button"
              onClick={() => handleNavClick("history")}
              className={`text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors tabular-nums cursor-pointer ${
                activePage === "history"
                  ? "bg-slate-800 text-emerald-400"
                  : "text-slate-200 hover:bg-slate-800/60"
              }`}
            >
              Scan History{historyCount > 0 ? ` (${historyCount})` : ""}
            </button>
            <button
              type="button"
              onClick={() => handleNavClick("about")}
              className={`text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                activePage === "about"
                  ? "bg-slate-800 text-emerald-400"
                  : "text-slate-200 hover:bg-slate-800/60"
              }`}
            >
              About Us
            </button>
          </nav>

          <div className="sm:hidden pt-2 border-t border-slate-800/80 space-y-1.5">
            <div className="px-3 text-xs font-medium text-amber-300">
              Load Vulnerable Sample (Sample Data)
            </div>
            {samples.map((sample) => (
              <button
                key={sample.id}
                type="button"
                onClick={() => {
                  onSelectSample(sample);
                  setMobileMenuOpen(false);
                }}
                className="w-full text-left px-3 py-2 rounded-lg text-xs font-medium text-slate-200 hover:bg-slate-800/70 transition-colors cursor-pointer"
              >
                {sample.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
