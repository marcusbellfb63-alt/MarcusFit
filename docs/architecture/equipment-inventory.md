# Equipment inventory

Milestone 1 passed Marcus’s real-device iPhone QA at
`687bb254ad7b995829939c77f1e338171081bc0d` and was explicitly accepted in PR #28.
The production merge is identified by the `v10.12.3` release tag.

Sync → Profile → Gym equipment owns two independent inventories with stable location keys `home` and `clubhouse`. A missing record presents both locations as unknown. The Home editor offers Marcus’s setup as an explicit preset for an empty inventory. Review and save it to confirm the listed equipment. The preset includes the 45 lb bar, listed plate counts, adjustable bench and attachments, bands, and approximate 40 lb dumbbell and kettlebell maximums. Exact handheld weights, matched pairs and secure anchoring require confirmation.

## Version 2 schema

The raw JSON record at `mf-equipment` contains `{version:2, home, clubhouse}`. Each location contains the fields below.

| Field | Shape and meaning |
| --- | --- |
| `gear` | Availability keyed by `bench`, `legCurl`, `legExtension`, `preacher`, `bands`, `anchor`, `rack`, `safeties`, `pullup`. Leg and preacher entries describe bench attachments. |
| `machines` | Separate entries for `cable`, `latPulldown`, `seatedRow`, `chestPress`, `shoulderPress`, `legPress`, `hackSquat`, `smith`, `legCurl`, `legExtension`, `assistedPullupDip`, `pecDeck`, `calfRaise`. Each entry has `{status, increment}`. |
| `bar` | `{status, weight}` for the exact barbell weight. |
| `plates` | `{status, items}`. Each item is `[weight, quantity]`, with the count across both sides. |
| `db`, `kb` | `{status, items, approxMax}`. Each item counts individual implements at that exact weight. |

Availability is `unknown`, `available` or `unavailable`. Weight and increment fields use lb. A blank numeric field stores `null`. Positive numeric fields support up to 1,000 lb and two decimal places. Each exact inventory accepts up to 100 distinct weights with a count of 1–100 at each weight. Unknown or unavailable entries carry empty item lists and null numbers. Confirmed available entries may omit weight details. Rack safeties require a confirmed rack, and bench attachments require a confirmed adjustable bench.

## Recommendation-facing contract

- `mfEquipment.read()` returns a fresh validated inventory. Consumers must handle parse or storage errors and withhold equipment-dependent results if the inventory cannot be read. Location selection is the caller’s responsibility.
- `mfEquipment.barLoads(gym, limit)` returns sorted exact totals in lb from the confirmed bar and balanced pairs of confirmed plates. An unknown bar weight yields an empty array. The optional limit defaults to 1,500 lb, which is also the enumeration ceiling. Totals describe load assembly. Safety and setup suitability require separate confirmation.
- `mfEquipment.capabilities(gym)` returns `rackSafeties`, `anchoredBands`, and `pairedDumbbellWeights`. A rack and compatible safeties both require confirmation. Anchored band work requires both bands and a secure anchor. A dumbbell pair requires at least two units at the same exact weight. Kettlebell quantities remain available in `kb.items` for callers to check as needed.
- Use exact item weights for load selection. Approximate maximums are informational fallback only. They establish zero selectable loads and provide no evidence of pairs, intermediate weights, or increments. A machine’s optional increment describes its confirmed step size. Supported starting loads, stack limits, and equivalence between machines require additional evidence.
- Enter a list of actual machine settings and confirm the history association per machine when applicable. Clear the confirmation and review settings if the machine changes. The optional `mf-equipment-machine-settings` record holds `{version:1,home,clubhouse}` with settings keyed by machine type. Entries carry the confirmed `increment` (or `null`), up to 100 exact `loads` in lb, and optional `sameMachineHistory: true`. `mfEquipment.read()` combines these with the confirmed machine inventory where the increments match.

## Storage and backup ownership

The equipment state and editor live in `04-runtime-state-profile-preferences.js`. The backup system recognizes, summarizes and validates both optional records. Backup schema 1 and raw-string export and replacement restore still apply. Restoring a backup without equipment returns both gyms to unknown. Milestone 1 can restore the base inventory from a newer backup. Profile resets, workout history and AI Sync have independent ownership.

Legacy version 1 draft records convert in memory. Positive recorded weights and counts are retained. Unchecked legacy flags become unknown. The old matched-dumbbell flag conveys no exact weight or quantity. Anchors and rack safeties require renewed confirmation. The backup preserves the original raw record until an explicit save writes version 2.

## iPhone Safari and Home Screen QA

Use a local test origin with disposable data.

1. Open Sync → Profile. Verify that both gyms start Unknown. Load Marcus’s Home preset and verify that a reload before saving discards it. Load it again and save.
2. Add a 20 lb dumbbell pair, one 25 lb dumbbell and a kettlebell with an approximate maximum. Save and reload. Check the quantities and confirm that the maximum remains a separate field.
3. On Clubhouse, confirm a machine with a known increment. Mark a different machine unavailable and keep a third unknown. Save, reload, and confirm Home still contains its own data.
4. Try confirming rack safeties with the rack Unknown. Verify the save error and use landscape or large text to check that controls and save feedback remain reachable.
5. Create and preview a backup. Verify Gym equipment appears in the preview and survives restoration. Restore a test backup from before equipment inventories and verify that both gyms return to Unknown.
