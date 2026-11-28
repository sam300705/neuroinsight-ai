# NeuroInsight imaging workspace design

The scan is the visual anchor. The shell uses neutral blue-slate surfaces, teal identifies actions and selection, and amber marks review. The dark viewer maintains the same palette in both themes so the scan, outline, and attribution stay easy to inspect.

## Foundations

| Token group | Dark | Light |
| --- | --- | --- |
| Canvas, panel, raised | `#0b1119`, `#111b26`, `#172431` | `#f2f6f9`, `#ffffff`, `#e9eff5` |
| Text and secondary text | `#e7eef5`, `#a6b7c8` | `#172731`, `#4d6173` |
| Action and action text | `#76e1d5`, `#092522` | `#08685d`, `#ffffff` |
| Review surface and text | `#2b2419`, `#f3d59b` | `#fff2d8`, `#694614` |
| Error surface and text | `#351f2b`, `#ffbbc7` | `#ffebef`, `#872747` |

- **Type.** Self-host Inter Tight for the interface, Noto Sans Devanagari for Hindi glyphs, and IBM Plex Mono for figures and identifiers. Use 12 px annotations, 14 px controls, 16 px body, 24 px section headings, 32–42 px workflow headings, and up to 57 px for the overview title. Hindi uses looser leading and neutral letter spacing.
- **Layout.** Use 8 px intervals for the primary layout, with 4 px refinements for controls. Use 8–10 px control radii and 16 px panel radii. Cap the content at 1280 px. Reserve glass for the header, with one-pixel boundaries on work surfaces.
- **States.** Use text with status markers for review and unavailable states. Use error colour for file or service errors. Confidence always shows the numeric classifier score and its explanatory note.
- **Motion.** Use 180–240 ms fades and entrances. Keep the final confidence visible while its static-scale meter enters. Animate no clinical value. Disable nonessential effects for reduced motion.
- **Preferences.** Follow system light or dark preference, with a manual override and a way back to System. Theme storage is independent of the in-memory scan state.

## Component map

| Area | Components |
| --- | --- |
| Shell | Glass navigation, theme and language controls, keyboard command dialog, connection notice, route loading panel, themed fallback |
| Upload | Data-use checklist, existing consent checkbox and file validation, four-stage indicator, preview dialog and server-activity indicator |
| Results | Combined finding, review chip and reasons, labelled confidence meter, denominator rows, dark viewer with original, outline and attention views |
| Viewer controls | Opacity and split sliders, shared zoom and pan, side-by-side comparison, mobile bottom sheet. Attention is a separate view because it is cropped and padded. |
| Account history | Existing authenticated filters and record list, metadata notice, existing bulk confirmation and download actions |
| Assistant | Expandable dock, bilingual controls, question shortcuts, response-source labels, methodology and limitations links |
| Reports | Receipt availability, existing account-save action and feedback |

## PDF layout specification

Use an A4 white page with 18 mm margins, a dark header rule, and the title **NeuroInsight AI — Research report**. Put the scan ID, generation timestamp, and model version immediately beneath the title, using mono for identifiers. Show the combined finding followed by classifier confidence and review reasons. Group the available 2D measurements in a table with separate rows for pixels, percentage of the whole image, and percentage of the estimated brain region. Place the optional predicted outline in a labelled, aspect-preserving image panel. Keep the current approved research-use wording with the result summary and show the receipt digest in mono only when one is supplied by the signed report generator. The browser receipt badge never prints or exposes the token.

This describes the PDF design. The existing PDF generator lives outside the presentation-only scope.
