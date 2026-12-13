# 🛡️ VibeShield – AI Security Auditor

## About the Project
VibeShield is an AI-powered security auditing application designed to help developers identify potential security vulnerabilities in code and configuration files and improve application security.

## Objectives
- Identify potential security vulnerabilities
- Perform AI-assisted security analysis
- Categorize security risks across Secrets, Database Rules, Prompt Safety, and Auth Hygiene
- Provide actionable security recommendations and code fixes
- Improve application security awareness

## Features
- **AI-Powered Security Auditing:** Scan pasted code snippets, configuration files, or GitHub Raw URLs
- **0–100 Security Score & Category Breakdown:** Visualizes overall risk alongside Secrets Protection, Database & Access Rules, Prompt & Input Safety, and Auth & Session Hygiene
- **Before-and-After Diff & Rescan:** Compare vulnerable vs. patched code and re-verify fixes
- **Scan History & Report Exports:** Review past scans and export detailed reports as PDF, Markdown, or checklists

## Technologies Used
- TypeScript & React
- Node.js & Express
- Vite
- Google AI Studio (Gemini API)
- Git & GitHub

## Project Structure
```text
VibeShield/
├── src/
│   ├── components/
│   ├── data/
│   └── utils/
├── server.ts
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── .env.example
└── README.md
