# NetworkOS — v0.4 Meridian

[Open NetworkOS](https://vharshb.github.io/NetworkOS/). The hosted version runs in your browser and uses local outreach templates.

**Your network, activated.** A local-first professional networking workspace with a perspective 3D constellation, career-goal ranking, editable outreach drafts, outcome tracking and a Chrome side-panel companion.

## Quick start (Windows / macOS / Linux)

Requires Node.js 22+ and a current Chromium-based browser. No npm dependencies, sign-in or paid API are needed for the default workflow.

1. Extract `NetworkOS_v0.4_Meridian.zip` into a private directory. Open the `NetworkOS` folder in VS Code.
2. In its terminal, run:

```powershell
node --version
npm run dev
```

3. Open **http://127.0.0.1:4173** (exact URL, not `localhost`). Click Explore demo, or Import your network and select the LinkedIn export ZIP/Connections.csv. Private history is opt-in. Review and confirm the import.
4. Settings → set target role, target companies, goal and daily session size. Confirm your own LinkedIn profile URL if you want reciprocal-history scoring. Today → Start session.
5. Review the contact and message, edit/copy, open their native profile, personally send if appropriate, then click I sent it. Activity → record replies/referrals/interviews or prepare a single due follow-up. Copy and open do not count as delivery.
6. Keep a private backup via Settings. Browser storage is local and not encrypted by this app.

To stop the server, Ctrl+C. Restart with the same URL/port and browser profile to access your existing workspace. Do not open the HTML directly with file://. Use one workspace tab at a time. The app is designed for personal local use, not an internet-exposed Node server.

## Companion extension

```powershell
npm run build
```

Open `chrome://extensions`, turn on Developer mode, choose **Load unpacked**, and select `NetworkOS/dist/extension`. Click the NetworkOS toolbar icon to open the side panel.

In the app, start a real session, save draft edits and select Export to companion. Import the resulting JSON file in the side panel. It can edit and copy messages, open profiles on explicit clicks, and record your own outcomes. Export results and import them via Activity. Replayed events are deduplicated and stale revisions are rejected. Use a single active panel; do not run the web and companion queues simultaneously. Remove the extension's local queue after successful reconciliation.

The extension cannot read LinkedIn, send messages, detect replies or confirm delivery. A v2 offline issue expires after one hour; the web workspace stays checked out until results are returned or the expired lost issue is explicitly reconciled. Exporting results seals the issue. Result bundles contain reviewed draft text, so treat them as private. Old v1 session/result files are incompatible; return them using your previous build before upgrading, then export a backup. No automation or low message count guarantees account safety.

**Do not add bot sending, DOM injection, anti-detection behavior, unofficial APIs or account rotation.** Low daily message counts do not make unauthorized automation safe. Any future direct-send provider requires documented authorization for the particular channel, scope, account and use case. The companion intentionally has no host permissions/content scripts.

## AI (optional)

Free deterministic templates are the default. No API key is required, and imported message history is never sent to an AI provider by this implementation. AI rewrite shows a context preview; only the displayed first name, company, title, role, goal mode and optional career facts are submitted after consent. Review any output for accuracy. The local server falls back to existing templates if the provider is unavailable. The daily UTC request cap is persisted in `.networkos-ai/` and reserves a slot before making a provider request, including failed requests. It is a request cap, not a dollar or token cap; the output is separately limited to 300 tokens. Set your provider-side spending controls. API access is separate from ChatGPT Plus.

### Ollama (local inference; no hosted API fee)

Install Ollama from its official site, install a compatible model, and run the local Ollama server. Then, in PowerShell:

```powershell
$env:AI_PROVIDER = 'ollama'
$env:OLLAMA_MODEL = 'YOUR_INSTALLED_MODEL'
$env:AI_MAX_CALLS = '10'
npm run dev
```

The app uses the loopback OpenAI-compatible endpoint at port 11434 (optional OLLAMA_PORT override, still loopback only). Do not expose Ollama to the public internet. Model support for JSON output and performance varies by hardware/model. No model is bundled.

### OpenAI (usage-based)

Use an official API key and a model supporting Chat Completions with JSON output. Verify current model support and pricing at https://platform.openai.com/pricing/. In PowerShell 7:

```powershell
$env:AI_PROVIDER = 'openai'
$env:OPENAI_MODEL = 'YOUR_SUPPORTED_MODEL'
$env:AI_MAX_CALLS = '10'
$env:OPENAI_API_KEY = Read-Host -MaskInput 'OpenAI API key'
npm run dev
```

For older Windows PowerShell, configure the secret with your preferred secure environment-variable mechanism. Never commit the key, share it in a screenshot or put it in client code. Stop the server and remove the variable with `Remove-Item Env:OPENAI_API_KEY` when done. The endpoint is localhost-only with strict Host and Origin checks. It does not support public multi-tenant use. Live provider calls were not tested in the delivery environment because there is no key/model/network access.

## Commands

| Command | Purpose |
|---|---|
| `npm run dev` | Launch local Node server |
| `npm run lint` | JS syntax validation (not a full ESLint/static type check) |
| `npm test` | Core and local HTTP tests |
| `npm run build` | Copy executable static assets into `dist/web` and package extension at `dist/extension` |
| `python tests/browser_smoke.py` | Optional Chromium integration suite; Python Playwright and browser required; set `CHROMIUM` to executable path |

Optional private archive test (PowerShell): `$env:TEST_ARCHIVE = 'C:\path\to\your\export.zip'; npm test`. The archive test assertions are specific to the founder's original export. The browser smoke script accepts the same environment variable, otherwise uses synthetic CSV. No private archive or real contact details ship with the code. 

## Project map

- `web/index.html`, `web/styles.css`, `web/app.js`: standalone UI and all workspace routes (client-side navigation).
- `web/orbit.js`: seeded 3D positions, perspective projection, depth sorting, category clustering, rotation, zoom and node selection via Canvas 2D; 600 markers displayed at once plus accessible contact list. This is not a Three.js/WebGL implementation.
- `web/import-worker.js`, `web/core/import.js`: background ZIP/CSV parser with CRC validation, expansion limits and allowlisted fields.
- `web/core/engine.js`: entity merge, category estimates, ranking, templates, queue lifecycle, session/result exchange.
- `web/core/storage.js`: single atomic IndexedDB workspace record; Web Locks prevents concurrent web workspace tabs on supported browsers.
- `server.mjs`: local static HTTP server plus optional AI adapter; keys stay server-side.
- `extension/`: source for Manifest V3 companion.
- `dist/`: built website and unpacked extension; generated by build command.
- `docs/MASTER_SPEC.md`: original approved product spec (roadmap, not proof all features exist).
- `docs/IMPLEMENTATION_STATUS.md`: actual delivered scope, test results and release blockers.

## Hosting and release

`dist/web` is a static-site build, served from the root of an HTTPS origin. For public hosting, configure security headers equivalent to the local server. The optional AI endpoint is absent on static hosting, so AI rewrite falls back to templates. Do not deploy the localhost AI server publicly. No billing, license validation, public accounts, cloud sync, email connector or live job scraping is included. Historical jobs can be imported, and user-confirmed current jobs can be tagged. CareerOS exchange uses explicit JSON/CSV job imports, without writing to your tracker.

Before publishing, validate Chrome store policy, accessibility, real browser/extension behavior, archive parsing security, privacy terms, name/domain availability, monetization, and applicable work authorization. Commercial deployment is not represented as approved. See the implementation status for remaining gaps.

## Static preview / public beta deployment

`npm run build` creates `dist/web` and `dist/extension`. Netlify configuration publishes only `dist/web`; the local server and extension are not deployed as website assets. No server-side AI is available in static hosting. The default templates and local data processing work without AI. This is a release candidate; run real-browser tests and review privacy/security before publishing. `docs/RELEASE_CHECK.md` is the current status; the original master spec and audit are retained as historical requirements.

## v0.3 browser release gate

Run `python tests/browser_smoke.py`, `python tests/extension_smoke.py`, and `python tests/accessibility_smoke.py` following `docs/RELEASE_CHECK.md`. The real-browser and installed-extension attempts were blocked or timed out in the delivery environment, so this version is not certified for production. Use the synthetic demo first.


## v0.4 Meridian design

The viewport is now a single persistent procedural 3D environment. The bevelled, closed ribbon mesh uses perspective projection, surface normals, depth ordering and per-face interpolated lighting on Canvas 2D. This is not a WebGL/Three.js shader implementation. Hovering the mouse moves the scene, while touch, reduced-motion settings and the motion toggle keep it still. A locally bundled SVG generated from the same geometry is the fallback. No external assets or dependencies were added. All seven views and the companion share the navy/stone/scarlet palette.

See `docs/DESIGN_RELEASE_V04.md` for verification and limitations. To reproduce the offline visual review: install Playwright in a test-only environment, install Chromium, then run `python tests/design_review.py`. This renders actual templates, styles and scene code in a static synthetic fixture; it is not a replacement for the localhost end-to-end test.
