# Biathlon stock fitting (PWA)

> **Academic use only. Any real use is at your own risk.** The biathlon stock this app fits is shared for study and
> research. It has not been tested, certified or approved for use on a real rifle, and a failed printed stock can injure
> people and damage an action and barrel worth around US$6,000. No warranty, no liability, not legal advice.
> Read [DISCLAIMER.md](DISCLAIMER.md) before using the app or the design. The app asks you to tick an acknowledgement
> before Build or Export.

A customer-facing web app that walks a client through the Biathlon Stock Fit Form step by
step and exports one JSON file for the parametric CAD model in `print-design`
(`designs/biathlon-stock/b123d`, built by `builder_service.py`).

- 9 steps: details, shooting side (A), shooting hand (B–D), cheek height (E), current rifle (F–H), rifle details,
  photos, review and send, purchase parts.
- The drawings are the figures from the printed form (`img/`), tap to enlarge.
- Every measurement is validated: a typical range (warning) and an accepted range (error,
  with a "looks like centimetres" hint), plus, for length of pull, hand stop, front harness and hand breadth, the range the stock can be built to (warning).
- Answers autosave to IndexedDB. Works offline after the first visit (service worker).
- A saved JSON file can be opened again to resume or edit.

## The JSON file

`schema/biathlon-stock-fit.v1.schema.json` (JSON Schema 2020-12) describes it. It is
generated from `js/definitions.js`, the single source of truth, so it never drifts.
Self-describing for a CAD MCP: every measurement carries its name, unit, how it was
measured, ranges, status (`measured` / `unknown` / `missing`) and `drives_design`.
`cad_parameters` lists only what the athlete changes in the CAD model (v1.1, print-design r49):
`handedness` (face_side), `bolt_side` and `mag_side` (all three from the one shooting-side answer T; S follows T), `lop` (= AA), `cheek_to_eye` (P),
`handstop_position` (AG), `harness_front_position` (AH),
`prone_hand_length` (J), `grip_circumference` (pi x M), `grip_swell` (G / 20), `sling_type` (v1.3, print-design r59: `larsen` or
`anschutz` from the rifle details; shapes the sling slot inside the hand stop) and `standing_block_type` (v1.4, schema 1.3:
`palm_saddle` or `slab` from the rifle details, CAD codes 2 and 1; null = palm saddle), each with `value`, `unit`,
`method`, `sources`, the CAD parameter it feeds and any `formula`. v1.4 drops `grip_length`: the grip guard part has a fixed
100 mm grip (print-design, Dec 2026), so J now only sets `prone_hand_length`. Butt plate, hooks, block mount, grip length and
action inlet are fixed in CAD; their letters stay on the form for reference.
`marking` carries the name and club debossed on the stock; the CAD build assigns the serial.
`ibu_constraints` lists the rules the CAD model must check. The coordinate frame matches
the CAD model (X forward from the trigger blade, Y up from the bore, +Z shooter's right).

Version rules: bump the minor version for added optional fields, the major for anything
that breaks a reader. `draftFromExport` refuses other major versions.

## Build my stock (stock maker's Mac only)

When the stock builder service from print-design runs on this Mac
(`designs/biathlon-stock/b123d/builder_service.py --install-service`, http://127.0.0.1:3940), the review step shows a
**Build my stock** panel (v1.6): it shows the design's supported fit range with the athlete's values marked
(`GET /range`), posts the record (without photos) to the service and shows each step with a progress bar. A record
outside the range is refused before anything is built, with the reason in plain words. A finished build shows its 8
rendered views, the advisory FEA strength summary (safety factor per load case; it does not block the export) and
**Export for printing**, which copies the print files to the export drive only when pressed, after a confirm, and
only for a build whose design checks pass. `js/builder.js`. On any other device the service does not answer and the panel stays
hidden, so clients never see it. The service accepts requests only from this app's own origins.

## Develop

```bash
npm install          # ajv for the schema test, playwright-core for the offline test
npm run serve        # http://localhost:8765
npm test             # model + schema tests
node test/offline.e2e.mjs http://localhost:8765/
```

## Deploy

Public site: **https://komplexmojo.github.io/printed-to-fit-biathlon-stock/** (GitHub Pages).
Every push to `main` runs `.github/workflows/pages.yml`: tests, schema, a content-hashed
`sw.js` (fresh offline cache per deploy), then publishes to Pages. One-time: repository
Settings > Pages > Source = GitHub Actions.

The app is fully static. Nothing a person enters leaves their device until they download
the fitting file and send it themselves.

`./deploy.sh` is an optional private copy on your own server (settings in a gitignored
`deploy.env`, see the script header). If another app has its port, it takes the next open one.

## Default test record

`samples/default-180cm-left.json` is a made-up fit record for a 180 cm left-handed adult male, for testing
without typing every value. Load it from the welcome screen with **Load defaults** (or pick the file with **Open a saved fitting file**). Hand values
come from ANSUR II male norms scaled to 180 cm; hand breadth and grip diameter are held inside the stock
builder's supported range, and it passes `fit_range.py`. It is not anyone's real fit.

## Licence

MIT, see [LICENSE](LICENSE). Third-party packages: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). Academic use only:
[DISCLAIMER.md](DISCLAIMER.md).
