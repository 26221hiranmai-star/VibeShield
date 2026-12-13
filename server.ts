import "dotenv/config";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, Type, ThinkingLevel } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MAX_CODE_LENGTH = 120_000;
const MAX_GITHUB_BYTES = 512_000;

const ALLOWED_GITHUB_HOSTS = new Set([
  "raw.githubusercontent.com",
  "github.com",
  "gist.githubusercontent.com",
  "gist.github.com",
]);

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("MISSING_API_KEY");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function normalizeGitHubUrl(rawInput: string): { resolvedUrl: string; filename: string } {
  const trimmed = rawInput.trim();
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error("Please enter a valid https:// GitHub URL.");
  }

  if (parsed.protocol !== "https:") {
    throw new Error("Only secure https:// GitHub URLs are supported.");
  }

  const host = parsed.hostname.toLowerCase();
  if (!ALLOWED_GITHUB_HOSTS.has(host)) {
    throw new Error(
      "Only public GitHub URLs (github.com, raw.githubusercontent.com, or gist.github.com) are allowed."
    );
  }

  // Convert standard GitHub blob URLs to raw.githubusercontent.com
  // Format: https://github.com/{owner}/{repo}/blob/{ref}/{path...}
  if (host === "github.com") {
    const parts = parsed.pathname.split("/").filter(Boolean);
    if (parts.length >= 5 && parts[2] === "blob") {
      const owner = parts[0];
      const repo = parts[1];
      const rest = parts.slice(3).join("/");
      const resolvedUrl = `https://raw.githubusercontent.com/${owner}/${repo}/${rest}`;
      const filename = parts[parts.length - 1] || "github-file.txt";
      return { resolvedUrl, filename };
    }
    throw new Error(
      "Please paste a direct link to a GitHub file (e.g. github.com/user/repo/blob/main/file.ts) or a raw.githubusercontent.com URL."
    );
  }

  // Convert standard Gist page URLs to raw
  if (host === "gist.github.com") {
    const parts = parsed.pathname.split("/").filter(Boolean);
    if (parts.length >= 2) {
      const cleanPath = parts.slice(0, 2).join("/");
      return {
        resolvedUrl: `https://gist.githubusercontent.com/${cleanPath}/raw`,
        filename: "gist-snippet.txt",
      };
    }
    throw new Error("Please paste a valid public GitHub Gist URL.");
  }

  const pathParts = parsed.pathname.split("/").filter(Boolean);
  const filename = pathParts[pathParts.length - 1] || "github-file.txt";
  return { resolvedUrl: parsed.toString(), filename };
}

const auditResponseSchema = {
  type: Type.OBJECT,
  properties: {
    securityScore: {
      type: Type.INTEGER,
      description:
        "Overall security score from 0 (worst, critical vulnerabilities) to 100 (completely secure).",
    },
    riskLevel: {
      type: Type.STRING,
      description:
        "One of: 'Safe', 'Low Risk', 'Moderate Risk', 'High Risk', 'Critical Risk'.",
    },
    summary: {
      type: Type.STRING,
      description:
        "A single plain-English sentence summarizing the overall security posture and biggest risk for a non-coder.",
    },
    detectedLanguage: {
      type: Type.STRING,
      description:
        "Detected file type or language, e.g., 'TypeScript / React', 'Firestore Rules', 'Express / Node.js', 'SQL / Supabase', '.env Config'.",
    },
    scoreBreakdown: {
      type: Type.OBJECT,
      description:
        "Four category security sub-scores from 0 to 100 reflecting how well the file handles each area.",
      properties: {
        secretsProtection: {
          type: Type.INTEGER,
          description: "0-100 score for keeping API keys, tokens, and secrets off the client and out of code.",
        },
        databaseSecurity: {
          type: Type.INTEGER,
          description: "0-100 score for database rules, ownership checks, and safe parameterized queries.",
        },
        promptAndInputSafety: {
          type: Type.INTEGER,
          description: "0-100 score for prompt injection defense, input validation, and safe rendering.",
        },
        authAndSessionHygiene: {
          type: Type.INTEGER,
          description: "0-100 score for server-side authentication, authorization, and role checks.",
        },
      },
      required: [
        "secretsProtection",
        "databaseSecurity",
        "promptAndInputSafety",
        "authAndSessionHygiene",
      ],
    },
    vulnerabilities: {
      type: Type.ARRAY,
      description: "List of detected security vulnerabilities ordered from most severe to least severe.",
      items: {
        type: Type.OBJECT,
        properties: {
          id: {
            type: Type.STRING,
            description: "Unique short identifier like 'vuln-1'.",
          },
          title: {
            type: Type.STRING,
            description:
              "Clear, plain-English title describing the bug without heavy jargon.",
          },
          severity: {
            type: Type.STRING,
            description: "One of: 'Critical', 'High', 'Medium', 'Low'.",
          },
          category: {
            type: Type.STRING,
            description:
              "One of: 'Hardcoded Secrets & API Keys', 'Database Rules (Firebase/Supabase)', 'AI Prompt Injection', 'Frontend Auth Bypasses', or 'General App Security'.",
          },
          lineRange: {
            type: Type.STRING,
            description: "Line location in the provided code, e.g., 'Line 12' or 'Lines 14-19'.",
          },
          impactScope: {
            type: Type.STRING,
            description:
              "Short exposure scope label, e.g., 'Public Internet Exposure', 'Any Signed-In User', 'API Quota & Billing Risk', or 'Admin Privilege Escalation'.",
          },
          whyItMatters: {
            type: Type.STRING,
            description:
              "Plain-English explanation of the real-world impact for a beginner builder (e.g., 'Anyone can copy this key and drain your API credits' or 'Any signed-in user can read other people's private data').",
          },
          detailedExplanation: {
            type: Type.STRING,
            description:
              "Detailed 2-4 sentence beginner-friendly walkthrough explaining exactly how someone could exploit this flaw, why AI tools commonly generate it, and how the recommended pattern stops it.",
          },
          vulnerableSnippet: {
            type: Type.STRING,
            description: "The exact vulnerable lines copied from the user's code.",
          },
          fixExplanation: {
            type: Type.STRING,
            description: "One plain-English sentence explaining how the fix protects the app.",
          },
          secureFix: {
            type: Type.STRING,
            description: "Copy-pasteable secure replacement code snippet.",
          },
        },
        required: [
          "id",
          "title",
          "severity",
          "category",
          "lineRange",
          "impactScope",
          "whyItMatters",
          "detailedExplanation",
          "vulnerableSnippet",
          "fixExplanation",
          "secureFix",
        ],
      },
    },
    recommendations: {
      type: Type.ARRAY,
      description:
        "3 to 5 prioritized, actionable next-step security recommendations tailored to this specific file and architecture.",
      items: {
        type: Type.OBJECT,
        properties: {
          id: {
            type: Type.STRING,
            description: "Short ID like 'rec-1'.",
          },
          title: {
            type: Type.STRING,
            description: "Concise action title, e.g., 'Move Gemini calls into an Express /api route'.",
          },
          priority: {
            type: Type.STRING,
            description: "One of: 'Immediate', 'Recommended', 'Hardening'.",
          },
          actionSteps: {
            type: Type.STRING,
            description: "Clear 1-2 sentence instruction telling the builder exactly what to do.",
          },
          benefit: {
            type: Type.STRING,
            description: "Plain-English benefit gained once this recommendation is applied.",
          },
        },
        required: ["id", "title", "priority", "actionSteps", "benefit"],
      },
    },
    patchedFile: {
      type: Type.STRING,
      description:
        "The complete rewritten version of the user's entire input with all security fixes cleanly applied and helpful brief comments where environment variables or backend routes are needed.",
    },
  },
  required: [
    "securityScore",
    "riskLevel",
    "summary",
    "detectedLanguage",
    "scoreBreakdown",
    "vulnerabilities",
    "recommendations",
    "patchedFile",
  ],
};

function extractErrorDetails(err: unknown): { status: number; message: string } {
  const rawMessage = err instanceof Error ? err.message : String(err);

  if (rawMessage === "MISSING_API_KEY") {
    return {
      status: 500,
      message:
        "Gemini API key is not configured on the server. Please add GEMINI_API_KEY in Settings > Secrets.",
    };
  }
  if (rawMessage.includes("API_KEY_INVALID") || rawMessage.includes("PERMISSION_DENIED") || rawMessage.includes("403")) {
    return {
      status: 403,
      message:
        "The configured Gemini API key was rejected. Please verify GEMINI_API_KEY in Settings > Secrets.",
    };
  }
  if (rawMessage.includes("RESOURCE_EXHAUSTED") || rawMessage.includes("429")) {
    return {
      status: 429,
      message:
        "Rate limit reached on the Gemini API. Please wait a moment and try again.",
    };
  }
  return {
    status: 500,
    message: "Security audit failed due to an unexpected AI service error. Please try again.",
  };
}

async function createServer() {
  const app = express();
  app.set("trust proxy", true);
  app.use(express.json({ limit: "2mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.post("/api/fetch-github", async (req, res) => {
    try {
      const urlInput = typeof req.body?.url === "string" ? req.body.url : "";
      if (!urlInput.trim()) {
        res.status(400).json({ error: "Please enter a GitHub file URL." });
        return;
      }

      const { resolvedUrl, filename } = normalizeGitHubUrl(urlInput);

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10_000);

      let upstream: Response;
      try {
        upstream = await fetch(resolvedUrl, {
          signal: controller.signal,
          redirect: "error",
          headers: {
            Accept: "text/plain, text/*, application/json, */*",
            "User-Agent": "VibeShield-Auditor/1.0",
          },
        });
      } finally {
        clearTimeout(timeoutId);
      }

      if (!upstream.ok) {
        if (upstream.status === 404) {
          res.status(404).json({
            error: "File not found on GitHub. Make sure the repository is public and the URL points to an existing file.",
          });
          return;
        }
        res.status(502).json({
          error: `Could not fetch file from GitHub (status ${upstream.status}).`,
        });
        return;
      }

      const contentType = upstream.headers.get("content-type") || "";
      if (contentType.includes("text/html")) {
        res.status(400).json({
          error: "That link returned a web page instead of raw code. Please link directly to a file.",
        });
        return;
      }

      const text = await upstream.text();
      if (text.length > MAX_GITHUB_BYTES) {
        res.status(413).json({
          error: "File is too large to audit in one pass (limit is 500 KB).",
        });
        return;
      }

      if (!text.trim()) {
        res.status(400).json({ error: "The fetched GitHub file is empty." });
        return;
      }

      res.json({
        content: text,
        filename,
        resolvedUrl,
      });
    } catch (err) {
      const message =
        err instanceof Error && err.name === "AbortError"
          ? "Request to GitHub timed out. Please try again."
          : err instanceof Error
            ? err.message
            : "Failed to fetch GitHub URL.";
      res.status(400).json({ error: message });
    }
  });

  app.post("/api/audit", async (req, res) => {
    try {
      const code: string = typeof req.body?.code === "string" ? req.body.code : "";
      const focusAreas: string[] = Array.isArray(req.body?.focusAreas)
        ? req.body.focusAreas.filter((item: unknown): item is string => typeof item === "string")
        : [];
      const filename: string = typeof req.body?.filename === "string" ? req.body.filename.slice(0, 120) : "";

      if (!code.trim()) {
        res.status(400).json({ error: "Please paste some code or configuration before running an audit." });
        return;
      }

      if (code.length > MAX_CODE_LENGTH) {
        res.status(413).json({
          error: "Code input is too long. Please keep audits under 120,000 characters.",
        });
        return;
      }

      const numberedCode = code
        .split("\n")
        .map((line, idx) => `${idx + 1} | ${line}`)
        .join("\n");

      const focusList =
        focusAreas.length > 0
          ? focusAreas.join(", ")
          : "Hardcoded Secrets & API Keys, Database Rules (Firebase/Supabase), AI Prompt Injection, Frontend Auth Bypasses";

      const systemInstruction = [
        "You are VibeShield, a friendly senior application security engineer mentoring a beginner indie builder or non-coder who creates apps with AI tools (such as Google AI Studio, Lovable, Bolt, and Cursor).",
        "Analyze the user's code or configuration file to detect vulnerabilities specifically common in AI-generated ('vibe-coded') apps.",
        `Prioritize these selected scan focus areas: ${focusList}. Also catch any other critical security risks present in the file.`,
        "Keep every explanation approachable and written in plain English. Avoid heavy security jargon (never cite CWE IDs or opaque scanner codes). Always explain the concrete real-world impact in `whyItMatters` and provide a clear 2-4 sentence beginner walkthrough in `detailedExplanation` explaining how the attack works and why the fix prevents it.",
        "Always populate `scoreBreakdown` accurately (0-100 per category: secretsProtection, databaseSecurity, promptAndInputSafety, authAndSessionHygiene). If a category has no issues or is not applicable without flaws, score it 90-100; if it has severe flaws, score it proportionally low.",
        "Always provide 3 to 5 practical, prioritized `recommendations` tailored to the submitted code (e.g., environment variable handling, server proxy routes, Firestore rules hardening, parameterized queries).",
        "Scoring rubric: 90-100 = Safe (no meaningful vulnerabilities found—e.g. when the user has already applied fixes and rescans clean code); 70-89 = Low Risk (minor hardening suggestions); 45-69 = Moderate Risk; 20-44 = High Risk; 0-19 = Critical Risk (exposed secrets, open database rules, direct prompt/SQL injection, or client-only admin bypasses).",
        "Always return accurate lineRange references matching the numbered lines provided.",
        "Always produce a complete, working, secure `patchedFile` containing the user's entire file rewritten with every vulnerability fixed cleanly—do not truncate or replace sections with '...' placeholders.",
      ].join("\n\n");

      const userPrompt = [
        filename ? `Filename: ${filename}` : "Filename: user-snippet",
        `Focus areas enabled: ${focusList}`,
        "Line-numbered source code to audit:",
        "```",
        numberedCode,
        "```",
      ].join("\n\n");

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: userPrompt,
        config: {
          systemInstruction,
          responseMimeType: "application/json",
          responseSchema: auditResponseSchema,
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.MEDIUM,
          },
        },
      });

      const rawText = (response.text ?? "").trim();
      if (!rawText) {
        res.status(502).json({ error: "Received an empty response from the AI auditor. Please try again." });
        return;
      }

      let parsed: Record<string, unknown>;
      try {
        parsed = JSON.parse(rawText) as Record<string, unknown>;
      } catch {
        res.status(502).json({ error: "Could not parse structured audit response. Please try again." });
        return;
      }

      res.json(parsed);
    } catch (err) {
      const { status, message } = extractErrorDetails(err);
      res.status(status).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`VibeShield server running at http://localhost:${PORT}`);
  });
}

createServer();
