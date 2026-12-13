import { AlertTriangle, CheckCircle2, ShieldAlert, ShieldX } from "lucide-react";

interface SecurityGaugeProps {
  score: number;
  riskLevel: string;
}

export function SecurityGauge({ score, riskLevel }: SecurityGaugeProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  const tone =
    clamped >= 80
      ? {
          stroke: "stroke-emerald-400",
          text: "text-emerald-400",
          Icon: CheckCircle2,
        }
      : clamped >= 50
        ? {
            stroke: "stroke-amber-400",
            text: "text-amber-400",
            Icon: AlertTriangle,
          }
        : clamped >= 25
          ? {
              stroke: "stroke-orange-400",
              text: "text-orange-400",
              Icon: ShieldAlert,
            }
          : {
              stroke: "stroke-red-500",
              text: "text-red-400",
              Icon: ShieldX,
            };

  const StatusIcon = tone.Icon;

  return (
    <div className="flex flex-col items-center shrink-0">
      <div className="relative w-28 h-28 flex items-center justify-center">
        <svg className="w-28 h-28 -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            strokeWidth="8"
            className="stroke-slate-800"
          />
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            className={`${tone.stroke} transition-all duration-500 ease-out`}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-display text-2xl font-bold text-slate-100 tabular-nums leading-none">
            {clamped}
          </span>
          <span className="text-[11px] font-mono text-slate-500 mt-1 tabular-nums">
            / 100
          </span>
        </div>
      </div>

      <div className={`mt-2 inline-flex items-center gap-1.5 text-xs font-semibold ${tone.text}`}>
        <StatusIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{riskLevel}</span>
      </div>
    </div>
  );
}
