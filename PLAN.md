# PLAN — Dispatcher Work Order Demo HTML

> A standalone, hand-rolled HTML simulator of the dispatcher Create-Work-Order flow.
> One file, no build step, CDN React + Babel + Tailwind + lucide-react, fully offline-capable after first load.

## 0 · Disposition of prior work

The previous attempt produced a Vite-bundled single-file `dispatcher-demo.html` (~444 KB). That was the wrong approach for this request — the spec calls for a hand-rolled demo. Two small source-code changes from that attempt also live in the tree:

- `src/main.tsx`: `BrowserRouter` → `HashRouter`
- `scripts/inline-dist.mjs`: post-processing to strip `type="module"` / `crossorigin`

**Recommendation:** revert both before producing the new demo (they only matter for the abandoned Vite-build approach, and HashRouter changes dev-mode URLs cosmetically). The new `dispatcher-demo.html` will fully replace the current file at repo root.

---

## 1 · Codebase map

### Routes (real app, [src/App.tsx](src/App.tsx))
| Route | Component | In demo? |
|---|---|---|
| `/dashboard` | [pages/Dashboard.tsx](src/pages/Dashboard.tsx) | ✅ as landing |
| `/create` | [wizard/CreateWorkOrder.tsx](src/wizard/CreateWorkOrder.tsx) | ✅ as wizard |
| `/drafts` | [pages/DraftsList.tsx](src/pages/DraftsList.tsx) | ❌ surface drafts on landing instead |
| `/work-orders`, `/technicians`, `/live-map` | various | ❌ out of scope |

### Components per screen (real app → demo mapping)

| Real-app screen | File(s) | Demo screen |
|---|---|---|
| Dashboard / KPIs / drafts panel | [pages/Dashboard.tsx](src/pages/Dashboard.tsx) | **Landing** (simplified) |
| Wizard chrome / step rail | [wizard/WizardChrome.tsx](src/wizard/WizardChrome.tsx) | **Step indicator** (breadcrumb) |
| Form type select | [wizard/stage1/FormTypeSelect.tsx](src/wizard/stage1/FormTypeSelect.tsx) | **Form type picker** |
| Customer search + eligibility | [wizard/stage1/CustomerSearch.tsx](src/wizard/stage1/CustomerSearch.tsx) + [wizard/stage1/IneligibilityDetail.tsx](src/wizard/stage1/IneligibilityDetail.tsx) | **Customer search** (with inline failure reason) |
| Pre-CP-A fields | [wizard/stage1/PreCheckpointAFields.tsx](src/wizard/stage1/PreCheckpointAFields.tsx) | **Header fields** |
| Generate WO# handshake | [wizard/checkpointA/CheckpointA.tsx](src/wizard/checkpointA/CheckpointA.tsx) | **Generate WO** (400 ms spinner) |
| Stage 2 sub-sections (10) | [wizard/stage2/*](src/wizard/stage2/) | **Header Detail** (collapsed to 5 sections: Location / Customer / Driver / Vehicle / Bill-To+Ship-To) |
| Line items + Check Price | [wizard/stage2/LineItemsSection.tsx](src/wizard/stage2/LineItemsSection.tsx) | **Line items** (per-line price check on add) |
| Totals review | [wizard/stage2/ReviewSection.tsx](src/wizard/stage2/ReviewSection.tsx) | **Totals footer** (live, sticky bottom) |
| Save as Draft | [wizard/useSaveAsDraft.ts](src/wizard/useSaveAsDraft.ts) | **Save as Draft** (gated: hidden after first price check) |
| Submit (Checkpoint C) | [wizard/checkpointC/Submit.tsx](src/wizard/checkpointC/Submit.tsx) | **Submit** (600 ms spinner) |
| Success / done | end of [wizard/stage3/Stage3.tsx](src/wizard/stage3/Stage3.tsx) | **Success screen** (Create Another) |

### Form schemas / validation
Source of truth in real app: [src/store/wizardStore.ts](src/store/wizardStore.ts) (Zustand). No Zod schemas are wired at the section level despite RHF+Zod being in deps. Validation in the demo will be:

- **Stage 1 required:** form type, customer (eligible), store, sales rep, workstation, vehicle status, payment mode
- **Stage 2 required:** location.street, location.city, location.state, location.zip, driver.first_name, driver.phone, vehicle.equipment_type, vehicle.unit_no, ≥1 line item with successful price check
- **Inline red error message** under field when blurred-empty

### Data files in the real app
- [data/customers.ts](src/data/customers.ts) — 8 customers (full shape, eligibility, sacswor, hardcoded overrides)
- [data/formTypes.ts](src/data/formTypes.ts) — 5 form types (NW, GW, TS, PM, EM) — README's "12" is aspirational
- [data/inventory.ts](src/data/inventory.ts) — 11 items + `uniqueLayer` helper for the 7-layer cascade
- [data/stores.ts](src/data/stores.ts) — 5 stores, 12 sales reps, 9 workstations, 5 techs
- [data/seedWorkOrders.ts](src/data/seedWorkOrders.ts) — 6 WOs + 2 drafts

The demo will **borrow shape + values** from these files but flatten where the real app has complexity the demo doesn't need (e.g., sacswor flags, hardcoded overrides, cross-store inventory).

---

## 2 · Dispatcher work order flow (screen by screen)

Demo flow — 10 logical steps under one wizard URL (`#/create`):

| # | Screen | Fields shown | Validation | API call on exit |
|---|---|---|---|---|
| 1 | **Landing** (`#/`) | KPI strip · 2 draft tiles · big CTA | — | none |
| 2 | **Form type picker** | Radio cards: NW, GW, TS, PM, EM (filtered later by customer) | Must select one | none |
| 3 | **Customer search** | Typeahead input · result rows with eligibility pill · click to select | Must select an *eligible* customer (or surface failure reason and block advance) | `mockSearchCustomers(q)` ~150 ms |
| 4 | **Header fields** | Store (dropdown) → Sales Rep (filtered by store) → Workstation (filtered by store) · Vehicle Status (in_shop/on_site/road_call/towed) · Payment Mode (CC/ACH/Cash) | All required | none |
| 5 | **Generate WO** | Spinner + step list ("Validating customer…", "Reserving WO#…") | — | `mockGenerateWO(payload)` ~400 ms → `W0123456` |
| 6 | **Header Detail** | Five collapsible accordion sections:<br>• **Location** (street, city, state, zip, location_type, breakdown_notes, gate_code)<br>• **Customer Info** (auto-filled, read-only)<br>• **Driver** (first_name, last_name, phone, signed_by)<br>• **Service Vehicle** (equipment_type, unit_no, vin, plate, year, make, model)<br>• **Bill-To / Ship-To** (mirror checkbox) | Required fields per § 1 | none |
| 7 | **Line items** | Search input → catalog dropdown → Add Line · table with qty, unit price (from price check), tax, stock indicator · per-row Edit triggers "Re-run price check" pill | ≥1 line · all lines price-checked | `mockPriceCheck(itemNo, qty, customer, state)` ~300 ms per add |
| 8 | **Totals footer** (sticky on Header Detail + Line Items) | Subtotal · Tax (state-driven) · Tire fee (NJ $5 / DE $4 / else $2.50) · Total | — | derived |
| 9 | **Submit** | Read-only review accordion · "Submit Work Order" button | — | `mockSubmit(wo)` ~600 ms |
| 10 | **Success** | WO# big · total · "Create Another" button · "Back to Dashboard" link | — | — |

**Save as Draft** is a secondary button visible from Header fields through Line items, **hidden once first price check completes** (matches real-app behavior — once inventory is conceptually quoted, no more draft).

**Step indicator** at top: 6 nodes (Form type · Customer · Header · Detail · Line items · Submit). Clickable backward, forward gated by completion.

**Browser back/forward** via hash routing — every step advances `window.location.hash` (`#/create/customer`, `#/create/header`, etc.) and listens for `hashchange` to restore state.

---

## 3 · Mock API catalog

All async functions return `Promise` with `setTimeout`. All sync data lives in `const SEED_*` arrays.

| Mock fn | Latency | Request shape | Response shape | Demo behavior |
|---|---|---|---|---|
| `mockSearchCustomers(q)` | 150 ms | `string` | `CustomerSummary[]` | Substring match on name/number/location_code, returns top 10 |
| `mockGetCustomerProfile(num)` | sync | `string` | `Customer` | Looks up from SEED_CUSTOMERS |
| `mockGetFormTypes()` | sync | — | `FormType[]` | Constant; filtered against `customer.allowed_form_types` |
| `mockGenerateWO(payload)` | 400 ms | `{customer_number, form_type, store_id, ...}` | `{wo_number: 'W0123456', status:'allocated'}` OR `{status:'hardblock', reason}` | If customer.eligibility=='N' → hardblock; SUN-001 demo also hardblocks; else allocate sequential WO# |
| `mockPriceCheck(itemNo, qty, customer)` | 300 ms | `{item_no, qty, customer_number, state}` | `{unit_price, ext_price, tax_pct, tire_fee, gp_pct, qty_available, valid:true}` OR `{valid:false, reason}` | List price from catalog; tax_pct from state; tire_fee from state; "Out of stock" if qty > qty_on_hand |
| `mockSubmit(wo)` | 600 ms | full WorkOrder draft | `{wo_number, committed_at, status:'submitted'}` | Always succeeds in happy path |
| `mockSaveDraft(wo)` | sync | full WorkOrder draft | `{draft_id, saved_at}` | Pushes into in-memory `DRAFTS` array, also persists to `window.__demoState` |

**Gap I'm inventing (will flag in `PLAN.md`):** the real `apiCheckpointB` returns a complex per-line result. For the demo's simpler "price check per add" UX, I'm collapsing to one `mockPriceCheck` per item. That's a deliberate simplification.

---

## 4 · Demo file structure

```
dispatcher-demo.html
├── <head>
│   ├── meta charset, viewport, title
│   ├── <link> Tailwind CDN (cdn.tailwindcss.com)
│   ├── <link> system font stack (no web fonts → inline SVG icons only)
│   └── <style> custom: brand colors, step-circle, badge, panel, scrollbar
├── <body>
│   ├── <div id="root">
│   └── <script src="react@18 UMD" />
│   ├── <script src="react-dom@18 UMD" />
│   ├── <script src="@babel/standalone" />
│   └── <script type="text/babel" data-presets="react">
│       ├── // ─── Seed data
│       │   ├── SEED_CUSTOMERS (10 — extends existing 8)
│       │   ├── SEED_STORES (5)
│       │   ├── SEED_REPS / WORKSTATIONS (per-store)
│       │   ├── SEED_FORM_TYPES (5)
│       │   ├── SEED_CATALOG (18 items — tires, batteries, labor, fees)
│       │   ├── SEED_DRAFTS (2)
│       │   └── STATE_TAX_TABLE / TIRE_FEE_TABLE
│       ├── // ─── Mock APIs (Promise + setTimeout)
│       ├── // ─── Store (single useReducer + Context; persisted to window.__demoState)
│       ├── // ─── Icon component (inline SVG)
│       ├── // ─── Atoms: Button, Input, Select, Badge, Spinner, Card, Modal
│       ├── // ─── Screen components: Landing, FormType, CustomerSearch, HeaderFields,
│       │       Generating, HeaderDetail, LineItems, Submit, Success
│       ├── // ─── Step indicator
│       ├── // ─── Tour overlay (coachmark, hand-rolled, dismissable)
│       ├── // ─── Hash router (own implementation, ~20 lines)
│       └── // ─── App + ReactDOM.render
```

### CDN sources (specific versions for reproducibility)
- React 18.3.1 UMD: `unpkg.com/react@18.3.1/umd/react.production.min.js`
- ReactDOM 18.3.1 UMD: `unpkg.com/react-dom@18.3.1/umd/react-dom.production.min.js`
- Babel Standalone 7.x: `unpkg.com/@babel/standalone/babel.min.js`
- Tailwind Play CDN: `cdn.tailwindcss.com` (configured inline with brand red palette)
- **lucide-react NOT used** — Babel Standalone doesn't handle ESM-only packages cleanly. I'll inline ~12 SVG icons (Search, Plus, Trash, Check, AlertTriangle, ChevronRight, ChevronDown, X, Save, ArrowRight, Loader, User). Saves a CDN and keeps the file deterministic.

### State shape (in-memory, no external store lib)
```js
{
  step: 'landing' | 'form-type' | 'customer-search' | 'header-fields' |
        'generating' | 'header-detail' | 'line-items' | 'submit' | 'success',
  formType: 'NW' | 'GW' | 'TS' | 'PM' | 'EM' | null,
  customer: Customer | null,
  storeId, salesRepId, workstationId, vehicleStatus, paymentMode,
  woNumber: string | null,
  location, customer_info, driver, vehicle, billTo, shipTo, shipToSameAsBillTo,
  lineItems: Array<{id, item, qty, unit_price, tax_pct, tire_fee, gp_pct, valid}>,
  priceCheckEverRan: boolean,    // gates Save-as-Draft visibility
  drafts: Draft[],                // mutable, starts with 2 seeded
  tour: { active, step, dismissed },
  toast: { msg, kind } | null
}
```

Mounted on `window.__demoState` for back/forward survival and easy debugging.

### Visual style — pulled from existing app

Inspected [src/index.css](src/index.css) + [tailwind.config.js](tailwind.config.js):
- **Brand red palette** (50–900) — use 600 `#C8102E` for primary buttons, 700 hover
- **Slate-50** page bg, **white** panel bg, **slate-200** borders
- **System font stack** — ui-sans-serif, system-ui, -apple-system, …
- **Panels** — white card · rounded-lg · border-slate-200 · subtle shadow
- **Step circle** — 32px · brand fill when active · slate-200 ring otherwise
- **Badge** pattern — uppercase, px-1.5 py-0.5, rounded, font-mono for codes
- Buttons: `.btn-primary` (red bg) · `.btn-secondary` (white bg, slate border) · `.btn-ghost` (no bg) · `.btn-draft` (amber)

### Guided tour (built-in, dismissable)

Bottom-right floating button labeled **"Show me the flow"**. Click → highlights the next actionable element with an absolute-positioned dark backdrop (rect cut-out via SVG mask or CSS clip-path) + tooltip. Steps:

1. "Start by clicking Create Work Order"
2. "Choose the form type — NW is most common"
3. "Search for the customer. Watch the eligibility badges"
4. "Pick the store, sales rep, and workstation"
5. "Click Generate Work Order — this reserves the WO number"
6. "Fill out location, driver, and vehicle details"
7. "Add line items — each one runs a quick price check"
8. "Review totals and click Submit"

Dismiss via X or "Skip tour". State `tour.dismissed` survives in `window.__demoState`.

---

## 5 · Seed data plan

| Entity | Count | Source |
|---|---|---|
| Customers | **10** (8 from real app + 2 extra eligible nationals to round it out) | [data/customers.ts](src/data/customers.ts) — eligibility flags + failure reasons preserved |
| Stores | **5** | [data/stores.ts](src/data/stores.ts) — Wilkes-Barre, Allentown, Scranton, Hazleton, Princeton NJ |
| Sales reps | **12** | Distributed across the 5 stores |
| Workstations | **9** | One default per store + extras |
| Form types | **5** (NW, GW, TS, PM, EM) | [data/formTypes.ts](src/data/formTypes.ts) |
| Catalog items | **18** | Extend existing 11 with: 4 more tires (size variety), 2 batteries, 1 oil/lube labor code, 1 mount-balance fee, 1 disposal fee, 1 road-service call-out |
| Drafts | **2** | drf-0042 (Amazon NW · Header Detail stage · awaiting VIN) · drf-0041 (TMC PM · Line items · 1 line entered) |

State-driven values:
- **Tax %**: PA 6, NJ 6.63, DE 0, NY 4, OH 5.75, default 6
- **Tire fee**: NJ $5, DE $4, default $2.50

---

## 6 · Verification checklist (mapped to user spec § Verification)

| # | Check | How I'll verify before delivery |
|---|---|---|
| 1 | Opens in Chrome with Wi-Fi off | First load needs CDN; once cached, full offline. Will document this in file header comment. |
| 2 | Full happy-path in <90 s of clicks | Will time my own dry run before delivery |
| 3 | Not-eligible customer surfaces reason | CCS-001 / PRM-001 / SUN-001 in seed data |
| 4 | Adding line item updates price, tax, total, stock | `mockPriceCheck` returns full row; reducer updates totals; stock indicator on catalog row |
| 5 | Save draft mid-flow + resume | Drafts pushed to in-memory list + survive hash navigation |
| 6 | Submit → success screen with WO# | `mockSubmit` 600 ms then success state |
| 7 | File under 500 KB | Budget: HTML scaffold ~3 KB, custom CSS ~5 KB, seed JSON ~15 KB, JSX components ~60–80 KB. Estimate **~100–130 KB total**. CDN scripts loaded at runtime, not counted. |

---

## 7 · Open questions / things I'm flagging

1. **CDN dependency for first load.** User spec says "no internet required after first load" — that's how Tailwind Play, Babel Standalone, and React UMD all work (cached after first hit). But the recipient's *very first* open of the file requires internet. Confirming this is acceptable.
2. **Should I drop the unused `BrowserRouter`→`HashRouter` change** in `src/main.tsx` (it was for the abandoned Vite-build approach)? Same for the `inline-dist.mjs` post-processing additions. My default: revert both.
3. **Tour scope** — 8 steps as listed, or a shorter 4-step "essentials" tour? Default: full 8 steps, but easy to trim.
4. **`react-router-dom` is in the real app's deps but the demo won't use it** — I'm writing a ~20-line hash router inline. OK?
5. **Page count assumption** — the demo is the dispatcher flow only. No `/work-orders`, no `/technicians`, no `/live-map`. The landing screen has a CTA + drafts only. Confirming that's the scope.

---

## 8 · What I'll deliver after approval

1. `dispatcher-demo.html` at repo root (replaces current Vite-built file)
2. Revert `src/main.tsx` and `scripts/inline-dist.mjs` to their pre-demo state
3. A 5-line summary of what's mocked vs. what came straight from the real app

**Stopping here. Confirm the plan and I'll build it.**
