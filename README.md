# McCarthy Tire · Field Service Hub — Dispatcher (Client Demo Build)

Frontend for the MTS Field Service Operations Dispatcher console, covering the
Create Work Order wizard end to end. Designed for **client show-and-tell** —
every scenario in the v1.8 user stories (Epic E2-CREATE) is reachable by
clicking one of eight pre-built customers plus a small demo control panel.

## Run

```bash
cd "C:\Users\HimanshuJha\projects\FSO\dispatcher"
npm install
npm run dev          # http://localhost:5173
```

`npm run build` for production bundle. `npm run typecheck` for strict TS.

## Stack

React 18 · TypeScript · Vite · Tailwind · Zustand (wizard state) · React Hook
Form + Zod (per-step validation) · TanStack Query · React Router · Lucide
icons · Sonner toasts.

All IBM i, Postgres, and J_CDC mirrors are simulated by a TypeScript fake-API
layer (`src/api/mockApi.ts`) with realistic latency. No backend required for
the demo.

## Demo control panel

Press **Shift + D** (or click "Demo controls" in the top bar) to open. Toggles
that drive the mock API:

| Toggle | What it does |
|---|---|
| **Checkpoint A · Happy / Hardblock / Exception / Timeout** | Forces the IBM i CP-A handshake to return that branch regardless of customer |
| **Period closed at Submit** | Submit (CP-C) returns `PERIOD_CLOSED` — utype Z scenario surfaces |
| **After store cutoff** | Emergency flag auto-defaults to ON in Service Vehicle Info |
| **Pre-seed duplicate** | Entering unit `T-4789` on AMAZON-001 fires the duplicate-event modal |

## Scenario map — 8 customers (all `class = national_account`)

| Customer | # | Demos |
|---|---|---|
| **Amazon Prime Delivery** | AMAZON-001 | Happy path · all 5 form types · SLA contract surfaces (8h response, UPS Zone 3) |
| **Bridgestone Fleet Services** | BSTN-001 | TreadNet-enrolled · on NW: signed_by / driver_phone / delivery_receipt suppressed · DOT panel surfaces |
| **Penske Truck Leasing** | 10003436 | Hardcoded customer · VIN + signed_by + unit_no force-required (regardless of sacswor) · "Contract Locked" chips |
| **TMC Transportation** | TMC-001 | `copayment="X"` · build_to_address conditional rule fires (see Inspector — chips show "conditional:copayment-X") |
| **Continental Cold Storage** | CCS-001 | **Ineligible — Credit Hold.** Red row in dropdown, click → Ineligibility Detail screen with remediation guidance |
| **Premier Logistics Group** | PRM-001 | **Ineligible — Past Due + Account on Hold.** Two failed checks; different remediation copy |
| **Acme National Carriers** | ACME-001 | Eligible BUT no form types assigned → hard-block panel inside the wizard |
| **Sunrise Express Freight** | SUN-001 | **Race condition.** Eligible at search, but IBM i Hardblocks at Checkpoint A (mid-session change) |

## User stories covered (Epic E2-CREATE)

| Story | Where to see it |
|---|---|
| US-DISP-010 Customer Identification | Stage 1 typeahead. Eligibility flag + failed checks inline in dropdown rows. CCS-001 / PRM-001 trigger the ineligibility detail screen (OQ-NEW-017 default: option b) |
| US-DISP-011 Form Type Selection (12-form dynamic rendering) | Form types filtered by customer's `allowed_form_types`. ACME-001 demonstrates the empty hard-block path |
| US-DISP-012 Pre-Checkpoint-A Field Capture | Store + Sales Rep + Workstation + Vehicle Status + Payment Mode. v1.8 enum values. OQ-NEW-012/013/015 defaults flagged inline |
| US-DISP-020A Checkpoint A | Step-by-step "Validating with IBM i…" handshake screen with simulated 2-3s latency. Happy / Hardblock / Exception / Timeout branches all reachable |
| US-DISP-013 Location Info | First Stage 2 sub-section. Simulated street autocomplete; DE/NJ tire-fee + UPS zone trigger commentary |
| US-DISP-014 Caller Info + Driver Info | "Caller is the driver" auto-copy checkbox. SMS-locate stub. Dual-channel instructions (driver-visible vs internal). Driver Present / Dropped Unit toggle (signed_by → "DROPPED") |
| US-DISP-015 Service Vehicle Info | Equipment-type driven sub-fields (Power Unit → Trailer #, etc.). Penske hardcoded chips. Conditional DOT 1-8 panel for fleet customers. Emergency flag auto-default from "After cutoff" demo toggle. Structured gate code |
| US-DISP-016 Line Items (7-layer cascading filter) | Region → Store → Category Group → Category → Class → Item → Brand → Size → Vendor. Real-time inventory metrics. Cross-store availability when insufficient. Tire metadata folds inline for tire lines |
| US-DISP-020B Checkpoint B (Check Price + Save Draft / Next) | Iterative check with per-line response cards (price + inventory + customer-allowed). Inventory lock indicator. Save as Draft vs Next branch |
| US-DISP-020C Submit (Checkpoint C) | Final atomic commit screen. Period-close path reachable via demo toggle |
| US-DISP-021 Wizard Draft Persistence | Drafts seeded in Dashboard side-panel + dedicated Drafts page. Save-as-Draft at CP-B routes to the drafts list |
| US-DISP-022 Duplicate Event Detection | Enter unit `T-4789` while on AMAZON-001 — duplicate modal fires with "Continue Anyway + justification" / "Use Existing" paths |
| US-SCHED-001 Tech Assignment | Stage 3 · in-store techs sorted by WO count + GPS recency. One-click assign |

**Skipped per "Not right now" decision:** Manager Authorization Modals
(US-DISP-018, utype M/E/C/W/Z). Triggers that would fire those modals are
preserved in the data and noted in the UI; the modals themselves will be added
in the next iteration.

## Suggested walkthrough order (for client demo)

1. **Land on Dashboard.** Talk through the KPI tiles, aging banner, recent WOs, drafts panel.
2. **Click "New Work Order"** → wizard chrome with the 3-checkpoint step rail.
3. **Type "amaz" in customer search** → eligibility flag + SLA panel surfaces on selection.
4. **Pick NW form type** → form-type dropdown filtered to customer's allowed list. Note OQ chips.
5. **Fill Stage 1 fields → "Generate Work Order Number"** → IBM i handshake screen, ~2-3s, WO# allocated.
6. **Show the WO# banner + Inspector** (right rail) — chips show the source layers applied.
7. **Stage 2 sub-sections** — fill enough to demonstrate auto-copy, conditional fields, equipment-driven sub-fields.
8. **Add line items** through the 7-layer cascade — show inventory metrics.
9. **Check Price** → per-line response cards → choose Next.
10. **Submit** → atomic commit screen → continue to Tech Assignment → assign Marcus Johnson.
11. **Variations**: open Shift+D demo panel → Force Hardblock → re-run from a different customer.
12. **Pick TMC-001** to show the copayment conditional rule active.
13. **Pick CCS-001** to show the Ineligibility Detail screen.
14. **Pick ACME-001** to show the no-form-types hard-block.
15. **Pick Penske 10003436** to show Hardcoded Customer chips.

## Project layout

```
src/
├── api/           Mock IBM i + mirror layer (latency-simulated promises)
├── data/          Customers, form types, inventory, stores, techs, seed WOs
├── store/         Zustand: wizardStore (multi-step state), demoStore (toggles)
├── types/         Shapes for customer / form type / work order
├── components/
│   ├── layout/    AppShell, Sidebar, TopBar
│   └── shared/    RuleChip, StatusBadge, CustomerBadges, EmptyState
├── pages/         Dashboard, DraftsList, AllWorkOrders, TechnicianStatus, LiveMap
└── wizard/
    ├── CreateWorkOrder.tsx   wizard router
    ├── WizardChrome.tsx      progress rail + inspector layout
    ├── WizardInspector.tsx   right-rail live state panel
    ├── DemoControlPanel.tsx  Shift+D demo controls
    ├── stage1/               customer · form type · pre-CP-A fields · ineligibility
    ├── checkpointA/          Generate WO# handshake screen
    ├── stage2/               Location · Caller · Driver · Service Vehicle · Line Items · Duplicate modal
    ├── checkpointB/          Check Price · Save Draft / Next
    ├── checkpointC/          Submit · atomic commit
    └── stage3/               Tech Assignment
```

## Architecture notes

* **State**: `wizardStore` (Zustand) owns the entire WO-in-progress. Cleaner
  than RHF for cross-step rules like "caller-is-driver auto-copy". RHF + Zod
  is wired in for per-section validation when we go deeper into form-level
  enforcement in the next iteration.
* **Cascading filter**: `data/inventory.ts` ships an in-memory dataset plus a
  generic `uniqueLayer(field, filter)` helper that drives every dropdown. To
  add a new SKU, append to `INVENTORY`.
* **API shape**: `mockApi.ts` exposes the three IBM i checkpoint endpoints
  with the same signatures the real backend will. Swapping to a real API is
  a one-file change.
* **Demo control panel**: visibility kept off-screen (Shift+D toggles) so
  screenshots stay clean.
