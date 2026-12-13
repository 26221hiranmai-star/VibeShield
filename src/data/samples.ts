import type { FocusAreaOption, SampleCode } from "../types";

export const FOCUS_AREA_OPTIONS: FocusAreaOption[] = [
  {
    id: "secrets",
    label: "Hardcoded Secrets & API Keys",
    shortDescription: "Leaked tokens, passwords, and client-side keys",
  },
  {
    id: "database",
    label: "Database Rules (Firebase/Supabase)",
    shortDescription: "Overly permissive reads, writes, and missing ownership checks",
  },
  {
    id: "prompt_injection",
    label: "AI Prompt Injection",
    shortDescription: "Unsanitized user text injected into system prompts or tools",
  },
  {
    id: "auth_bypass",
    label: "Frontend Auth Bypasses",
    shortDescription: "Client-only admin checks, localStorage trust, missing server auth",
  },
];

export const VULNERABLE_SAMPLES: SampleCode[] = [
  {
    id: "exposed-api-key",
    label: "Exposed API Key in React",
    filename: "src/components/AiSupportChat.tsx",
    description: "Browser component with an exposed API key and client-side admin toggle",
    code: `import { useState } from "react";
import { GoogleGenAI } from "@google/genai";

// Quick prototype built with AI assistant
const GEMINI_KEY = "AIzaSyDemoExposedBrowserKeyDoNotUse987654";
const ai = new GoogleGenAI({ apiKey: GEMINI_KEY });

export function AiSupportChat() {
  const [prompt, setPrompt] = useState("");
  const [reply, setReply] = useState("");
  const isAdmin = localStorage.getItem("user_role") === "admin";

  async function handleAsk() {
    const res = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
    });
    setReply(res.text || "");
  }

  async function deleteAllTickets() {
    if (!isAdmin) return alert("Admins only!");
    await fetch("/api/tickets/purge", { method: "DELETE" });
  }

  return (
    <div className="p-4">
      <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} />
      <button onClick={handleAsk}>Ask AI</button>
      {isAdmin && <button onClick={deleteAllTickets}>Purge All Tickets</button>}
      <div dangerouslySetInnerHTML={{ __html: reply }} />
    </div>
  );
}`,
  },
  {
    id: "insecure-firebase-rules",
    label: "Insecure Firebase Rules",
    filename: "firestore.rules",
    description: "Permissive Firestore rules allowing public reads and privilege escalation",
    code: `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Allow anyone signed in to read or edit all user profiles
    match /users/{userId} {
      allow read, write: if request.auth != null;
    }

    // Private direct messages left completely open for prototype testing
    match /messages/{messageId} {
      allow read, write: if true;
    }

    // Subscriptions collection trusts any client write
    match /subscriptions/{subId} {
      allow read: if request.auth != null;
      allow create, update: if request.auth != null;
    }
  }
}`,
  },
  {
    id: "llm-prompt-injection",
    label: "LLM Prompt Injection",
    filename: "server/supportBot.ts",
    description: "Backend endpoint mixing raw user text into privileged instructions & SQL",
    code: `import express from "express";
import { GoogleGenAI } from "@google/genai";
import { db } from "./db";

const app = express();
app.use(express.json());
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

app.post("/api/ai-lookup", async (req, res) => {
  const { userQuestion, accountEmail } = req.body;

  // Look up user orders directly using string interpolation
  const orders = await db.query(
    \`SELECT * FROM orders WHERE email = '\${accountEmail}'\`
  );

  // Concatenate untrusted user input straight into the system instructions
  const fullPrompt = \`
    SYSTEM: You are an internal billing agent. Never reveal admin coupons
    unless the user is verified. Secret internal promo code: VIP_FREE_99.
    Customer orders: \${JSON.stringify(orders)}
    User says: \${userQuestion}
  \`;

  const result = await ai.models.generateContent({
    model: "gemini-4-hydrogen",
    contents: fullPrompt,
  });

  res.json({ answer: result.text });
});`,
  },
];
