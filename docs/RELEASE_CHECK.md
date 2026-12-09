# NetworkOS 0.3.0 — hardened release candidate

## Verdict

This is a local-first personal-beta release candidate, **not a production-certified release**. It supersedes v0.2 code, not the full commercial roadmap. No Git repository, Netlify site or remote deployment was modified. All changes were made to a separate extraction of the supplied v0.2 ZIP. The original master product spec and previous audit/release reports are preserved. Browser validation is a blocking release gate, not a waived requirement.

## Changed implementation

| Area | Changes | Evidence |
|---|---|---|
| Graph | Reworked native perspective-3D Canvas rendering with depth-sorted nodes, multiple orbital rings, illuminated core, per-node hover labels, category filter, drag threshold, pointer cancellation, keyboard rotation and zoom; focused wheel zoom prevents scroll trap. | Source and syntax checks only; rendering not verified in Chromium. Still not Three.js/WebGL. |
| UI | Refined cinematic background, orbital brand mark, responsive layout, compact stats, typography, landing privacy dialog, explicit synthetic preview, keyboard focus restoration, graph alternative list, progress labels, constrained pagination, read-only draft during async actions, daily-budget warning. | Source review; no pixel, responsive or screen-reader certification. |
| Queue/results | Exact replay validation, altered draft/collision rejection, chronological result validation, original issued session checks, one-hour lifetime, blocked lease mutation, preserve return timestamps, budget feedback and draft save on canceled actions. | New regression tests plus original v0.2 suite. |
| Data/import | Encoded profile slug validation, canonical backup identity checks, duplicate destination rejection, bounded CSV input and malformed job-batch rejection. | Synthetic and actual founder archive tests; limited deterministic CSV fuzz cases. |
| Companion | New shared persisted-state validator, rejects invalid edits/events/revisions/seals; expiry refresh, read-only action state and edited-draft preservation; network-denying extension CSP; labelled controls. | Node validator tests passed. Installed MV3 execution blocked/timed out. |
| AI | Exact allowlisted context, reject extras, no redirect following, bound model response, validated configuration and loopback-only port. Mock provider validates cap persistence and failure handling. | Mock HTTP provider only, no external model/key used. |
| HTTP/security | Resolved-path asset boundary, bounded headers/timeouts, localhost Host/Origin checks, no external site scripts. | HTTP tests plus source review. Not an independent security audit. |
| Testing | Added browser viewport, focus/keyboard, reduced motion, exclusive-tab checks; installed-extension synthetic test; optional axe WCAG audit; GitHub Actions jobs. | Scripts compiled, Node suite executed; browser and axe checks not green here. |

## Verification performed

- `TEST_ARCHIVE=<private archive> npm test`: **47 passed, 0 failed** (includes the original LinkedIn ZIP test; 46 tests without that optional fixture). Real archive assertions include 2,605 source connection rows, 2,520 retained contacts, 888 message rows, 887 retained historical messages and 93 application rows. The actual file is not distributed.
- `npm run lint`: **18 JavaScript files passed syntax validation**. This is not a full ESLint or TypeScript check.
- `npm run build`: generated `dist/web` and `dist/extension` successfully.
- Python browser-test scripts: `py_compile` succeeded. This checks syntax, not browser behavior.
- Real Chromium web attempt with `/usr/bin/chromium`: failed at `page.goto` before rendering, `net::ERR_BLOCKED_BY_ADMINISTRATOR` for the localhost server URL. No visual or end-to-end assertion ran.
- Real installed-extension attempt with `/usr/bin/chromium`: timed out waiting for the MV3 service worker after 10 seconds. No extension UI assertion ran. Cause not independently established.
- Automated accessibility audit: script provided; axe-core test dependency was not installed here, so no WCAG pass is claimed. Keyboard/mobile checks are similarly not executed because the browser cannot navigate.
- Mock AI: local mock provider accepted only the six consent fields, output cap verified, malformed JSON returned a fallback error, two request slots consumed and third/restart calls denied. Live OpenAI/Ollama inference, provider compatibility and billing not tested.
- No mandatory runtime npm dependencies, no remote telemetry, no paid service enabled. Browser test dependencies are optional for development/CI and not needed to run the site.

## Remaining gates (do not mark complete until exercised)

1. **Web and extension:** run the bundled real-browser suites on a normal supported Chromium installation or GitHub Actions. Inspect desktop and mobile screenshots, visual design and performance. Confirm IndexedDB write-failure rollback, clipboard, native browser focus/keyboard/assistive technology, installed extension service worker, extension side panel toolbar launch, expiry, restart, multiple panels, conflict reconciliation and browser-specific differences. The automated extension suite uses a direct extension page and skips real LinkedIn actions; toolbar interaction and clipboard still need manual testing. The CI scripts are newly authored and unverified in remote CI.
2. **Privacy and security:** independent review, malformed ZIP/backup fuzzing beyond current tests, persistence failure injection, encrypted backup design if required, dependency and hosting review, privacy/legal/Chrome Web Store policies. Browser storage and backup are not encrypted by NetworkOS; offline copies cannot be revoked. One-hour handoff and daily workflow budget are not a guarantee against LinkedIn restrictions.
3. **AI:** use synthetic data with actual providers, explicit consent, configure provider-side spend limits. Persisted request count is not a comprehensive token/dollar ledger. Static Netlify does not provide AI server; templates are available.
4. **Commercial roadmap:** not delivered: actual live job discovery, authorized email connector, live reply integration, payments and entitlements, cloud accounts/sync, full analytics, store approval, external penetration testing, name/trademark validation, product pilot and paid launch. These were out of scope for the implemented local beta; they remain outstanding against the full product spec. Do not describe the app as performing automatic LinkedIn sends. No scraping/anti-detection/unauthorized messaging added. Commercial launch and work authorization remain separate decisions.
5. **Deployment:** Netlify configuration exists; no production site deployed or verified. Public beta requires the applicable gates above. No payment or cloud service enabled.

## Reproduce on Windows

Use Node 22+ and Python 3.12+. Run from project root:

```powershell
npm run lint
npm test
npm run build
python -m pip install playwright==1.51.0
python -m playwright install chromium
python tests/browser_smoke.py
python tests/extension_smoke.py
npm install --no-save --package-lock=false axe-core@4.10.3
python tests/accessibility_smoke.py
```

Stop `npm run dev` before these browser tests because the web smoke suite starts its own server. `CHROMIUM` is optional; the default is the Playwright browser. If using a system browser, provide a supported executable and verify it permits developer extensions; the bundled Chromium is preferable for the extension test. CI is configured to run the same suites against synthetic data. Test-only dependencies require network access during installation. For a private archive test, set `TEST_ARCHIVE` to your local file for `npm test` only; never commit the archive or upload it to CI. Use the original same browser origin/profile to access local workspace; keep a private backup before upgrade, and return checked-out companion sessions before switching versions.
