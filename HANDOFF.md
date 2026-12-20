# MarcusFit Project Handoff

## Accepted Milestone 1 · Equipment Inventory

Marcus reported passing real-device iPhone QA and explicitly accepted PR #28
at `687bb254ad7b995829939c77f1e338171081bc0d`. Its implementation tree is
`53c58d797c0bb03f74cd346b9aa5f1491b18ac47`. The `v10.12.3` release tag identifies
the production merge. The running app keeps its tested `10.12.2` version string
because `APP_VERSION` also governs lifecycle and backup metadata.

Home and Clubhouse have independent, optional inventories. Exact weight counts,
machine availability and increments, and the explicit Home preset are covered in
[Equipment inventory](docs/architecture/equipment-inventory.md). Restoring an
older backup without equipment returns both gyms to Unknown.

## Accepted 10.12.2 state

MarcusFit 10.12.2 Habit Routine Options starts from the exact accepted 10.12.1
production merge `261952c461272da40ad4edb2ad4c80cbc4fe0383` and production
tree `65b4fa1f8971c8edc281331df84a76cdc41fbf2a`. An existing daily Habit may
offer mutually exclusive routines while retaining one stable parent ID and one
daily adherence opportunity. Switching routines clears completion/value while
retaining notes; instruction lists, advisory weekly/nonconsecutive guidance,
legacy completions, historical routine snapshots, AI Sync review/apply/undo,
and raw backup validation preserve their documented boundaries. Core AI Sync,
base program `P`, lifting, Basketball, storage keys, classic-script order, and
accepted `Releases/` artifacts remain unchanged. Marcus reported that real-device QA passed
and explicitly accepted PR #27 at implementation head `f3b3209d7cc972d737c04234f573f8710a146f35`.
The accepted implementation tree is `839ecda4f0747397dd79fff1dfd1babeafd7d22f`.

## Accepted 10.12.1 state

MarcusFit 10.12.1 AI Sync Composite Contract Hotfix is accepted and merged at
`261952c461272da40ad4edb2ad4c80cbc4fe0383`; its accepted implementation head
is `a332452a6c1a39d3db77ef1399792afe16c2f099`, and its accepted production tree
is `65b4fa1f8971c8edc281331df84a76cdc41fbf2a`.

## Accepted 10.12.0 state

MarcusFit 10.12.0 Simple Fitness Log + Streamlined Setup is accepted and merged
at `ff966fe7ca42ad3f4ee8d6b3420a0f9d9b7578e1`; its accepted implementation head
is `4c3f53baff78cfa6e45009375280b22b6426b32b`, and its accepted production tree
is `15d0cb0f164e88b39d4f05175bded8dec5e2a252`.

## Accepted 10.11.2 state

MarcusFit 10.11.2 Post-Merge Acceptance Housekeeping is accepted and merged at
`9c854176d1ffb75b5c2247c0add88e6ce6a59768`; its accepted implementation head
is `e4bed8cda5d48aef993ec6a108e885c21b7a9be9`, and its accepted production tree
is `da27cb6402ae7c327e73568f2e7502b1aef42319`. It introduced no functional
product behavior beyond version/release metadata, so 10.11.1 remains the
functional runtime baseline beneath 10.12.0.

## Accepted 10.11.1 state

MarcusFit 10.11.1 Per-Lift / Simplified Lifting Tracking is accepted and merged
at `e5d0944aae19c077368af255e9eebbf758aaeecd`; its accepted implementation head
is `15742d4bb5fb853a50d099be14c25416eb846ce2`, and the accepted production tree
is `6fec699c5625dcceb980ff11b00c064b0705f2c1`.

It provides Per Set — Detailed and Per Lift — Simple lifting. Saved workout,
resumable draft, then date-effective preference determine mode authority. Simple
records retain `sets:[]` plus one authoritative versioned summary and never
fabricate individual-set evidence. History, Stats, workout review, progression,
and AI Export consume mixed Detailed/Simple evidence directly. Raw backup
compatibility is preserved without a storage or schema migration; malformed or
incomplete Simple history is isolated from calculations requiring qualifying
evidence, and Simple history is excluded from deterministic stale/capped
rotation thresholds in 10.11.1.

Real-iPhone Safari and Home Screen/PWA QA passed before explicit acceptance.
See `docs/architecture/simple-lifting-10.11.1-audit.md` and
`tests/marcusfit-10.11.1-manual-qa.md`.

## Accepted 10.11 state

MarcusFit 10.11.0 Tracking Preferences is accepted and merged at
`251f2dc46d36dedcd13d7a92ee89904cd317a536`; its QA-approved implementation head
is `8f5c64550f9fc4ad5aaaa9fab16f6e45f016925c`. It provides Full Coaching,
Strength Tracking, and Custom collection preferences with complete local-date
timeline snapshots, dormant-field preservation, preference-aware adherence and
export interpretation, and zero-write AI Sync preference protection.

## Accepted 10.10 state

MarcusFit 10.10.0 Visual System Modernization is accepted and merged at
`6300c34f52721c8218fce918303ac2a0b75304e6`; its QA-approved implementation
head is `86607d59f0810a4b4ecac4674552a131ace09408`. The charcoal/lime visual system,
local `currentColor` SVG sprite, accepted component geometry, and text-size
preferences are the protected presentation baseline for 10.11.

## Accepted 10.9 state

MarcusFit 10.9.0 Basketball Drill Coaching and Session Energy is accepted and
merged at `d4a8f4d85ecb66e6c30a192ab4c3ae5bc8399dd3`; its QA-approved
implementation head is `3d8c04d52c9731845d4f3cd865b550d7e4287f44`.
All 38 built-in Basketball drills retain bounded prescriptions and performed
snapshots, and lifting/structured Basketball records retain optional wearable
active-calorie estimates without storage or schema churn.

## Previous accepted state

MarcusFit 10.7.0 Navigation, Sync IA, and Analytics Maturation is accepted and merged at `1de89a40c810919d1edf831d1af4d69b2d4b46d7`; its QA-approved implementation head is `2f553b756309b42494bed34e00f054891e18e78d`. Primary Tools and internal Sync tablists use standard horizontal keyboard navigation; successful destinations open at the top while later intentional History/Basketball target scrolling remains authoritative. Daily Log disclosures start collapsed, its mobile Save Day bar appears only on that primary screen, Habit proposal dismissal is explicit and status-aware, analytics remain read-only, and workout load inputs retain raw text with decimal-keyboard-first `ABC`/`123` switching.

MarcusFit 10.6.0 Basketball UX and progression maturation is accepted and merged at `d172ed429a2addb259a0dce622d9c2d94429816e`; its QA-approved implementation head is `cef5d39b3adf939ba7d9c59d6d6e250bcce7cbcd`. It adds a readable next-session surface, resolved program inspection, one-drill courtside execution, an explicit review gate, post-save metric-specific summary, historical comparison context, and deterministic Basketball progression. It adds no storage key or schema field, retains the accepted 22-script order, and does not change core `assets/js/sync/12-ai-sync.js`.

Progression comparisons require matching program ID/version, planned session ID, stable drill ID, and tracking mode. Skips remain neutral. Stored historical names, targets, modes, results, and snapshots remain authoritative. See `docs/architecture/basketball-10.6-audit.md` and `tests/marcusfit-10.6.0-manual-qa.md`.

MarcusFit 10.5.0 cross-domain coaching and AI Export/Sync information architecture is accepted and merged at `60934a151f95c34d5a659cd131c91abca43bfa91`; its QA-approved implementation head is `73faa06e2b5476a8ab7549c76c3cfdbe84277911`. It adds a derived cross-domain coaching summary, deterministic high-level-to-contract export ordering, one mixed response contract, explicit mutable/proposal/advisory boundaries, and strict mixed-envelope leakage refusal without adding storage or changing core Sync.

The deterministic 14-day representative fixture measures 32,711 characters / 602 lines at the accepted 10.4 baseline and 21,494 characters / 336 lines for accepted 10.5.

MarcusFit 10.4.0 Habit AI Sync safety is accepted and merged. Its exact merge commit is `7e0059780f47e545b91ee02ad27291e836ace3af`; its QA-approved implementation head is `a9aa210ec5c7ffa52a93ce0109bcfa5eb541b579`.

MarcusFit 10.3.0 basketball-specific AI Sync is accepted after full automated and real-device manual QA.

Exact accepted 10.3.0 merge commit / 10.4.0 starting baseline:
`adb0d081707d85c4e0e8f61c2453be16ec387cf7`

QA-approved implementation head:
`74402eeb3f3c2c76cb54fd6a3b0d5bde828e878d`

Acceptance documentation follows that implementation head only; no runtime changes are permitted after the QA-approved head before merge.

10.3.0 adds sparse future-program basketball overrides plus review-first basketball proposals while preserving accepted core Sync and historical basketball records. Supported proposal actions are bounded drill modification, stable-ID addition, future disable, within-session reorder, and switching among built-in basketball programs. Proposals import pending, require explicit review and two-stage apply, preserve immutable import-time expected state for stale-conflict detection, and support one-level safe undo without overwriting later user changes.

Real-device iPhone Safari QA passed on 2026-08-30, including proposal-owned scrolling and background lock, add/remove/reorder behavior, invalid reorder rejection, normal safe undo, stale program-switch conflict protection, mixed core+habit+basketball Sync composition, backup/restore, structured and free-form basketball logging, repeat/advance behavior, lifting/habits regressions, AI Export, and console sanity.

## Previous accepted state

MarcusFit 10.2.0 was accepted after full automated and real-device manual QA and merged through PR #13. The exact 10.3.0 starting baseline is the 10.2.0 merge commit:
`28053354b0ffc1654a398456d5fc7447059340e5`.

10.2.0 added three immutable, versioned basketball program templates; a session-driven cyclical queue in `mf-basketball-program-state`; drill-specific structured logging; confidence, duration, makes-target, benchmark, count, and completion tracking; deterministic basketball progression guidance; structured History; focused Stats; AI Export context; and backup/restore coverage. Existing schema-1 free-form basketball records remain readable and editable without eager migration.

Core `assets/js/sync/12-ai-sync.js`, the accepted 22-script order, base program `P`, all 63 exercise IDs, and accepted `Releases/` files remain protected.

## Implemented architecture

MarcusFit remains a dependency-free static HTML/CSS/classic-JavaScript app for GitHub Pages. `index.html` explicitly loads 22 globally numbered `defer` scripts under `assets/js/{core,data,program,state,features,sync,system,boot}`.

See `docs/architecture/README.md` for the exact tree, ownership, storage map, load order, risks, implementation deviations, and equivalence evidence.

### Basketball-specific AI Sync ownership

- Built-in basketball templates remain immutable.
- `mf-basketball-program-overrides` schema 1 stores sparse personalization overlays for future resolved sessions.
- `mf-basketball-proposal` schema 1 owns pending review state, expected-state evidence, apply metadata, and the one-level undo snapshot.
- `assets/js/features/22-basketball.js` owns basketball proposal normalization, validation, resolution, review/apply/undo/reject behavior, and late Sync extension composition.
- `assets/js/sync/12-ai-sync.js` remains the sole authoritative core `applySync` implementation and is byte-identical to the accepted baseline.
- Historical `mf-basketball-sessions` records and stored drill snapshots are never rewritten by proposal import, apply, reject, or undo.

## Protected invariants

- Never modify accepted files in `Releases/`.
- Never mutate base program `P` or change its 63 stable exercise IDs.
- Preserve owned storage keys/patterns, schemas, raw backup strings, and replacement restore behavior unless an explicit backward-compatible migration is approved.
- Preserve public globals, inline attributes/handlers, debug names/result shapes, and classic-script scope/order.
- Preserve AI export text/order and AI Sync valid/invalid/rollback behavior.
- Preserve synchronous boot, load listeners, and basketball-last wrapper capture/initialization.
- `assets/js/sync/12-ai-sync.js` is the sole authoritative core `applySync`; later features may compose only through accepted hooks and must never capture/wrap a competing obsolete `applySync`.
- Do not introduce modules, npm, TypeScript, bundlers, frameworks, services, analytics, service workers, or runtime dependencies.

## Accepted 10.3.0 validation

All 10 automated regression test files pass, along with architecture inventory, `git diff --check`, local HTTP smoke, responsive rendered checks, protected-hash checks, and full real-device iPhone/Safari manual QA.

Manual QA specifically cleared two defects before acceptance:

1. Basketball proposal review now owns vertical scrolling on iOS while the underlying page remains locked and exact page position is restored on close.
2. Proposal expected-state evidence is captured exactly once during import and remains immutable during reopen/preview/apply. Switch-program expected state includes active program ID, version, and queue position; drill/session fingerprints likewise cannot be silently refreshed. Stale proposals now refuse with zero writes and remain pending for review or rejection.

Protected values at acceptance:

- Accepted release SHA-256: `69a3a66541d14290a6a7b73bf313365176169fd0d659e6effb29edcaf7a4e34b`
- Base `P` SHA-256: `652a04c37928f232490d37ce7e709dc16a25a8c5f408d679bce046b2f6a2d7d4`
- 63 exercise ID hash: `7c333a9b7fb4639cafd0900a96f1d4ba58b8d6b8fb5ecc23f335e7ee041d0e2b`
- Core Sync SHA-256: `25aaf52986493af7d5796b57f81746f8f279f506b2550a61ca7b011c9572c51e`

## Workflow

- Start every new phase from freshly fetched `origin/main` on a dedicated branch.
- Never work directly on `main`.
- Use multiple meaningful rollback commits for substantial work.
- Test browser behavior through a local HTTP server, never `file://`.
- Back up production data before restoring it to localhost; origins have separate `localStorage`.
- Keep feature PRs draft until Marcus explicitly accepts manual QA.
- After explicit acceptance, only documentation commits may follow the QA-approved implementation head before merge.

## Roadmap

```text
9.5.9  — Progression and exercise-metric correctness — Complete
9.5.10 — Schedule-aware recurring adherence — Complete
9.6.0  — Custom habits and modular Sync foundations — Complete
10.0.0 — Lean multi-file conversion — Complete
10.1.0 — Basketball session logging — Accepted
10.1.1 — Runtime architecture inventory — Complete
10.1.2 — Feature-oriented JavaScript modularization — Accepted and merged
10.1.3 — Program Day Integrity & Historical Identity Repair — Accepted
10.1.4 — Mobile accessibility, Sync/settings organization, Habits UI — Accepted
10.2.0 — Basketball programs and progression — Accepted
10.3.0 — Basketball-specific AI Sync — Accepted
10.4.0 — Habits-specific AI Sync — Accepted
10.5.0 — Full cross-domain coaching review — Accepted
10.6.0 — Basketball UX and progression maturation — Accepted
10.7.0 — Navigation, Sync IA, and analytics maturation — Accepted
10.8.0 — Smarter Lifting — Accepted
10.9.0 — Basketball Drill Coaching and Session Energy — Accepted
10.10.0 — Visual System Modernization — Accepted
10.11.0 — Tracking Preferences — Accepted
10.11.1 — Per-Lift / Simplified Lifting Tracking — Accepted
10.11.2 — Post-Merge Acceptance Housekeeping — Accepted
10.12.0 — Simple Fitness Log + Streamlined Setup — Accepted
10.12.1 — AI Sync Composite Contract Hotfix — Accepted
10.12.2 — Habit Routine Options — Accepted
```
