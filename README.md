# Biathlon stock fitting (PWA)

A customer-facing web app that walks a client through the Biathlon Stock Fit Form step by
step and exports one JSON file for the parametric CAD model in `print-design`
(`designs/biathlon-stock/fusion`, loaded by `fusion_load_params.py`).

- 11 steps: details, eye and hand (S, T), body (A–E), hand (F–N), head (P–R), prone (U–X),
  standing (Y, Z), current rifle (AA–AJ), rifle details, photos, review and sign-off.
- The drawings are the figures from the printed form (`img/`), tap to enlarge.
- Every measurement is validated: a typical range (warning) and an accepted range (error,
  with a "looks like centimetres" hint), plus cross-checks (e.g. palm shorter than hand).
- Answers autosave to IndexedDB. Works offline after the first visit (service worker).
- A saved JSON file can be opened again to resume or edit.

## The JSON file

`schema/biathlon-stock-fit.v1.schema.json` (JSON Schema 2020-12) describes it. It is
generated from `js/definitions.js`, the single source of truth, so it never drifts.
Self-describing for a CAD MCP: every measurement carries its name, unit, how it was
measured, ranges, status (`measured` / `unknown` / `missing`) and `drives_design`.
`cad_parameters` lists only what the athlete changes in the Fusion model (v1.1, print-design r49):
`handedness` (face_side), `bolt_side` and `mag_side` (all three from the one shooting-side answer T; S follows T), `lop` (= AA), `cheek_to_eye` (P),
`handstop_position` (AG), `harness_front_position` (AH), `harness_rear_position` (-AI),
`grip_circumference` (pi x M), `grip_length` (J), `grip_swell` (G / 20) and `sling_type` (v1.3, print-design r59: `larsen` or
`anschutz` from the rifle details; shapes the sling slot inside the hand stop), each with `value`, `unit`,
`method`, `sources`, the Fusion parameter it feeds and any `formula`. Butt plate, hooks, block and
action inlet are fixed in CAD; their letters stay on the form for reference.
`marking` carries the name and club debossed on the stock; the CAD build assigns the serial.
`ibu_constraints` lists the rules the CAD model must check. The coordinate frame matches
the Fusion model (X forward from the trigger blade, Y up from the bore, +Z shooter's right).

Version rules: bump the minor version for added optional fields, the major for anything
that breaks a reader. `draftFromExport` refuses other major versions.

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
`deploy.env`, see the script header).
