# PATCH_PLAN.md — Surgical patch for `dispatcher-demo.html`

## Scope
Five targeted changes to bring the standalone demo in line with the current `src/` codebase. **Surgical edits only.** No file regeneration. Anything outside the five items below stays exactly as it is.

## Ground-truth sources (re-read fresh from disk)
- [src/wizard/stage1/Stage1.tsx](src/wizard/stage1/Stage1.tsx) — Workstation/Payment in subtitle only
- [src/wizard/stage1/PreCheckpointAFields.tsx](src/wizard/stage1/PreCheckpointAFields.tsx) lines 96–102 — Workstation auto-defaults on store change
- [src/wizard/stage2/Stage2.tsx](src/wizard/stage2/Stage2.tsx) — does NOT import `BillToShipToSection`
- [src/wizard/stage2/ServiceVehicleInfoSection.tsx](src/wizard/stage2/ServiceVehicleInfoSection.tsx) lines 191–279 — Wheel/Tire fields live here
- [src/wizard/stage2/SLACard.tsx](src/wizard/stage2/SLACard.tsx) — full SLA component, 130 lines
- [src/store/wizardStore.ts](src/store/wizardStore.ts) — state shape

## Target file
`dispatcher-demo.html` (1604 lines, 87.4 KB). One `<script type="text/babel">` block.

---

## Change 1 · Remove Workstation field from UI (keep in payload)

**Current demo:**
- Seed array `SEED_WORKSTATIONS` at lines 129–138
- State slot `workstationId: null` in `blankForm()` line 262
- Reducer `SET_STORE` re-validates workstation at line 300–301
- `SAVE_DRAFT` / `LOAD_DRAFT` carry workstation_id at lines 333, 344
- Seeded drafts have `workstation_id:'WS-WB-A'` and `workstation_id:'WS-HZ-A'` at lines 209–210
- **UI Field** `<Field label="Workstation">` rendered in `HeaderFieldsScreen` at lines 871–872
- **Display Meta** in `SubmitScreen` at line 1340
- **Validation** `ready` boolean at line 820 (`...&& f.workstationId && ...`)
- **Tour message** at line 1446: `"Sales reps and workstations filter to that store automatically."`

**Source says:** auto-defaulted from store, never rendered ([src/wizard/stage1/PreCheckpointAFields.tsx:96-102](src/wizard/stage1/PreCheckpointAFields.tsx)). Still sent in payload (`workstation_id` is in [WorkOrderDraft type](src/types/workorder.ts:206)).

**Edits:**
- **Delete** UI block at lines 871–872 (the `<Field label="Workstation">` and its `<Select>`)
- **Delete** Workstation `<Meta>` in `SubmitScreen` at line 1340
- **Remove** `&& f.workstationId` from `ready` gate at line 820
- In `reducer` `SET_STORE` (lines 297–302): keep the workstation auto-default logic (it already defaults to first WS at new store) — no UI change needed
- In `HeaderFieldsScreen`'s `onGenerate` (or wherever the form is "completed"): add `if (!f.workstationId) dispatch SET_FIELD workstationId = first WS at f.storeId` as a safety net before navigating away (source does this on store change — same behavior)
- **Tour step 4** at line 1446: change message to `"Sales reps filter to that store automatically."` (drop "and workstations")
- **Keep** `SEED_WORKSTATIONS`, state slot, reducer validation, draft carry, and seeded drafts — all needed because submit payload still references `workstation_id`

**Net result:** field invisible; auto-defaulted on store pick; survives in state + submit + drafts unchanged.

---

## Change 2 · Remove Bill-To / Ship-To section from UI

**Current demo:**
- State slots `billTo`, `shipTo`, `shipToSameAsBillTo` at lines 267–269
- Reducer `SET_CUSTOMER` pre-populates billTo/shipTo from `customer.def` (lines 294–295)
- Reducer cases `SET_SHIPTOSAME` (lines 305–308) and `SYNC_SHIPTO` (line 310)
- `LOAD_DRAFT` restores billTo/shipTo (lines 348–349)
- Helper `setBillTo` in `HeaderDetailScreen` at line 954
- **UI Section** `<Section title="Bill-To / Ship-To">` block at lines 1054–1082

**Source says:** [BillToShipToSection.tsx](src/wizard/stage2/BillToShipToSection.tsx) exists as orphan code — NOT imported in [Stage2.tsx](src/wizard/stage2/Stage2.tsx). Bill/Ship addresses live as auto-populated state from customer master, never edited by dispatcher.

**Edits:**
- **Delete** entire `<Section title="Bill-To / Ship-To" ...>` block at lines 1054–1082 in `HeaderDetailScreen`
- **Delete** helper `setBillTo` at line 954 (no longer called)
- **Delete** reducer cases `SET_SHIPTOSAME` (lines 305–308) and `SYNC_SHIPTO` (line 310) — no UI references them anymore
- **Delete** `shipToSameAsBillTo: true` from `blankForm()` (line ~272 in state object)
- **Keep** `billTo` and `shipTo` state slots + `SET_CUSTOMER` auto-populate (matches source — these still exist in the data model, just not displayed)
- **Keep** `LOAD_DRAFT` billTo/shipTo restoration

**Net result:** section gone from view; data model unchanged; submit payload still includes billTo/shipTo auto-populated from customer master.

---

## Change 3 · Add Wheel Details section

**Current demo:** **absent.** No wheel-specific UI field, no wheel state.

**Source says** ([ServiceVehicleInfoSection.tsx:191-279](src/wizard/stage2/ServiceVehicleInfoSection.tsx)):
Lives **inside** Service Vehicle Info subsection in Stage 2. Fields in this exact order:

| # | Field name (state key) | Label | Input type | Options / placeholder | Conditional |
|---|---|---|---|---|---|
| 1 | `wheel_positions` (string[]) | Wheel Positions | Multi-pick chip toggles | FL, FR, DRA-O, DRA-I, DRB-O, DRB-I, TLA-O, TLA-I | Always shown |
| 2 | `tire_size` (string) | Tire Size | Text input | Placeholder: `"e.g., 11R22.5"` | Always shown |
| 3 | `wheel_needed` (boolean) | Wheel Needed | Toggle checkbox | — | Always shown |
| 4 | `wheel_type` ('aluminium' \| 'steel' \| '') | Wheel Type | Dropdown | Aluminium / Steel | **Only when `wheel_needed === true`** |
| 5 | `serial_numbers` (string[8]) | Tire Serial #s | 8 text inputs, mono font | Placeholder: `"Serial 1"` ... `"Serial 8"` | Always shown |

No required-field validation (only required when SACSWOR flag `BTTFU = 'X'`, which the demo doesn't simulate).

**Edits:**
- **Add to `blankForm()`** (~line 262): new nested object
  ```js
  wheel: { positions: [], tire_size: '', wheel_needed: false, wheel_type: '', serial_numbers: ['','','','','','','',''] }
  ```
- **Add reducer action** `TOGGLE_WHEEL_POS` for the multi-pick chip (toggles a position into/out of the `positions` array). Other wheel field updates use existing `SET_NESTED` with parent='wheel'.
- **Add to `SET_CUSTOMER`** (lines 290–296): pull wheel defaults from `customer.def.wheel` into form state (mirrors how location/vehicle are pre-populated)
- **Add to `LOAD_DRAFT`** (~line 346): restore wheel from draft customer's defaults (it's seed-derived; no need to persist per-draft)
- **Add to each customer in `SEED_CUSTOMERS`** (lines 141–186): a `wheel` object on `def`. Realistic values per equipment type:
  - Amazon (Freightliner Power Unit) → positions: ['FL','FR'], tire_size: '11R22.5', wheel_needed:false, type:'', serials: ['','','','','','','','']
  - Penske (Trailer) → positions: ['DRA-O','DRA-I','DRB-O','DRB-I'], tire_size: '11R22.5', wheel_needed:true, type:'steel'
  - Bridgestone → positions: ['FL','FR'], tire_size: '11R22.5'
  - TMC → tire_size: '295/75R22.5'
  - Schneider, Acme, Sun → reasonable defaults
- **New section in `HeaderDetailScreen`** — insert as a new `<Section title="Wheel Details" icon={<Icon.Package/>} dataTour="wheel-section">` after the Service Vehicle Info section (line ~1052) and before where Bill-To/Ship-To used to be. Render the 5 fields exactly per the source table above. The Wheel Type dropdown is conditionally rendered (only when `wheel_needed === true`). The serial-number inputs are an 8-cell grid using mono font (`font-mono`).
- **Step indicator:** no breadcrumb change (wheel lives inside Details step, no new step)
- **Tour:** no new tour step added per your "no improvements" rule. Just leave 8-step tour as is.

**Net result:** new section visible in Header Detail; auto-populated from customer seed; fully editable; chip toggles + conditional Wheel Type; matches source field set and order.

---

## Change 4 · Remove Payment Mode field from UI

**Current demo:**
- State slot `paymentMode: null` in `blankForm()` (line 262)
- `SET_CUSTOMER` defaults `paymentMode: c.payment` (line 295)
- `SAVE_DRAFT` / `LOAD_DRAFT` carry `payment_mode` at lines 334, 345
- Seeded drafts have `payment_mode:'NET 30'` (lines 209–210)
- **UI Field** `<Field label="Payment Mode">` at lines 882–885
- **Display Meta** in `SubmitScreen` at line 1342
- **Validation** `ready` gate references `f.paymentMode` at line 820

**Source says:** `paymentMethod` is declared in [wizardStore.ts](src/store/wizardStore.ts) line 144 but **no UI renders it anywhere**. Comments call it Stage-2-future. Submit payload would carry it as whatever state is.

**Edits:**
- **Delete** UI block at lines 882–885 (the `<Field label="Payment Mode">` + Select)
- **Delete** `<Meta label="Payment">` in `SubmitScreen` at line 1342
- **Remove** `&& f.paymentMode` from `ready` gate at line 820
- **Keep** state slot, `SET_CUSTOMER` default-from-customer logic (auto-fills from `customer.payment` — silent default), `SAVE_DRAFT`/`LOAD_DRAFT` carry, seeded draft values
- The submit payload (`mockSubmit({ wo_number: f.woNumber })` at line 1320) currently doesn't pass paymentMode; **no change needed** to the mock submit — if you want it in the outbound payload, change to `mockSubmit({ wo_number: f.woNumber, payment_mode: f.paymentMode })`. I'll do this so the default still flows through.

**Net result:** field invisible; silently defaulted from customer master; survives in state + drafts + submit.

---

## Change 5 · SLA section · full revamp

**Current demo:** one-line `<Meta label="SLA" value={selected.sla}/>` in `CustomerSearchScreen` at line 795, inside the emerald eligibility panel (lines 792–800). That's the entirety of the SLA UI.

**Source says** ([SLACard.tsx](src/wizard/stage2/SLACard.tsx) lines 24–127):
- Conditional render: only when `customer !== null`
- **Header row:** shield icon · customer name · customer number (mono) · CustomerBadges (eligibility chip + others)
- **Contact block:** `customer_email` (clickable mailto) and `demo_note` (italic grey) — both optional
- **Two-column body** (flex-row on lg, flex-col on mobile):
  - **Left — "SLA Notes":** maps `customer.sla_notes` array of strings, each as a paragraph. Fades with gradient when collapsed.
  - **Right — "Required For This Customer":** derived list of required field labels (source: `BTT_GROUPS.flatMap(...).filter(k => isRequired(customer, k))` returning BTT-flag labels)
- **Show More / Less toggle** appears when `notes.length >= 3 || requiredKeys.length >= 5`
- **Locations:** rendered on **Stage 1 (Customer Search)** + **sticky at top of Stage 2 (Header Detail)**

**Pragmatic adaptation for the demo** (since the demo doesn't simulate the full SACSWOR BTT system):
- The "Required For This Customer" list will be a simple `customer.required_fields: string[]` of human labels (e.g., `['VIN', 'Driver phone', 'Unit #']`). Mirrors source's customer-driven model — no SACSWOR machinery introduced.
- `customer.sla_notes: string[]` added to each seed customer.
- `customer.email` and `customer.demo_note` added to each seed customer (optional, some have, some don't).

**Edits:**
- **Delete** the existing emerald SLA panel in `CustomerSearchScreen` (lines 792–800, the `{selected && selected.eligible && (...)}` Panel block)
- **Add** new component `SLACard` (above the screen components, after the atoms). Renders header + contact + two-column body + show-more/less toggle, conditional on `customer != null`.
- **Render SLACard** in two places:
  1. `CustomerSearchScreen` — at the position where the old SLA panel was (after the eligibility-failure panel)
  2. `HeaderDetailScreen` — sticky at the top of the screen, above the section accordion (matches source's "pinned sticky" placement)
- **Seed data updates** in `SEED_CUSTOMERS` (lines 141–186): add `email`, `demo_note?`, `sla_notes`, `required_fields` to each eligible customer:
  - AMAZON-001 → email `dispatcher@amazon-logistics.com`, notes: ['8h response time on all road calls', '10-digit PO required: ^[0-9]{10}$', 'Per-event tire cap: 8 units (call dispatch above)'], required: ['VIN', 'Driver phone', 'Delivery receipt']
  - BSTN-001 → notes: ['4h Premium response — TreadNet enrolled', 'DOT-on/DOT-off capture mandatory', 'signed_by/delivery_receipt suppressed (TreadNet)'], required: ['DOT On', 'DOT Off', 'Unit #']
  - Penske 10003436 → notes: ['Hardcoded VIN/signed_by/unit_no required', '6h Premium response', '8-digit PO regex'], required: ['VIN', 'Signed by', 'Unit #', 'Approver name']
  - TMC, Schneider, Acme, Sun — realistic 2–3 notes + 2–4 required fields each
- **Dependencies:** SLACard depends ONLY on `state.form.customer` — no form-type, vehicle, or payment watchers (matches source's customer-only dependency model)
- **No tour change** — no existing tour step targets the SLA section, so leave the 8-step tour as is.

**Net result:** customer-driven SLA card with header/contact/notes/required-fields/show-more, on both Customer Search and Header Detail (sticky), matching source field set and dependencies.

---

## Side effects to verify after editing

| What | Will it still work? |
|---|---|
| Customer search + eligibility blocking | yes — untouched |
| Generate WO handshake | yes — untouched |
| Line items + price check | yes — untouched |
| Save-as-Draft gating (hidden after first price check) | yes — untouched |
| Submit + Success | yes — submit payload now includes `payment_mode` |
| Browser back/forward | yes — untouched |
| Tour | one copy edit on step 4 (drop "and workstations") |
| Step indicator | unchanged (6 steps) |
| File size | budget: -2 KB (workstation UI + Bill/Ship UI + Payment UI removed) +3.5 KB (Wheel section + SLACard + seed enrichment) = **~88–89 KB total**, well under 500 KB |

## Hard rules I'm holding to

- ❌ No regeneration. Edit in place.
- ❌ No touching: customer search, eligibility logic, line items, price check, draft save/resume, submit, totals, tour for unchanged steps, step indicator, header layout, atoms.
- ❌ No restyling or refactoring beyond what these 5 changes strictly need.
- ✅ State-shape, breadcrumb, tour, seed-data updates done minimally and only for affected sections.

## Verification checklist (after edit)

1. `node scripts/check-demo-jsx.mjs` → JSX still parses cleanly
2. Open in Chrome with Wi-Fi off (cached) → full flow still works
3. Workstation field gone from every screen; submit payload still includes `workstation_id` (auto-defaulted from store)
4. Bill-To / Ship-To section gone from Header Detail entirely
5. Wheel Details section present, populated from seed data, editable, Wheel Type appears only when Wheel Needed is on
6. Payment Mode gone from every screen; still in state + submit payload as customer default
7. SLA card matches source — customer name + number + notes + required fields + show-more, customer-only dependency
8. Happy-path WO submission still completes end-to-end without console errors
9. Tour skips removed sections (no coachmarks pointing at empty space)
10. File size in the 85–95 KB range

---

**Stopping here. Confirm the plan and I'll patch the file.**
