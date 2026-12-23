# ScamAutopsy

![ScamAutopsy — Open-source scam message checker highlighting Urgency, Fear, and Fake link markers](docs/banner.jpg)

**A local-first, privacy-first forensic X-ray for scam messages, phishing URLs, and social engineering attacks.**

Instead of returning an opaque "scam / not scam" badge, ScamAutopsy dissects suspicious SMS, WhatsApp, email, social media, and call-script messages directly in your browser or terminal—highlighting the exact psychological manipulation tactics being used, analyzing URLs mathematically, redacting personal data before sharing, and generating jurisdiction-aware incident reports.

---

## Why ScamAutopsy Is Different

Most scam checkers either send your private messages to a third-party cloud API or hide their reasoning behind a black-box score. ScamAutopsy is built around transparency, zero-trust privacy, and practical recovery:

- **Forensic Manipulation X-Ray** — Pinpoints exact, non-overlapping evidence spans across 8 manipulation tactics (`urgency`, `authority`, `fear`, `secrecy`, `greed`, `advance_fee`, `emotional`, `technical_trap`), ranked by severity and explained in plain language.
- **Mathematical URL Forensics Lab** — Inspects extracted links with zero network requests: Unicode homoglyph detection (e.g., Cyrillic lookalikes), Levenshtein-distance typosquatting, subdomain spoofing, Shannon entropy scoring for randomly generated domains, raw IP URLs, and URL shorteners.
- **PII-Redacted Community Warning Poster** — Automatically masks sensitive data (phone numbers, emails, UPI IDs, card/account numbers, government IDs such as Aadhaar/SSN, explicit OTP codes, and URLs) so you can warn family or post alerts safely without leaking personal details.
- **Jurisdiction-Aware Complaint Drafter** — Produces structured complaint drafts, bank-freeze notes, and family alert messages tailored for `IN` (1930 / Cybercrime Portal), `US` (FTC), `UK` (Action Fraud), `EU`, and `GLOBAL` reporting channels.
- **Scam Dojo Immunity Trainer** — Practice spotting real-world attack archetypes—digital arrest, UPI QR receive traps, bank KYC phishing, fake jobs/internships, courier customs, utility disconnection, remote-access takeover, investment/crypto lures, rental advances, and emergency impersonation—alongside benign control messages to sharpen pattern recognition.
- **100% Offline Local-First Core + Optional BYO-Key AI** — Every deterministic forensic check runs completely locally with zero outbound requests (`meta.localOnly === true`). Optionally bring your own API key (Gemini, OpenAI) or point to a local Ollama instance for hybrid commentary when you choose.
- **Shared-Engine CLI** — Run the exact same TypeScript analysis engine from your terminal or scripts via `npm run scan`.

---

## Architecture

The web UI and the CLI both consume the same pure, framework-free TypeScript forensic engine in `src/engine/`.

```text
+-------------------------------------------------------------------+
|                        Inputs (Local Only)                        |
|        Web UI (Browser)                CLI (tsx cli/scan.ts)      |
+-------------------------------+-----------------------------------+
                                |
                                v
+-------------------------------------------------------------------+
|                   Shared Forensic Engine (src/engine/)            |
|                                                                   |
|  +-----------------------+  +-----------------------+             |
|  | Text & Tactic X-Ray   |  | Mathematical URL Lab  |             |
|  | - Evidence spans      |  | - Homoglyph detection |             |
|  | - 8 tactic taxonomy   |  | - Levenshtein distance|             |
|  | - Category scoring    |  | - Subdomain spoofing  |             |
|  | - Payment signals     |  | - Shannon entropy     |             |
|  +-----------------------+  +-----------------------+             |
|                                                                   |
|  +-----------------------+  +-----------------------+             |
|  | PII Redaction Engine  |  | Action & Recovery     |             |
|  | - Phone / Email / UPI |  | - Verification steps  |             |
|  | - Card / ID / OTP     |  | - Counter-questions   |             |
|  | - URLs                |  | - Complaint drafter   |             |
|  +-----------------------+  +-----------------------+             |
+-------------------------------+-----------------------------------+
                                |
                +---------------+---------------+
                |                               |
                v                               v
+-------------------------------+  +--------------------------------+
|  ForensicReport (Deterministic|  | Optional Hybrid AI Enrichment  |
|  JSON / X-Ray / Warning Card  |  | Opt-in only: Gemini / OpenAI / |
|  / Jurisdiction Draft)        |  | Local Ollama (BYO key/host)    |
+-------------------------------+  +--------------------------------+
```

---

## Quick Start

### Prerequisites

- Node.js 20+ and npm

### Install & Run

```bash
npm install
npm run dev
```

Build the production bundle:

```bash
npm run build
npm run preview
```

---

## CLI Usage

ScamAutopsy includes a command-line scanner powered by the same engine as the web app:

```bash
# Scan inline text
npm run scan -- "URGENT: Your bank KYC is suspended. Verify at https://sb1-kyc-verify.xyz within 2 hours."

# Scan a built-in sample case
npm run scan -- --sample <sample-id>

# Scan a message from a file
npm run scan -- --file ./suspicious-message.txt

# Emit machine-readable JSON
npm run scan -- --file ./suspicious-message.txt --json
```

---

## Testing & Verification

Run the automated Vitest suite:

```bash
npm test
```

Run TypeScript type checking:

```bash
npm run typecheck
```

Run the linter:

```bash
npm run lint
```

The test suite (`tests/engine.test.ts`) validates:
- Shannon entropy, Levenshtein distance, and Unicode homoglyph detection
- URL extraction and spoofing heuristics (homoglyphs, typosquats, subdomain spoofing, raw IPs, shorteners, and official low-risk domains)
- PII redaction across phones, emails, UPI IDs, cards, Aadhaar-like IDs, SSNs, explicit OTPs, and URLs
- Classification accuracy and benign false-positive protection across every built-in `SAMPLE_CASES` entry
- Non-overlapping, bounds-checked, ascending-sorted evidence span integrity
- Jurisdiction-specific complaint drafts (`IN`, `US`, `UK`, `EU`, `GLOBAL`) with redacted output
- Edge cases including empty/whitespace input, very long payloads, inert HTML/XSS strings, Unicode/emoji input, and the `localOnly === true` invariant

---

## Privacy Model

- **Zero Telemetry & Zero Backend**: The default analysis pipeline never leaves your device. No analytics, trackers, or cloud logging are bundled.
- **No Active Link Probing**: URL analysis is purely static and mathematical—ScamAutopsy never fetches, resolves, or visits suspicious links.
- **Explicit Opt-In AI**: Optional AI enrichment (Gemini, OpenAI, or Ollama) only runs if you explicitly configure and invoke it.
- **Safe Sharing by Default**: Community warnings and redacted complaint drafts mask detected PII before export.

---

## Honest Disclaimer

ScamAutopsy is an **educational, heuristic forensic aid**—not a certified security appliance, antivirus product, legal service, or law-enforcement authority.

- Rule-based and statistical heuristics can produce both **false positives** (flagging a legitimate urgent notice) and **false negatives** (missing novel or subtle social engineering attacks).
- Always verify urgent financial, legal, utility, or account claims independently using official phone numbers, websites, or in-person channels obtained outside the suspicious message.
- If you believe you have suffered financial loss, identity theft, or active coercion, stop communicating with the sender and contact your bank and official local cybercrime authorities immediately.

---

## License

Released under the [MIT License](./LICENSE). Copyright (c) 2026 ScamAutopsy Contributors.
