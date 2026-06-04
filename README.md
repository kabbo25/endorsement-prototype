# Endorsement Flow — Interactive Prototype (THROWAWAY)

A client-demo prototype of the EARN **beneficiary endorsement / approval chain**, consolidating the
three standalone HTML demos (bundle-build, bundle-edit, cg-review) plus the full approval workflow
into one Next.js app. Every decided domain rule is wired into an in-memory client store — **no API
routes, no database**. State resets on page refresh (acceptable for a demo).

> [!warning] THROWAWAY
> This is a disposable design artifact, not production code. Every product/UX decision it encodes —
> bundle semantics, segments, AND filters, photocopy-at-submit, permanent bans, return-with-direct-resume,
> ban-all safeguards, display-only size — is documented in **[`../endorsement-flow.md`](../endorsement-flow.md)**
> (the grill-session decision log). Read that for the *why* behind anything here.

## Run

```bash
pnpm install
pnpm dev          # http://localhost:3000
```

Other scripts: `pnpm build` (production build + type check), `pnpm lint`.

## The chain

```
Service Provider → CG Committee → UCC → MIS → MNT Wing → PMU → Potential Beneficiaries
```

- **Service Provider** composes a bundle (filter → stage → add segment → submit). Only CG can add after submit.
- **CG Committee** is the first reviewer: reject (permanent ban), add-more (via the photocopied tags), forward.
- **UCC / MIS / MNT** wings: reject, forward to next stage, or return-to-CG with a written request
  (a fulfilled return resumes **directly** at the requesting wing).
- **PMU** is terminal: reject, or final-approve → remaining members become **Potential Beneficiaries**.

## Route map

| Route | Role | What it does |
|---|---|---|
| `/` | — | Role picker (landing) |
| `/sp` | Service Provider | Bundle list (all statuses); create new draft |
| `/sp/[id]` | Service Provider | Build / edit screen: AND filters, status-aware grid, segment tray, stale/tag-edit warn flow, submit (acknowledge modal), recall |
| `/cg` | CG Committee | Inbox: submitted bundles + wing returns (request banner) |
| `/cg/[id]` | CG Committee | Flat review (no tray): reject-selected, add-more (photocopy tags + manual), forward, whole-bundle reject, audit |
| `/wing/[stage]` | UCC / MIS / MNT | `stage ∈ ucc\|mis\|mnt`. Inbox + review: reject-selected, forward, return-to-CG (`?bundle=<id>` opens review) |
| `/pmu` | PMU | Inbox + final review: reject-selected, final approve (`?bundle=<id>` opens review) |
| `/beneficiaries` | — | Flat Potential Beneficiary list (search, print-style header) |
| `/admin/tags` | Admin | Tag rules + "simulate edit অন্ধ rule" → drafts warn, submitted bundles unaffected (photocopy) |

The top `RoleNav` (and the `/` role picker) link every route.

## How it's built

- **State** — `lib/store.tsx` (React context + `useReducer`). All actions and domain rules live here.
  `lib/types.ts` (domain types), `lib/data.ts` (seeded people + tag vocabulary), `lib/seed.ts` (seed bundles),
  `lib/theme.ts` (gov green/yellow palette).
- **Components** — `components/` holds the shared UI (`ReviewList`, `PeopleTable`, `MultiSelect`, `SegmentTray`,
  `RejectModal`, `Modal`, `AuditDrawer`, `SummaryPills`, `StatusChip`, `RoleNav`).
- **Seed bundles** — Bundle 1 = Draft (SP flow), Bundle 2 = SubmittedToCG (CG flow), Bundle 3 = at MIS (wing/PMU flow).
- UI text is **Bengali** throughout.
