export interface DiffLine {
  kind: "same" | "removed" | "added";
  beforeLine: number | null;
  afterLine: number | null;
  text: string;
}

export interface SideBySideRow {
  left: { lineNumber: number | null; text: string; kind: "same" | "removed" | "empty" };
  right: { lineNumber: number | null; text: string; kind: "same" | "added" | "empty" };
}

export function computeLineDiff(beforeText: string, afterText: string): {
  lines: DiffLine[];
  addedCount: number;
  removedCount: number;
} {
  const beforeLines = beforeText.replace(/\r\n/g, "\n").split("\n");
  const afterLines = afterText.replace(/\r\n/g, "\n").split("\n");

  const n = beforeLines.length;
  const m = afterLines.length;

  // Guard against huge O(N*M) DP matrices on very large files
  if (n * m > 250_000) {
    const lines: DiffLine[] = [];
    const maxLen = Math.max(n, m);
    let addedCount = 0;
    let removedCount = 0;
    for (let i = 0; i < maxLen; i++) {
      const b = i < n ? beforeLines[i] : undefined;
      const a = i < m ? afterLines[i] : undefined;
      if (b === a && b !== undefined) {
        lines.push({ kind: "same", beforeLine: i + 1, afterLine: i + 1, text: b });
      } else {
        if (b !== undefined) {
          lines.push({ kind: "removed", beforeLine: i + 1, afterLine: null, text: b });
          removedCount++;
        }
        if (a !== undefined) {
          lines.push({ kind: "added", beforeLine: null, afterLine: i + 1, text: a });
          addedCount++;
        }
      }
    }
    return { lines, addedCount, removedCount };
  }

  // Standard LCS dynamic programming table
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      if (beforeLines[i] === afterLines[j]) {
        dp[i][j] = dp[i + 1][j + 1] + 1;
      } else {
        dp[i][j] = dp[i + 1][j] >= dp[i][j + 1] ? dp[i + 1][j] : dp[i][j + 1];
      }
    }
  }

  const lines: DiffLine[] = [];
  let i = 0;
  let j = 0;
  let addedCount = 0;
  let removedCount = 0;

  while (i < n && j < m) {
    if (beforeLines[i] === afterLines[j]) {
      lines.push({
        kind: "same",
        beforeLine: i + 1,
        afterLine: j + 1,
        text: beforeLines[i],
      });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      lines.push({
        kind: "removed",
        beforeLine: i + 1,
        afterLine: null,
        text: beforeLines[i],
      });
      removedCount++;
      i++;
    } else {
      lines.push({
        kind: "added",
        beforeLine: null,
        afterLine: j + 1,
        text: afterLines[j],
      });
      addedCount++;
      j++;
    }
  }

  while (i < n) {
    lines.push({
      kind: "removed",
      beforeLine: i + 1,
      afterLine: null,
      text: beforeLines[i],
    });
    removedCount++;
    i++;
  }

  while (j < m) {
    lines.push({
      kind: "added",
      beforeLine: null,
      afterLine: j + 1,
      text: afterLines[j],
    });
    addedCount++;
    j++;
  }

  return { lines, addedCount, removedCount };
}

export function toSideBySideRows(diffLines: DiffLine[]): SideBySideRow[] {
  const rows: SideBySideRow[] = [];
  let idx = 0;

  while (idx < diffLines.length) {
    const current = diffLines[idx];
    if (current.kind === "same") {
      rows.push({
        left: { lineNumber: current.beforeLine, text: current.text, kind: "same" },
        right: { lineNumber: current.afterLine, text: current.text, kind: "same" },
      });
      idx++;
      continue;
    }

    const removedChunk: DiffLine[] = [];
    const addedChunk: DiffLine[] = [];

    while (idx < diffLines.length && diffLines[idx].kind !== "same") {
      if (diffLines[idx].kind === "removed") {
        removedChunk.push(diffLines[idx]);
      } else {
        addedChunk.push(diffLines[idx]);
      }
      idx++;
    }

    const pairCount = Math.max(removedChunk.length, addedChunk.length);
    for (let k = 0; k < pairCount; k++) {
      const rem = removedChunk[k];
      const add = addedChunk[k];
      rows.push({
        left: rem
          ? { lineNumber: rem.beforeLine, text: rem.text, kind: "removed" }
          : { lineNumber: null, text: "", kind: "empty" },
        right: add
          ? { lineNumber: add.afterLine, text: add.text, kind: "added" }
          : { lineNumber: null, text: "", kind: "empty" },
      });
    }
  }

  return rows;
}
