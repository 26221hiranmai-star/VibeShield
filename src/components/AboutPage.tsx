import {
  Database,
  FileCheck2,
  KeyRound,
  Lock,
  MessageSquareWarning,
  ShieldCheck,
} from "lucide-react";

interface AboutPageProps {
  onGoToAuditor: () => void;
}

export function AboutPage({ onGoToAuditor }: AboutPageProps) {
  return (
    <div className="max-w-5xl mx-auto space-y-10 pb-8">
      {/* Hero Section */}
      <section className="bg-[#111827] border border-slate-800/90 rounded-xl p-6 sm:p-10 space-y-5">
        <div className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-400">
          <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>About VibeShield</span>
        </div>

        <h1 className="font-display text-2xl sm:text-4xl font-bold text-slate-100 leading-tight max-w-3xl [text-wrap:balance]">
          Security clarity for indie builders shipping with AI coding tools
        </h1>

        <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
          AI builders such as Google AI Studio, Lovable, Bolt, and Cursor let anyone turn an idea into a working app in hours. Unfortunately, rapid prototypes often ship with accidental leaks—exposed API keys in browser code, wide-open database rules, or unprotected admin buttons. VibeShield acts as a calm, plain-English security mentor before you share your app with real users.
        </p>

        <div className="pt-2">
          <button
            type="button"
            onClick={onGoToAuditor}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-lg transition-colors cursor-pointer"
          >
            <span>Open Security Auditor</span>
          </button>
        </div>
      </section>

      {/* What VibeShield Checks */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-bold text-slate-100">
          Four blind spots we audit in every file
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-[#111827] border border-slate-800/90 rounded-xl p-5 space-y-2">
            <div className="flex items-center gap-2.5 text-slate-100 font-display font-semibold text-base">
              <KeyRound className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
              <span>Hardcoded Secrets &amp; API Keys</span>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed">
              Detects AI, payment, or database keys pasted straight into frontend components or client config files, and shows how to move them safely behind server routes and environment variables.
            </p>
          </div>

          <div className="bg-[#111827] border border-slate-800/90 rounded-xl p-5 space-y-2">
            <div className="flex items-center gap-2.5 text-slate-100 font-display font-semibold text-base">
              <Database className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
              <span>Database Rules &amp; Queries</span>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed">
              Reviews Firestore security rules, Supabase SQL policies, and backend queries for missing ownership checks or raw string interpolation that could expose private user data.
            </p>
          </div>

          <div className="bg-[#111827] border border-slate-800/90 rounded-xl p-5 space-y-2">
            <div className="flex items-center gap-2.5 text-slate-100 font-display font-semibold text-base">
              <MessageSquareWarning className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
              <span>AI Prompt Injection</span>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed">
              Spots places where untrusted user messages are concatenated straight into privileged system prompts, tool calls, or HTML sinks, helping stop prompt leaks and unsafe outputs.
            </p>
          </div>

          <div className="bg-[#111827] border border-slate-800/90 rounded-xl p-5 space-y-2">
            <div className="flex items-center gap-2.5 text-slate-100 font-display font-semibold text-base">
              <Lock className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
              <span>Frontend Auth Bypasses</span>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed">
              Flags admin checks that only live in React state or localStorage without server verification, ensuring sensitive actions cannot be triggered by editing browser storage.
            </p>
          </div>
        </div>
      </section>

      {/* Transparency & Accuracy Principles */}
      <section className="bg-[#111827] border border-slate-800/90 rounded-xl p-6 sm:p-8 space-y-5">
        <div className="flex items-center gap-2.5">
          <FileCheck2 className="w-5 h-5 text-emerald-400 shrink-0" aria-hidden="true" />
          <h2 className="font-display text-xl font-bold text-slate-100">
            How VibeShield handles your code
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-1">
          <div className="space-y-1.5">
            <h3 className="text-sm font-semibold text-slate-100">Genuine AI analysis</h3>
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
              Every audit and rescan runs live against your submitted code. VibeShield never fabricates passing scores or pre-baked scan results.
            </p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-sm font-semibold text-slate-100">Clear sample labeling</h3>
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
              Built-in vulnerable examples are always tagged as Sample Data in the dashboard, scan history, and exported reports.
            </p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-sm font-semibold text-slate-100">Local scan history</h3>
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
              Your scan history stays inside your own browser storage, and your API key stays protected on the server.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
