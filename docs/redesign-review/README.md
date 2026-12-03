# NeuroInsight AI redesign review

The before and after images are unretouched Chromium screenshots. Baseline screenshots use `main` at `4e2a6a3`. The redesigned screenshots use the feature branch. Both were captured at 1440 × 1000 on desktop and 390 × 844 on mobile.

| Screen | Before desktop | After desktop | Before mobile | After mobile |
| --- | --- | --- | --- | --- |
| Overview | [PNG](before/overview-desktop.png) | [PNG](after/overview-desktop.png) | [PNG](before/overview-mobile.png) | [PNG](after/overview-mobile.png) |
| Analyse | [PNG](before/analyse-desktop.png) | [PNG](after/analyse-desktop.png) | [PNG](before/analyse-mobile.png) | [PNG](after/analyse-mobile.png) |
| Evidence ledger | [PNG](before/evidence-desktop.png) | [PNG](after/evidence-desktop.png) | [PNG](before/evidence-mobile.png) | [PNG](after/evidence-mobile.png) |

[Populated Results screenshot](after/results-synthetic-desktop.png) from the synthetic browser fixture.

The overview uses a clearly labelled synthetic MRI illustration. The header mark is the MIT-licensed Icons8 Line Awesome brain icon. Inter is distributed under the SIL Open Font License. [Icons8 Line Awesome](https://github.com/icons8/line-awesome) · [Inter](https://rsms.me/inter/)

## Browser verification

The repeatable browser check covers 12 routes, four widths, keyboard navigation, axe scans, and the service-dependent research flow. It intercepts requests in an isolated browser context and uses a synthetic image, synthetic classification and Grad-CAM, a fixture PDF byte stream, simulated OAuth, and in-memory history. No calls from that suite reach a live model, identity provider, account, or database.

Run the fixture build and preview on loopback, then run the test from a second terminal. Use `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` if Chromium is already installed on your system.

```sh
VITE_INFERENCE_API_BASE_URL=http://127.0.0.1:4174 \
VITE_OAUTH_PORTAL_URL=https://login.example.invalid \
VITE_APP_ID=browser-fixture \
pnpm exec vite build --outDir dist/workspace-browser-fixture

pnpm exec vite preview --outDir dist/workspace-browser-fixture --host 127.0.0.1 --port 4174 --strictPort
```

```sh
E2E_BASE_URL=http://127.0.0.1:4174 node scripts/verify-premium-workspace.mjs
```

## Figma design source

The [Figma Design file](https://www.figma.com/design/q5yrZ6p8rgjFPF9zk58yzj) was created for this redesign. The Starter-plan quota rejected the canvas write and the Cloud environment denied the capture-script hostname. [The saved Figma canvas source](figma-canvas.js.txt) is prepared for the official Figma editing tool. It describes editable desktop boards, mobile core layouts, semantic colors and component variants. The source has not been executed against the file, so the linked file does not yet contain those frames.
