import { jsPDF } from "jspdf";
import type { AuditResult } from "../types";

interface PdfReportOptions {
  filename?: string;
  isSample?: boolean;
  sampleLabel?: string;
}

export function downloadPdfReport(audit: AuditResult, options: PdfReportOptions = {}): string {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 44;
  const maxWidth = pageWidth - margin * 2;
  let y = 48;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 48) {
      doc.addPage();
      y = 48;
    }
  };

  const writeWrapped = (
    text: string,
    opts: {
      size?: number;
      bold?: boolean;
      mono?: boolean;
      color?: [number, number, number];
      indent?: number;
      lineHeight?: number;
    } = {}
  ) => {
    const size = opts.size ?? 10;
    const lineHeight = opts.lineHeight ?? size * 1.42;
    const indent = opts.indent ?? 0;
    const color = opts.color ?? [30, 41, 59];

    doc.setFont(opts.mono ? "courier" : "helvetica", opts.bold ? "bold" : "normal");
    doc.setFontSize(size);
    doc.setTextColor(color[0], color[1], color[2]);

    const lines = doc.splitTextToSize(text || "", maxWidth - indent) as string[];
    for (const line of lines) {
      ensureSpace(lineHeight);
      doc.text(line, margin + indent, y);
      y += lineHeight;
    }
  };

  // Header Banner
  doc.setFillColor(11, 15, 25);
  doc.rect(0, 0, pageWidth, 88, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(52, 211, 153);
  doc.text("VibeShield Security Audit Report", margin, 38);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(203, 213, 225);
  const targetLabel = options.filename?.trim() || "Pasted Snippet";
  const sampleNote = options.isSample
    ? `  |  SAMPLE DATA (${options.sampleLabel || "Built-in Vulnerable Sample"})`
    : "";
  const timestamp = new Date().toLocaleString();
  doc.text(`Target: ${targetLabel} (${audit.detectedLanguage})${sampleNote}`, margin, 57);
  doc.text(`Generated: ${timestamp}`, margin, 72);

  y = 112;

  // Score Summary Box
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(margin, y, maxWidth, 74, 6, 6, "FD");

  const scoreColor: [number, number, number] =
    audit.securityScore >= 80
      ? [16, 185, 129]
      : audit.securityScore >= 50
        ? [217, 119, 6]
        : [220, 38, 38];

  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.setTextColor(scoreColor[0], scoreColor[1], scoreColor[2]);
  doc.text(`${audit.securityScore}/100`, margin + 16, y + 34);

  doc.setFontSize(10);
  doc.text(audit.riskLevel, margin + 16, y + 52);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(30, 41, 59);
  const summaryLines = doc.splitTextToSize(audit.summary, maxWidth - 135) as string[];
  doc.text(summaryLines.slice(0, 3), margin + 120, y + 26);

  y += 92;

  // Score Breakdown
  if (audit.scoreBreakdown) {
    writeWrapped("Category Score Breakdown", { size: 12, bold: true, color: [15, 23, 42] });
    y += 4;
    const rows: [string, number][] = [
      ["Secrets Protection", audit.scoreBreakdown.secretsProtection],
      ["Database & Access Rules", audit.scoreBreakdown.databaseSecurity],
      ["Prompt & Input Safety", audit.scoreBreakdown.promptAndInputSafety],
      ["Auth & Session Hygiene", audit.scoreBreakdown.authAndSessionHygiene],
    ];
    for (const [label, val] of rows) {
      writeWrapped(`- ${label}: ${val}/100`, { size: 10, color: [51, 65, 85], indent: 8 });
    }
    y += 10;
  }

  // Automatic Recommendations
  if (audit.recommendations && audit.recommendations.length > 0) {
    ensureSpace(40);
    writeWrapped("Automatic Security Recommendations", {
      size: 13,
      bold: true,
      color: [15, 23, 42],
    });
    y += 4;
    audit.recommendations.forEach((rec, index) => {
      ensureSpace(44);
      writeWrapped(`${index + 1}. [${rec.priority}] ${rec.title}`, {
        size: 10.5,
        bold: true,
        color: [15, 23, 42],
      });
      writeWrapped(`Action: ${rec.actionSteps}`, {
        size: 9.5,
        color: [51, 65, 85],
        indent: 12,
      });
      writeWrapped(`Benefit: ${rec.benefit}`, {
        size: 9.5,
        color: [16, 120, 85],
        indent: 12,
      });
      y += 6;
    });
    y += 8;
  }

  // Detailed Findings
  ensureSpace(40);
  writeWrapped(
    `Detected Vulnerabilities (${audit.vulnerabilities.length})`,
    { size: 13, bold: true, color: [15, 23, 42] }
  );
  y += 6;

  if (audit.vulnerabilities.length === 0) {
    writeWrapped("No significant security vulnerabilities were detected in this scan.", {
      size: 10,
      color: [16, 120, 85],
    });
  } else {
    audit.vulnerabilities.forEach((vuln, idx) => {
      ensureSpace(70);
      writeWrapped(
        `${idx + 1}. [${vuln.severity}] ${vuln.title}`,
        { size: 11, bold: true, color: [15, 23, 42] }
      );
      writeWrapped(
        `Category: ${vuln.category}  |  Location: ${vuln.lineRange}  |  Exposure: ${vuln.impactScope || "Application"}`,
        { size: 9, color: [100, 116, 139] }
      );
      y += 2;
      writeWrapped(`Why this matters: ${vuln.whyItMatters}`, {
        size: 9.5,
        color: [30, 41, 59],
      });
      if (vuln.detailedExplanation) {
        writeWrapped(`Deep dive: ${vuln.detailedExplanation}`, {
          size: 9.5,
          color: [51, 65, 85],
        });
      }
      if (vuln.vulnerableSnippet?.trim()) {
        y += 2;
        writeWrapped("Vulnerable code:", { size: 9, bold: true, color: [185, 28, 28] });
        writeWrapped(vuln.vulnerableSnippet.trim(), {
          size: 8.5,
          mono: true,
          color: [127, 29, 29],
          indent: 8,
          lineHeight: 12,
        });
      }
      if (vuln.secureFix?.trim()) {
        y += 2;
        writeWrapped(`Recommended fix (${vuln.fixExplanation}):`, {
          size: 9,
          bold: true,
          color: [4, 120, 87],
        });
        writeWrapped(vuln.secureFix.trim(), {
          size: 8.5,
          mono: true,
          color: [6, 95, 70],
          indent: 8,
          lineHeight: 12,
        });
      }
      y += 10;
    });
  }

  // Full Patched File Appendix
  if (audit.patchedFile?.trim()) {
    doc.addPage();
    y = 48;
    writeWrapped("Appendix: Complete Patched File", {
      size: 13,
      bold: true,
      color: [15, 23, 42],
    });
    y += 6;
    writeWrapped(audit.patchedFile.trim(), {
      size: 8.2,
      mono: true,
      color: [30, 41, 59],
      lineHeight: 11.5,
    });
  }

  const safeSlug = (options.filename || "vibeshield")
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase();
  const outName = `${safeSlug || "vibeshield"}-security-report.pdf`;
  doc.save(outName);
  return outName;
}
