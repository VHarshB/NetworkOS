# NetworkOS v0.1.0 — independent second-pass release audit

**Verdict: NO-GO for public production. Conditional GO for a supervised personal beta after local browser validation.**

Scope: original 45-file `NetworkOS_Source.zip`, matching source tree, `NetworkOS_Master_Product_Spec.md`, actual founder-provided LinkedIn ZIP, core tests and local server tests. This is a source review and targeted functional audit, not a penetration test or certification. No source files were changed and no real outreach was sent. The original distribution remains unchanged.

## 1. Reproducible baseline

- Node v22.16.0; syntax check: 14 JavaScript files pass.
- `TEST_ARCHIVE=<private LinkedIn export> npm test`: 19 pass, 0 fail, 0 skipped.
- `npm run build`: success for static website and Chrome companion.
- All 45 files inside the original source ZIP match the source tree after the rebuild. The master specification copies are byte-identical.
- Actual archive: 2,605 raw connection rows; 2,520 named contacts, all with usable URLs and no importer ambiguity flags; 888 raw message rows, 887 retained; 93 historical application rows; 118 unique merged job targets. Usable URL is not independent verification of identity/employment.
- Default ranking produced 1,235 eligible candidates before generating the five-contact queue. This is a heuristic count with default goals and no confirmed own profile URL, not a measured probability of relevance or hiring.
- 87 retained messages lack a normalized sender URL; 11 lack a normalized recipient URL. All retained messages had a parsed timestamp. Exact URL history can therefore miss genuine conversations; a confirmed own profile URL is needed for direction-sensitive scoring.
- Browser smoke test retried: `net::ERR_BLOCKED_BY_ADMINISTRATOR` at `http://127.0.0.1:4173/`, before rendering. No browser integration assertions ran. The HTTP server is separately tested; this is not evidence of an app rendering defect, nor evidence of successful rendering.
- No live OpenAI/Ollama request, extension installation, LinkedIn send, payment or production deployment was verified.

## 2. Confirmed defects and gaps

| ID | Severity | Evidence | Fix / acceptance criterion |
|---|---|---|---|
| A01 | High | `web/core/engine.js` `makeQueue`: three same-day five-item sessions produced 15 self-reported sent events. Size is a per-session limit, not a daily quota. | Persist user-timezone daily session budget; count confirmed actions consistently in both interfaces; show remaining budget. Treat it as a personal workflow preference, not an account-safety guarantee. |
| A02 | High | `transition` accepts `user_confirmed_sent` immediately after snoozing; `active` includes snoozed without checking due time. Core test confirmed acceptance. The normal web session hides snoozed items; alternate calls can bypass the state rule. | Validate due time in transition and export paths. Test snooze, early dispatch rejection and due-time reactivation. |
| A03 | High | `importResults` applied a valid copied event then crashed on a null event (`Cannot read properties of null (reading 'eventId')`). Earlier mutation remained in memory. | Validate all event objects and bundle metadata first; reconcile on a clone and commit atomically, or return explicit per-event rejects without throwing mid-batch. |
| A04 | High | `extension/sidepanel.js` stores edited text only locally; result bundle has metadata but no final edited draft or digest. Web history may show a different message from the one the user says they sent. | Version edited drafts, reconcile explicit reviewed text or a consented digest with provenance, invalidate conflicting revisions. |
| A05 | High | Extension and web are separate stores; a previously exported queue cannot see later reply/suppression or another panel's completion. Core validation accepts expired bundles; extension independently rejects expired imports and disables new actions. Result import has no original issue/expiry record to validate event timing against. | Persist issued bundle ID, revisions, expiry and event bounds; reconcile conflicts, make handoff exclusive or use explicit safe refresh; test restart/two-panel/stale scenarios. Preserve actual late-reported outcomes as such. |
| A06 | Medium | `parseCSV` accepts malformed unquoted quotes (`abc\"def`), and a 4,194,305-character quoted field bypassed the nominal 4 MiB field check. Global input and expansion limits still exist. | Enforce bounds on every append, strict quote state, unique required headers; fuzz parser, test malicious archives and wide rows. |
| A07 | Medium | `validateBackup` permits a contact-level `demo:true` flag with empty profile URL inside a real workspace. Several fields and semantic cross-references are not exhaustively validated. | Strict discriminated schema; no mixed demo/real states; validate action/parent/event links and enums, reject invalid identifiers, dates and inconsistent state. |
| A08 | High | `app.js` mutates the in-memory workspace before `save`; failures are toasted but not rolled back. `commit-import` also clears preview before successful write. | Stage state, persist then publish; retain retryable import state; integration tests simulating quota/storage errors. |
| A09 | Medium | `rank` uses one-time import observation timestamps rather than independently verified employment. `mergeImport` updates source observation timestamp even when importing identical old data; existing action history excludes contacts indefinitely except expired actions. | Separate source snapshot time from import time, add explicit reactivation/identity reconciliation and freshness evidence. Never promise current employment. |
| A10 | Medium | `AI_MAX_CALLS` parsed with `Number` and clamped without a finite check; invalid value can become NaN, bypassing `calls >= maxCalls`. Counter resets on server restart and uses UTC. No durable token/spend ledger. | Fail closed on bad configuration; persistent request/token/spend budget, provider-specific model compatibility tests and privacy review. |
| A11 | Medium | Import/reimport doesn't automatically reconcile later LinkedIn messages with action states. 87 sender and 11 recipient URLs unresolved in actual archive. | Explicit direction/identity resolution and user-confirmed mapping; prevent suggestions when a reply/opt-out is known. |
| A12 | Medium | Unsaved draft edits are kept only in DOM until explicit save/copy/open/confirm/export/AI action; navigating away can discard edits. | Autosave with concurrency control or dirty-state navigation guard; exercise keyboard and reload. |

Severity indicates release impact, not confirmed real-world harm. A01–A03, A06 and A07 were exercised with direct engine/parser probes; other findings are source-review conclusions. No automated sending or detection evasion is recommended or implemented.

## 3. Specification coverage

| Milestone | Assessment | Missing gates |
|---|---|---|
| M0 Foundation | Partial | Native JS rather than requested strict TS/Next/pnpm, no CI/typecheck |
| M1 Import | Partial | Real archive success; rollback/identity UI and browser persistence not verified |
| M2 Orbit | Partial | Canvas perspective 3D, not Three.js/WebGL; at most 600 visible nodes; accessibility, frame rate and mobile not tested |
| M3 Intelligence | Partial | Deterministic heuristic scoring works; no current job discovery, stale source correction, alumni inference or full reactivation |
| M4 Execution | Partial | Templates, copy/open/confirm state logic built; actual browser path and daily quota not validated; no background notifications or weekly report |
| M5 Companion | Partial | MV3 package built, no host permissions/content scripts; installation, restart, clipboard, expiry and cross-store reconciliation unverified |
| M6 AI | Partial | Optional adapters and disabled fallback server response tested; actual provider and durable budget not verified |
| M7 Personal beta | Not passed | No real-browser founder pilot, measured time saved, relevance or reply/referral outcomes |
| M8 Public beta | Not passed | No public launch, reviewed privacy/terms, store approval, independent security/accessibility review or commercial authorization confirmation |
| M9 Pro | Not implemented | No pricing validation, checkout, entitlements, authorized email connector |

Core features built: import, search/filter, local workspace model, 3D coordinate projection, scoring, templates, queue, activity, backup/restore/delete UI, manually verified opportunities, CareerOS JSON/CSV read-only import, offline extension session transfer and optional local server model adapter. Implementation is not equivalent to verification. The extension cannot send LinkedIn messages or read replies; this is intentional and documented. There is no safe guaranteed automatic-send threshold.

## 4. Required next engineering sequence

1. Repair A01–A12; add focused regression tests. Make import and persistence atomic; harden parser and bundle schemas. Test 10k contacts with real-browser performance.
2. Execute browser smoke on Windows with a supported Chrome/Chromium and Node 22+: `npm run lint`, `npm test`, `npm run build`, `npm run dev`. For automated browser test install Python Playwright and set `CHROMIUM` to actual Chrome executable path; avoid running another dev server on port 4173 simultaneously. Run the smoke test against synthetic data first. Then import the private ZIP locally.
3. Install unpacked extension from `dist/extension`. Test synthetic session export/import, edit/copy/open (use safe synthetic fixture, no real sends), manual outcome recording, restart, expired queue, suppression, stale revision, duplicate result replay, multi-panel conflict and deletion. Verify no automatic LinkedIn requests.
4. Verify local data persists across reload, failed write/restore rollback, private backup export and deletion. Inspect browser network panel to confirm no personal data leaves device without explicit AI consent. Verify keyboard navigation, contrast, mobile UI, performance and reduced motion.
5. Test Ollama and optionally OpenAI with synthetic contact context, invalid/malformed outputs, timeouts, budget exhaustion, consent and secret isolation. Keep paid calls optional. Local server remains loopback only; redesign hosted AI if needed.
6. Pilot 5–10 user-reviewed actions per workday, measure time saved and actual responses, obtain qualitative feedback. Do not collect or publish real contact data in the repo.
7. Only after these gates, implement/validate commercial features, static deployment headers, privacy/legal/Chrome store requirements, pricing/entitlements and applicable work authorization. Public launch is a separate decision from personal usefulness.

## 5. Release rule

Do not market this version as fully complete or production-ready. Do not confuse a successful build, 19 passing baseline tests or a rendered graph implementation with an end-to-end tested product. This audit did not modify the implementation or remove any existing files.
