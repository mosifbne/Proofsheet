# Proofsheet

**Human-in-the-loop AI image QA, demonstrated on a fictional dataset.**

AI can make a hundred images before lunch. The hard part is trusting one of
them. Proofsheet turns image generation into a controlled pipeline:

> versioned brief → candidate batch → deterministic QA checks → human review
> queue → approve / revise / reject with reasons → approved-only export with a
> provenance manifest

The demo dataset is **Field Notes: Brisbane Riverbank** — a fictional field
guide to invented riverbank species (glasswing river moth, paperbark lantern
plant, sailfin mudskipper…). Every species, brief and candidate is original
demo data. No client material is used or referenced beyond the general
capability this demonstrates: designing AI image production workflows with
human review, quality gates and traceability.

![Review queue: seeded Field Notes candidates with QA flags and progress header](docs/screenshots/review-queue.svg)

*Review queue — 41 seeded candidates across 10 briefs, deterministic QA flags
explaining themselves, and a progress header. The dataset is fictional and
labelled as such in-app.*

![Variant comparison: three Glasswing River Moth variants side by side](docs/screenshots/compare-variants.svg)

*Variant comparison — 2–4 variants side by side with synchronised zoom;
picking a winner is a human decision and archives the rest with the reason
recorded.*

![Approved-only export with provenance manifest](docs/screenshots/export-approved.svg)

*Approved-only export — the ZIP carries the approved plates plus
`manifest.json` (full provenance) and `summary.csv`. Unapproved assets are
never included.*

## What you can do in the demo

- **Review queue** — 41 seeded candidates across 10 briefs, with status /
  brief / QA-flagged filters, a progress header (reviewed, approved, approval
  rate, flagged-and-waiting, top rejection reasons), and keyboard review
  (`A` approve, `V` revise, `X` reject, `J`/`K` move).
- **Deterministic QA checks** — dimensions/aspect, palette distance vs the
  brief, near-duplicate perceptual hash, brightness, blank/ink coverage and
  composition offset. Every check shows its measured value and threshold, so
  a flag explains itself. Some candidates are deliberately flawed
  (off-palette, near-duplicate, wrong aspect, too dark, near-blank,
  off-centre, text artefact) so the flags are demonstrable.
- **Human approval, always** — automated checks can flag, sort and warn;
  they cannot approve. One seeded candidate passes every check with the wrong
  number of legs, on purpose: anatomy and taste are the human's job.
- **Reason tags + notes** — composition, palette, anatomy, text artefact,
  off-brief, duplicate, other — recorded in each asset's decision history.
- **Variant comparison** — 2–4 variants side by side with synchronised zoom;
  picking a winner approves it and archives the rest with the reason
  recorded. Nothing is silently deleted.
- **Revision lineage** — requesting a revision creates a clean revision
  candidate linked to its parent, carrying the reason tags into its prompt.
- **Versioned briefs** — subject, style rules, required/forbidden elements,
  palette, composition, aspect ratio, prompt template. Editing creates a new
  version; history is never overwritten.
- **Provenance per asset** — brief version, prompt and negative prompt, seed,
  provider label (`seeded demo`), dimensions, content hash, perceptual hash,
  QA results, full decision history, parent lineage.
- **Approved-only export** — ZIP of the approved plates (SVG) plus
  `manifest.json` (full provenance) and `summary.csv`. Unapproved assets are
  never included; export is blocked until something is approved.
- **Reset demo** — back to the seeded starting point in two taps.

## Honest scope

**What this proves:** human-in-the-loop AI image workflow design — brief and
prompt version control, explainable deterministic QA before any model
judgement, reviewer ergonomics, revision lineage, and traceability from
brief to exported file.

**What it does not claim:**

- Anything about any client project. The theme, species, data and artwork
  are invented for this demo.
- Live image generation. The demo is seeded-only: candidate artwork is
  original SVG illustration rendered in-app from stored parameters, labelled
  `seeded demo`. No provider APIs are called and nothing is spent.
- Vision-model QA. Checks are deterministic measurements against thresholds;
  there is no model scoring in this version.
- Model training, fine-tuning, production scale, multi-tenancy or
  enterprise security.
- Cryptographic hashing. Content/manifest hashes are deterministic FNV-1a
  style digests of the asset/manifest records — enough to match an exported
  file to its record in the demo, not a security control.
- RAG or MCP depth. Those are separate projects.

Built with AI-assisted development, stated plainly.

## Architecture

A TypeScript web app: React client, typed server actions, SQLite via Drizzle.

- `client/src/App.tsx` — review queue, brief library, comparison, export UI
- `client/src/artwork.ts` — seeded SVG plate renderer (the same string is
  shown on screen and written into the export ZIP)
- `server/src/demo.ts` — fictional briefs, seeded candidate batches with
  deliberate flaws, and the deterministic QA check implementations
- `server/src/actions.ts` — `getState`, `seedDemo`, `resetDemo`,
  `createBriefVersion`, `reviewAsset`, `pickWinner`, `exportApproved`
- `server/src/schema.ts` + `drizzle/` — `brief_versions`, `assets`,
  `checks`, `reviews`, `export_records`

It currently runs inside the Muse web-artifact runtime
(`@hatch/space-sdk` provides the action/DB layer), so `package.json` points
at that SDK rather than public npm. The domain logic — dataset, QA checks,
state machine, manifest generation — is plain TypeScript with no runtime
lock-in beyond the action boundary.

## Roadmap (not in this version)

- Live generation behind a provider adapter with hard spend caps
- Advisory vision-model rubric scoring, measured against human decisions
- Contact-sheet export and shareable read-only review links
