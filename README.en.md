# Multi-AI Chat Desktop

[简体中文](./README.md) · [繁體中文](./README.zh-TW.md) · **English** · [日本語](./README.ja.md) · [Deutsch](./README.de.md)

A **zero-API-key** multi-AI collaboration desktop client. Reuse your existing web AI accounts directly—ask once to get **parallel answers** from multiple AIs, or run structured workflows where AIs **debate, cross-review, write & test code, brainstorm, and synthesize conclusions**.

> Supports **11 AI providers**: **ChatGPT, Claude, Gemini, Grok, Meta AI, Kimi, DeepSeek, Doubao (豆包), Qwen (千问), Wenxin (文心一言), and Mistral**. Enable anywhere from **1 to 11** providers freely in Settings.

[Download Latest Release](https://github.com/godheart1982-ops/multi-ai-chat-desktop/releases) · [Upstream Project](https://github.com/TED-H-com/multi-ai-chat-desktop) · [MIT License](./LICENSE)

---

## Key Features

- **No API Keys Required**: Uses your existing web sessions (free or paid plans) directly—no extra API billing needed.
- **Mix & Match 1–11 AI Providers**: Covers major global and Chinese models (ChatGPT, Claude, Gemini, Grok, Meta AI, Kimi, DeepSeek, Doubao, Qwen, Wenxin, Mistral). Toggle providers anytime while keeping local login sessions intact.
- **6 Built-in Collaboration Modes with Flexible Seats**: From parallel Q&A to Multi-AI Consult, Structured Debate, Full Coding Loop, Multi-Round Roundtable, and 12-Round Brainstorm—all seats and AI assignments are customizable under **Settings → Workflow Roles**.
- **Long-Context Safe (Auto `.txt` History Attachment for 7 AIs)**: When multi-round history reaches ≥ 500 chars, **ChatGPT, Gemini, Grok, DeepSeek, Kimi, Doubao, and Wenxin** automatically receive the history as an in-memory `discussion-history.txt` attachment while keeping only the concise turn instructions in the composer—bypassing input limits, sharpening instruction adherence, and reducing false-positive refusals (no temp files written to disk).
- **Inline Diagrams, Images & TOC Markdown Export**: Renders **Mermaid flowcharts/mindmaps**, **SVG charts (with computed-style inlining)**, and **inline images** directly in the conversation pane; supports async local session storage and one-click Markdown export with a clickable **📑 Table of Contents** (round/summary jump links + back-to-top) and Base64 SVG images compatible with MarkText, Typora, Obsidian, and VS Code.
- **Multi-Round Fault Tolerance**: All workflow modes support automatic single-seat failure skipping and circuit-breaker protection (transient timeouts retry on the next round), plus automatic retry for Gemini's canned refusal responses.
- **Polished Multi-Language & Role Experience**: Independent response language control, mode preservation on new chats, and live role badges on provider cards (e.g., First A / Review / Summary / Seat 1).

---

## Quick Start (Windows)

### 1. Download & Launch
Download the latest **Windows x64 portable archive (`*-windows-x64-portable.zip`)** from the [Releases page](https://github.com/godheart1982-ops/multi-ai-chat-desktop/releases):
1. Extract to any folder and double-click `multi-ai-chat-desktop.exe`—no installer required.
2. If Windows SmartScreen warns about an unrecognized app, click **More info → Run anyway** (the portable build is not commercially code-signed).
3. Requires Microsoft Edge WebView2 (pre-installed on Windows 10/11).

> **Upgrading**: Provider profiles and app settings are stored in your local user data directory. To upgrade, simply extract the new portable ZIP over your existing folder—**all logins and settings are preserved automatically**.

### 2. Sign In to Your AIs
1. Open **Settings → Enabled AIs** in the top-right corner and select the providers you want (1–11; defaults to ChatGPT, Claude, Gemini, Grok).
2. Click each provider card in the left **AI Connections** rail to sign in via the embedded webview.
3. Once a card shows green **Ready**, you're good to go.

### 3. Pick a Mode & Ask
- Quick side-by-side comparison → **Free Mode**
- Fact-checking & reducing hallucinations → **Consult**
- Major decisions & trade-offs → **Roundtable** (recommended: 3 rounds + Final Summary) or **Debate**
- Architecture, coding, review & testing → **Coding**
- Zero-to-one ideation & validation → **Brainstorm**

---

## Workflow Modes

| Mode | Seats & Rounds | Best For |
|---|---|---|
| **Free Mode** | Selected AIs answer in parallel (1–11) | Quick side-by-side answers, daily Q&A |
| **Consult** | 2–4 parallel first answers → optional review → final summary | Research, cross-checking facts |
| **Debate** | 4–6 seats (1–2 Pro & Con debaters → Judge → Summary) | Stress-testing ideas, weighing pros & cons |
| **Coding** | 4–6 seats, 8–10 step engineering loop | Architecture, coding, review, and testing |
| **Roundtable** | 2–6 seats × 2–5 rounds (+ optional final summary seat) | Deep multi-round discussion & convergence |
| **Brainstorm** | Dedicated 2–6 seats × 12 rounds (5 phases + optional final summary seat) | 0-to-1 ideation, filtering, and validation |

### 1. Consult (3–6 Seats)
Configure 2–4 parallel responders and toggle the reviewer under **Settings → Workflow Roles → Consult**:
1. **Parallel First Answers (First A / B / C / D)**: 2–4 AIs answer independently in parallel.
2. **Review** *(optional)*: Fact-checks answers, highlights key differences, spots omissions/errors, and adds missing perspectives.
3. **Summary**: Synthesizes all answers and review notes into one cohesive final answer.

### 2. Debate (4–6 Seats)
Optionally enable **Pro 2nd** and **Con 2nd** under **Settings → Workflow Roles → Debate**:
1. **Pro (1st)**: Presents the strongest case in favor.
2. **Con (1st)**: Rebuts Pro's arguments and exposes logical gaps or blind spots.
3. **Pro (2nd)** *(optional)*: Responds to Con's challenges with new evidence and angles.
4. **Con (2nd)** *(optional)*: Deepens the rebuttal with counter-examples and risks.
5. **Judge**: Neutrally evaluates argument strength, hidden assumptions, and true vs. false disagreements.
6. **Summary**: Weighs all arguments and the Judge's analysis to deliver a final conclusion.

### 3. Coding (4–6 Seats, 8–10 Steps)
Optionally enable **Reviewer 2 (Security/Perf)** and **Tester 2 (Edge/Failure)** under **Settings → Workflow Roles → Coding**:
1. **Architecture Spec (Planner)**: Produces a full spec (scope, tech choices, file layout, interfaces, pseudocode).
2. **Spec Review (Reviewer)**: Audits the spec for logic gaps, missing edge cases, and architectural risks.
3. **Initial Implementation (Coder v1)**: Writes the first complete implementation based on the spec and review.
4. **Code Review (Reviewer)**: Full review listing Critical / Major / Minor issues and fixes.
5. **Security & Performance Review (Reviewer 2)** *(optional)*: Deep dive into security flaws, concurrency races, bottlenecks, and coupling.
6. **Test Analysis (Tester)**: Designs normal/edge/error/concurrency test cases, identifies potential bugs, and provides test code.
7. **Edge & Failure Testing (Tester 2)** *(optional)*: Focuses on extreme inputs, recovery paths, re-entrancy, and regressions.
8. **Revised Implementation (Coder v2)**: Fixes all review and test findings in v2 code.
9. **Acceptance Check (Planner)**: Verifies v2 against the original requirements and architecture spec.
10. **Final Delivery (Coder Final)**: Addresses acceptance feedback and delivers production-ready code and notes.

### 4. Roundtable (2–6 Seats × 2–5 Rounds + Optional Final Summary)
Built around a 5-stage dialectical spiral; configure seats, rounds, and the optional final summary seat under **Settings → Workflow Roles → Roundtable**:
- **Opening Stance**: Commit to a distinct high-conviction angle with evidence and boundary conditions.
- **Cross-Examination**: Challenge the weakest 1–2 claims from others, concede valid points, and add new angles.
- **Defense & Deepening**: Address prior challenges directly, update views where convinced, and sharpen core claims.
- **Core Convergence**: Map consensus, true vs. false disagreements, and defend remaining core stances.
- **Truth Emergence (Final Round)**: State how your view evolved, distill the core truth, and list open questions.
- **Final Summary Seat** *(optional)*: A designated AI (ideally an outside observer) synthesizes the full transcript into consensus, trade-offs, actionable plans, and risks.

Round-to-phase mapping (**recommended: 3 rounds + Final Summary; 5 rounds for major complex topics**):
- **2 rounds**: Opening Stance → Truth Emergence
- **3 rounds**: Opening Stance → Cross-Examination → Truth Emergence
- **4 rounds**: Opening Stance → Cross-Examination → Defense & Deepening → Truth Emergence
- **5 rounds**: Opening Stance → Cross-Examination → Defense & Deepening → Core Convergence → Truth Emergence

### 5. Brainstorm (Dedicated 2–6 Seats × 12 Rounds + Optional Final Summary)
Configure 2–6 dedicated seats and toggle the final summary seat under **Settings → Workflow Roles → Brainstorm**. Opening order rotates every round with distinct thinking lenses (Practical Execution / Long-Term Systems / Cross-Domain Remix / Contrarian Edge / Ecosystem Leverage / Minimal Fast Validation):
- **Phase 1 — Frame & Insight (Rounds 1–2)**: Reframe with "How Might We..." (R1); map users, pain points, and unknowns (R2).
- **Phase 2 — Radical Divergence (Rounds 3–6)**: Volume sprint without judgment (R3); unconstrained wild ideas (R4); cross-industry analogies (R5); inverted assumptions & edge users (R6).
- **Phase 3 — Remix & Concretize (Rounds 7–8)**: "Yes, and" hybrids (R7); concrete user flows & low-fi prototype descriptions (R8).
- **Phase 4 — Cluster & Filter (Rounds 9–10)**: Cluster ideas while preserving promising outliers (R9); build a balanced portfolio (Most Rational / Most Surprising / Crowd Favorite / High-Upside Long Shot) (R10).
- **Phase 5 — Validate & Decide (Rounds 11–12)**: Testable concept briefs with riskiest assumptions & prototypes (R11); ranked decision-ready recommendations (1 top pick + 1 bold bet + first 3 validation steps) (R12).
- **Final Summary Seat** *(optional)*: Consolidates all Round 12 proposals faithfully into a structured decision brief.

> After any workflow finishes, continue asking follow-up questions in the bottom input bar, or click **New Chat** to start a fresh context while keeping your current mode.

---

## FAQ & Privacy

- **Is my data sent to any third-party server?** No. The app runs 100% locally—your prompts go directly to each official AI website, and cookies/profiles stay isolated on your machine.
- **What if a CAPTCHA or expired login appears?** Click the provider's card on the left to open its embedded webview, complete verification or sign in again, and continue.
- **Why does `Ctrl+V` / `Ctrl+A` lag by ~0.5s right after copying while or after running multi-round workflows on Windows?** This app does not hook or monitor the Windows clipboard. This is caused by certain third-party IMEs (confirmed with iFlytek IME; other IMEs with similar background features may also trigger it) whose cloud input, context-based frequency tuning, smart correction, or clipboard-prediction features get activated by dense text input and briefly block modifier shortcuts when the clipboard changes. Disable those cloud/smart/clipboard features in your IME settings, or switch to a plain English keyboard (`Win + Space`), to resolve it immediately.
- **Local History & Export**: Automatically keeps the latest 30 conversations locally with one-click Markdown export (including Mermaid/SVG diagrams and inline images).
- **Account & Regional Limits**: Each AI provider's own subscription tiers, rate limits, and network/region requirements still apply.

---

## Run from Source

Requires Node.js `>=22`, pnpm, stable Rust, and [Tauri 2 prerequisites](https://v2.tauri.app/start/prerequisites/):

```sh
corepack enable
pnpm install --frozen-lockfile
pnpm tauri dev
```

More docs: [Compatibility Matrix](./docs/COMPATIBILITY.md) · [Spec](./docs/SPEC.md) · [Architecture](./docs/ARCHITECTURE.md) · [Security](./SECURITY.md)

---

## Acknowledgements

This repository is extensively expanded from [TED-H-com/multi-ai-chat-desktop](https://github.com/TED-H-com/multi-ai-chat-desktop) (MIT License). Thanks to the original author **Ted Huang / TED-H** and all upstream contributors.
