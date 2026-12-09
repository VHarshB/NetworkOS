# NetworkOS v0.4 — Meridian design release

## Direction
This is a visual redesign of v0.3, retaining its local-first workflow and manual LinkedIn dispatch. The reference image was used solely to select the color palette, not copied or embedded in the product. Sampled swatches: Egyptian navy RGB 6/31/61 (#061f3d), stone blue RGB 100/155/198 (#649bc6), scarlet RGB 236/48/56 (#ec3038). Supporting ink, steel highlights and deep shadows are derived from those colors.

## Changes
- Persistent full-viewport canvas behind all seven routes, rather than a contained landing-page graph.
- Original closed, bevelled 3D ribbon mesh; perspective camera, depth sorting, directional light, specular highlight, interpolated face shading, fine edge and groove details. This is procedural 3D geometry rendered with Canvas 2D, not WebGL or a video/image animation. No remote assets.
- Mouse-reactive camera angles with eased motion, drawing only as needed; pauses for hidden tabs, touch pointers, system reduced-motion, or explicit motion-off. Bounded render resolution and mesh density. Static SVG generated from the same mesh is the fallback.
- Editorial landing page, minimal copy, consistent branding and navigation, restyled stats, network graph, directory, opportunities, session, activity, settings, dialogs, toast, and companion CSS. Clear red accents, no violet/teal glow particles. Contact graph retains data categories, hover details, drag/keyboard controls and filtering. The background is decorative and does not represent inferred contact-to-contact relationships.
- Desktop and mobile layouts, focus outlines, reduced motion, forced-color support. No new runtime dependencies, paid services or APIs.

## Verification on this release
- `npm run lint`: 22 JavaScript files passed syntax checks.
- `TEST_ARCHIVE=<user-owned export> npm test`: 49 passed, 0 failed. 48 tests without the optional private archive. Includes the original 2,605-row archive and new closed-mesh and projection tests. Private data is not packaged.
- `npm run build`: both `dist/web` and `dist/extension` produced.
- Offline Chromium rendering: actual seven page templates, CSS, procedural renderer and contact graph extracted into synthetic, offline fixtures. Seven routes × five viewport widths (320, 390, 768, 1024 and 1440 CSS pixels) passed horizontal overflow checks. Pointer movement visibly changed the canvas pixels; the motion toggle kept pixels unchanged after mouse movement; reduced-motion state passed. No browser page errors in the offline fixture suite. Desktop and mobile screenshots were captured and inspected, followed by a second design pass (lighting, shading, typography, layout density and graph projection).
- The offline visual suite is now included in CI alongside the existing browser, extension and accessibility release gates. Run `python tests/design_review.py` with Playwright installed. Set `DESIGN_SCREENSHOTS` to save screenshots to a specified folder; fixtures use synthetic data only.

## Boundaries and remaining release gates
Actual localhost navigation in this container returned Chromium `ERR_BLOCKED_BY_ADMINISTRATOR`. Offline page fixtures do not test the live application bootstrap, CSP execution, IndexedDB persistence, live navigation, clipboard, installed extension, full accessibility or end-to-end workflows. The extension styling was changed, but installation was not retested here. No live AI provider requests, public deployment, checkout or commercial release are claimed. Prior v0.3 documentation remains historical; the underlying release gates still apply. The repository has not been pushed or deployed from this session.

The scene is a native CPU-projected mesh, not a GPU-rendered Three.js/WebGL PBR implementation. Its performance on different physical devices remains to be measured. UI quality is subjective; this release is a reviewed design iteration, not a guarantee of perfection.

## Run
Node.js 22+: `npm run dev`, then open the displayed local address (default http://127.0.0.1:4173). If occupied, set a different port in PowerShell: `$env:PORT='4174'; npm run dev` and use the displayed address. For deployment, run `npm run build` and use `dist/web`. Keep all private exports, result bundles and secrets out of Git.
