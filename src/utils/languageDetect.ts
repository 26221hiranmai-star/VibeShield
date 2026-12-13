import type { AuditResult, Severity } from "../types";

export function detectLanguage(code: string, filename?: string): string {
  const name = (filename || "").toLowerCase();
  if (name.endsWith(".rules") || /rules_version\s*=/.test(code) || /service\s+cloud\.firestore/.test(code)) {
    return "Firestore Rules";
  }
  if (name.endsWith(".env") || name.includes(".env.") || /^[A-Z0-9_]{3,}=.+$/m.test(code)) {
    return ".env Config";
  }
  if (name.endsWith(".sql") || /\b(CREATE\s+POLICY|ENABLE\s+ROW\s+LEVEL\s+SECURITY|SELECT\s+.+\s+FROM)\b/i.test(code)) {
    return "SQL / Supabase";
  }
  if (name.endsWith(".tsx") || (/\bfrom\s+["']react["']/.test(code) && /<[A-Za-z]/.test(code))) {
    return "TypeScript / React";
  }
  if (name.endsWith(".jsx") || (/\buseState\b|\buseEffect\b/.test(code) && /<[A-Za-z]/.test(code))) {
    return "JavaScript / React";
  }
  if (name.endsWith(".ts") || /\binterface\s+\w+|\btype\s+\w+\s*=|:\s*(string|number|boolean)\b/.test(code)) {
    return "TypeScript";
  }
  if (name.endsWith(".py") || /\bdef\s+\w+\(|^\s*import\s+\w+/m.test(code) && !/;\s*$/m.test(code)) {
    return "Python";
  }
  if (name.endsWith(".json") || (code.trim().startsWith("{") && code.trim().endsWith("}"))) {
    return "JSON Config";
  }
  if (name.endsWith(".js") || /\b(const|let|async\s+function|express\(\)|module\.exports)\b/.test(code)) {
    return "JavaScript";
  }
  return "Plain Text / Config";
}

export function getPatchedFilename(originalFilename: string, detectedLanguage: string): string {
  if (originalFilename && originalFilename.trim()) {
    const base = originalFilename.split("/").pop() || originalFilename;
    return base.startsWith("patched-") ? base : `patched-${base}`;
  }
  const lower = detectedLanguage.toLowerCase();
  if (lower.includes("firestore")) return "patched-firestore.rules";
  if (lower.includes("react") && lower.includes("typescript")) return "patched-Component.tsx";
  if (lower.includes("react")) return "patched-Component.jsx";
  if (lower.includes("typescript")) return "patched-code.ts";
  if (lower.includes("javascript")) return "patched-code.js";
  if (lower.includes("sql")) return "patched-schema.sql";
  if (lower.includes(".env")) return "patched.env.example";
  if (lower.includes("python")) return "patched-app.py";
  if (lower.includes("json")) return "patched-config.json";
  return "patched-code.txt";
}

export function severityWeight(severity: Severity): number {
  switch (severity) {
    case "Critical":
      return 0;
    case "High":
      return 1;
    case "Medium":
      return 2;
    case "Low":
      return 3;
    default:
      return 4;
  }
}

export function buildMarkdownReport(
  audit: AuditResult,
  filename?: string,
  options?: { isSample?: boolean; sampleLabel?: string }
): string {
  const lines: string[] = [];
  const targetName = filename?.trim() ? filename.trim() : "Pasted Snippet";

  lines.push(`# VibeShield Security Audit Report`);
  lines.push("");
  lines.push(`- **Target:** \`${targetName}\` (${audit.detectedLanguage})`);
  if (options?.isSample) {
    lines.push(`- **Source Type:** Sample Data (${options.sampleLabel || "Built-in Vulnerable Sample"})`);
  }
  lines.push(`- **Security Score:** ${audit.securityScore}/100 (${audit.riskLevel})`);
  lines.push(`- **Summary:** ${audit.summary}`);
  lines.push("");

  if (audit.scoreBreakdown) {
    lines.push("## Category Score Breakdown");
    lines.push("");
    lines.push(`- **Secrets Protection:** ${audit.scoreBreakdown.secretsProtection}/100`);
    lines.push(`- **Database & Access Rules:** ${audit.scoreBreakdown.databaseSecurity}/100`);
    lines.push(`- **Prompt & Input Safety:** ${audit.scoreBreakdown.promptAndInputSafety}/100`);
    lines.push(`- **Auth & Session Hygiene:** ${audit.scoreBreakdown.authAndSessionHygiene}/100`);
    lines.push("");
  }

  if (audit.recommendations && audit.recommendations.length > 0) {
    lines.push("## Automatic Security Recommendations");
    lines.push("");
    audit.recommendations.forEach((rec, idx) => {
      lines.push(`- **[${rec.priority}] ${idx + 1}. ${rec.title}** — ${rec.actionSteps} *(Benefit: ${rec.benefit})*`);
    });
    lines.push("");
  }

  if (audit.vulnerabilities.length === 0) {
    lines.push("## Findings");
    lines.push("");
    lines.push("No significant security vulnerabilities were detected in this file.");
    lines.push("");
  } else {
    lines.push(`## Action Checklist (${audit.vulnerabilities.length} Issues Found)`);
    lines.push("");

    audit.vulnerabilities.forEach((vuln, idx) => {
      lines.push(`### [ ] ${idx + 1}. [${vuln.severity}] ${vuln.title}`);
      lines.push(`- **Category:** ${vuln.category}`);
      lines.push(`- **Location:** ${vuln.lineRange}`);
      if (vuln.impactScope) {
        lines.push(`- **Exposure:** ${vuln.impactScope}`);
      }
      lines.push(`- **Why it matters:** ${vuln.whyItMatters}`);
      if (vuln.detailedExplanation) {
        lines.push(`- **Detailed explanation:** ${vuln.detailedExplanation}`);
      }
      lines.push(`- **Recommended fix:** ${vuln.fixExplanation}`);
      lines.push("");
      lines.push("**Vulnerable code:**");
      lines.push("```");
      lines.push(vuln.vulnerableSnippet.trim());
      lines.push("```");
      lines.push("");
      lines.push("**Secure replacement:**");
      lines.push("```");
      lines.push(vuln.secureFix.trim());
      lines.push("```");
      lines.push("");
    });
  }

  lines.push("## Full Patched File");
  lines.push("");
  lines.push("```");
  lines.push(audit.patchedFile.trim());
  lines.push("```");
  lines.push("");

  return lines.join("\n");
}
