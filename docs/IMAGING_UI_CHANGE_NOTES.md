# Imaging workspace change notes

| Area | Before | After |
| --- | --- | --- |
| Shell | Light glass styling with conventional route navigation | Blue-slate dark and light themes, a system preference option, self-hosted typography, keyboard commands, connection notice, and themed loading and error panels |
| Home and upload | Overview and file input with a single waiting state | Mode availability and existing academic scope above the fold, an upload checklist, an enlarged preview, and activity grouped by the actual client and server boundaries |
| Result | Finding, metadata, and images in separate static sections | Combined finding above the viewer, a calibrated confidence display, review reasons, a measurement table, and original, outline, and attention views |
| Image controls | Separate rendered images with a basic attention toggle | Outline opacity, side-by-side and swipe comparison, pan, zoom, keyboard controls, and a mobile control sheet |
| History and reports | Account-gated metadata and report actions | Metadata notice, styled filters and existing bulk-delete confirmation, receipt availability and save status, plus a PDF layout specification |
| Assistant | Collapsible FAQ input | Bilingual question shortcuts, response-source labels, reference links, and a status message while waiting |

## Changed files

| File | Change |
| --- | --- |
| `client/src/index.css` | Theme and semantic tokens, font faces, workspace surfaces, viewport framing, and reduced-motion rules |
| `client/public/fonts/Inter-Tight.woff2` | Self-hosted interface font |
| `client/public/fonts/Inter-Tight-LICENSE.txt` | Interface font license |
| `client/public/fonts/IBM-Plex-Mono.woff2` | Self-hosted metrics and identifier font |
| `client/public/fonts/IBM-Plex-Mono-LICENSE.txt` | Mono font license |
| `client/public/fonts/Noto-Sans-Devanagari.woff2` | Self-hosted Hindi glyph coverage |
| `client/public/fonts/Noto-Sans-Devanagari-LICENSE.txt` | Devanagari font license |
| `client/src/App.tsx` | Theme provider and route loading layout |
| `client/src/components/AppShell.tsx` | Responsive navigation, theme select, offline notice, and command dialog launcher |
| `client/src/components/WorkspaceCommands.tsx` | Lazy keyboard command dialog for common routes |
| `client/src/components/ErrorBoundary.tsx` | Reload fallback with themed error panel |
| `client/src/components/ResearchDisclaimers.tsx` | Theme-aware styling for existing disclaimers |
| `client/src/pages/NotFound.tsx` | Themed 404 layout |
| `client/src/pages/About.tsx` | About card colors |
| `client/src/pages/EvidenceLedger.tsx` | Theme-aware status and reference cards |
| `client/src/pages/Limitations.tsx` | Theme-aware limitation and conclusion colors |
| `client/src/pages/Methodology.tsx` | Theme-aware steps and methods panel |
| `client/src/pages/Performance.tsx` | Theme-aware metric cards |
| `client/src/pages/ResponsibleUse.tsx` | Theme-aware responsible-use content |
| `client/src/pages/VerifyPassport.tsx` | Theme-aware verification outcomes and evidence panels |
| `client/src/pages/Home.tsx` | Scan-first overview, disclaimer placement, and Mode A/B presentation |
| `client/src/pages/Analyse.tsx` | Checklist, stage indicator, and zoomable preview |
| `client/src/components/UploadDropzone.tsx` | Drop target, progress and error styling |
| `client/src/pages/Results.tsx` | Combined finding, research-use strip, and receipt status |
| `client/src/components/V32Result.tsx` | Confidence meter, review section, and denominator table |
| `client/src/components/SliceViewer.tsx` | MRI viewer, comparisons, pan, zoom, legend, and touch controls |
| `client/src/components/GradCamOverlay.tsx` | Classifier-attention control styling |
| `client/src/components/UnavailableGeometry.tsx` | Unavailable geometry styling |
| `client/src/pages/History.tsx` | Metadata note, filter layout, saved reports, and confirmation styling |
| `client/src/components/ChatPanel.tsx` | Assistant dock, bilingual controls, shortcuts, sources, and reference links |
| `vite.config.ts` | Distinct shared-chunk names for unambiguous entry bundle measurement |
| `docs/IMAGING_UI_DESIGN.md` | Design-system and PDF layout specification |
| `docs/IMAGING_UI_CHANGE_NOTES.md` | File inventory and implementation notes |

## Behavior and verification limits

- The inference request returns the result and overlays together. The stage indicator reflects that single request, and finer progress depends on future API support.
- The attention image uses its own crop and padding, so comparison uses the original and the predicted outline. Confidence enters at its actual score, with the text visible throughout.
- History uses the existing signed-in flow, including single-item and bulk deletion as originally implemented. The signed report remains part of the existing save flow. Adding an independent export could consume the single-use receipt before History saves it.
- The PDF layout is specified here for a future generator update. Changing the generated PDF would require a change outside the frontend.
- Browser exercises for the populated result use a captured v3.2 response for a synthetic MRI. The checks cover how the browser presents the result and its controls.
