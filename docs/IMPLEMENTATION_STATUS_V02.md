# NetworkOS 0.2.0 — release candidate verification

**Not certified production-ready.** The source has been revised and the build verified. Real browser execution, installed extension validation, live AI and commercial launch remain release gates. The original 0.1 ZIP is unchanged. The original master specification and audit are historical design/requirements; this document supersedes the previous status on changed features.

## Audit remediation

| ID | Changes made | Verification / remaining gap |
|---|---|---|
| A01 | Persisted workspace timezone and daily confirmed-event budget; enforce on queue, handoff, and transition. | Regression tests passed. This is a personal workflow budget, not LinkedIn safety or actual send control. |
| A02 | Due-time state checks; edits do not unsnooze. | Regression passed. |
| A03 | Validate result bundle before applying; cloned reconciliation; all-or-nothing on conflict. | Malformed and conflict tests passed. |
| A04 | v2 events carry reviewed text; web reconciles edited draft. | Core regression passed; installed extension untested. |
| A05 | Issued bundle ID/revision/timestamp; one-hour expiry; exclusive workspace checkout persists until returned or explicitly reconciled; seal on export; panel lock and issue replay cache. | Core tests passed; cross-device copies cannot be remotely revoked, multi-panel browser behavior untested. Check native inbox before every send. |
| A06 | Strict quotes, bounded quoted fields and columns, duplicate headers rejected. | Regression and actual archive passed; not a comprehensive fuzz or penetration test. |
| A07 | Reject mixed demo/real backups; validate IDs, enums, timestamps, profile URLs, references and issued bundles. | Regression passed; broader schema fuzzing remains. |
| A08 | Persist validates and writes before replacing committed snapshot; rollback on errors; import preview cleared only after persistence. | Source review and core test only; real IndexedDB failure injection remains. |
| A09 | Unchanged imports preserve first observed title date; explicit reconsideration of eligible terminal contacts. | Regression passed. No independently verified employment. |
| A10 | Invalid caps fail closed; atomic on-disk daily request reservation, 300-token output bound. | Bad-config test passed; provider calls and restart budget integration not live-tested. No dollar or token spend ledger; provider-side budget controls still required. |
| A11 | Exact URL direction reconciliation for imported replies after reported send; identity confirmation triggers reconciliation. | Exact/unknown sender tests passed. Unresolved identities, opt-outs and group conversation ambiguity require manual review; no live inbox reading. |
| A12 | Save dirty draft before navigation; unload guard; preserve draft on failed web action. | Source review only; browser reload and keyboard behavior unverified. |

## Visual changes

Orbital observatory direction: cinematic gradients, lilac and mint accent, custom native Canvas perspective rendering with depth and lighting, larger graph field, responsive cards, sticky navigation, compact statistics and a daily meter. No external assets/fonts or mandatory npm dependencies. The graph is not WebGL/Three.js. No screenshot is represented as verified because Chromium navigation was blocked before rendering. UI quality must be judged on a real browser.

## Verification

- `TEST_ARCHIVE=<private original archive> npm test`: 33/33 passed (including the 10k synthetic ranking test and real archive counts). The actual archive is not bundled.
- Separate real archive validation: 2,520 usable contacts, 887 retained messages, workspace backup validation, session issue/return and re-validation all passed.
- `npm run lint`: 15 JavaScript syntax checks passed. This is a syntax checker, not a full static-analysis lint engine.
- `npm run build`: web and companion generated.
- Browser smoke attempted: `net::ERR_BLOCKED_BY_ADMINISTRATOR` before any UI assertions. The installed Chrome companion was not verified.
- Netlify config and GitHub Actions workflow added; no remote deployment or CI run was performed.

## Before public release

1. Node 22+, current Chrome: run `npm run dev`; use the synthetic demo first. Verify layout at 390px, 768px and 1440px, graph drag/zoom, keyboard and reduced motion. Verify imported archive persistence, reload, save failure, backup/restore and deletion. Run `python tests/browser_smoke.py` after installing Python Playwright and its Chromium browser.
2. Load unpacked `dist/extension`. Verify synthetic-real (fake URLs, no actual sends) issue handoff, edit, copy, explicit result recording, sealed result export, replay rejection, expiry, restart and exclusive panel locking. Test stale or conflicting results. No automatic LinkedIn actions are implemented.
3. Verify provider/model compatibility with your own credentials, informed consent, privacy and cost control. The static site intentionally disables local server AI. Add durable spend tracking if offering paid hosted AI.
4. Conduct security, privacy and accessibility review, legal review and market validation. Missing from original full commercial vision: live job discovery, paid checkout/entitlements, store approval, authorized email integration, live reply integration, full reporting/analytics and commercial deployment. Do not charge customers until these applicable release gates are met.

## Distribution

No actual connection export, message bodies, private credentials, environment file or AI ledger is shipped. The historical spec may contain aggregate founder statistics. Keep the source repo private if desired. Old v1 companion files are incompatible with v2; reconcile those using v0.1 before upgrading. Workspace backups still use version 1 with additional fields. Existing v1 workspaces are expected to be compatible if they satisfy the stricter validation; retain an independent backup before upgrading.
