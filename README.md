# CivicProof

**Community Verified. Transparently Funded.**

CivicProof is a blockchain-powered community infrastructure funding platform.
Communities pool tUSD8 stablecoins on **QDay Aevum Testnet** to fund essential
repairs — boreholes, water systems, electrical works and other shared services.
Contributions are held in smart-contract escrow and released to a contractor
only after the community's agreed verification conditions are satisfied.

> **Testnet only.** tUSD8 and tQDAY have no real monetary value. CivicProof does
> not hold, custodian or move user funds through a platform account.

- **Live demo:** https://johnpaulcom49-cell.github.io/CivciProof/
- **Repository:** https://github.com/johnpaulcom49-cell/CivciProof
- **Network:** QDay Aevum Testnet · chain `44005` · RPC `https://rpc-test.qday.info`
- **Token:** tUSD8 `0x456569838f1d43009A91ebA4263147Afd7233483` (6 decimals)
- **Escrow contract:** not yet deployed on Aevum — see
  [`docs/SUBMISSION_CHECKLIST.md`](docs/SUBMISSION_CHECKLIST.md) for the exact
  remaining step (funded key → `contracts/script/DeployCivicProof.s.sol` →
  ABI export → env vars → rebuild). The demo runs in honest
  "contract not configured" mode until then; no demo data poses as chain data.

### Screenshots

| Dashboard | Verification Center |
| --- | --- |
| ![Dashboard](docs/screenshots/dashboard-desktop.jpg) | ![Verification Center](docs/screenshots/verification-desktop.jpg) |

| Project detail (labelled demo) | Wallet modal |
| --- | --- |
| ![Project detail](docs/screenshots/project-detail-desktop.jpg) | ![Wallet modal](docs/screenshots/wallet-modal-desktop.jpg) |

More captures (discover, create wizard, refunds, mobile) live in
[`docs/screenshots/`](docs/screenshots/).

---

## Build status — Stage 5: Wallet connection and QDay network integration

This repository currently contains the application foundation plus the complete
community project creation and management experience, now backed by a real
EIP-1193 wallet integration on QDay Aevum Testnet:

- React + Vite + JavaScript (JSX) application shell.
- Tailwind CSS v4 design system (forest, mint and lime on warm off-white) with
  Manrope headings and Inter body type.
- Responsive sidebar, top navigation, mobile drawer, page container, page
  transitions and scroll reveals.
- Reusable buttons, cards, badges, status badges, form controls, dropdowns,
  modals, toasts, empty states, loaders, stat cards, copy buttons and error
  boundary.
- React Router routes for all eight initial pages plus a 404 page.
- Wallet-gated route protection with an honest disconnected / wrong-network
  gate.
- Real EIP-1193 wallet connection (MetaMask and other EVM providers) with
  connect, disconnect, account and chain change detection, network add/switch
  and readable error handling.
- Live QDay Aevum reads: chain ID, latest block, tUSD8 metadata and separate
  **tUSD8 (6 decimals)** and **tQDAY (18 decimals)** balances for the connected
  account.
- ERC-20 token helpers for `balanceOf`, `decimals`, `symbol`, `allowance`,
  `approve` and `transfer`, with a review-before-sign tUSD8 transfer flow.
- Dashboard, discovery and project-detail previews populated with four
  **clearly labelled demo projects** (`Community Borehole Restoration`, `Solar
  Streetlight Installation`, `Community Water Pipeline Repair` and `Rural Health
  Centre Electricity Restoration`), plus sample contributions, activity and
  transaction rows for visual development.
- A five-step project creation wizard covering project information, funding
  terms, verification settings, evidence and review.
- Browser-local draft management: resume, inspect and delete drafts from the
  Create Project page.
- A detailed project page that renders demo projects and local drafts with
  community information, contractor details, evidence, verification conditions,
  transaction activity, lifecycle state and timeline.
- Environment-driven configuration and documented dependencies.
- A tested `CivicProofEscrow` Solidity contract in `contracts/` with
  multi-project escrow, verifier voting, challenge periods, disputes, refunds
  and reentrancy protection.
- Real on-chain project publishing from the wizard, including tUSD8 approval,
  contribution, transaction progress, confirmed receipts, contract reads,
  event history and explorer links.
- Contributor escrow history and verifier cases read directly from the deployed
  contract.
- Foundry deployment script, ABI export and documented testnet deployment flow.

The four preview projects, their sample rows and **local drafts** remain clearly
labelled and are never presented as deployed contracts, escrow events or
blockchain records. They never seed a wallet balance and the UI never invents a
transaction hash. There are **no fake transaction hashes or fictional balances**
in this build.

The escrow contract has not been deployed publicly as part of this repository;
set `VITE_CIVICPROOF_CONTRACT_ADDRESS` after running the documented deployment
script on QDay Aevum Testnet.

---

## Technology stack

| Layer | Choice |
| --- | --- |
| UI | React 19, JavaScript / JSX |
| Build tool | Vite 8 |
| Styling | Tailwind CSS v4 (`@tailwindcss/vite`) |
| Routing | React Router 7 |
| Icons | Lucide React |
| Motion | Framer Motion |
| Blockchain | viem (EIP-1193 wallet + QDay Aevum RPC reads) |
| Fonts | Manrope Variable (display) and Inter Variable (body), self-hosted |
| Contracts | Solidity + Foundry (workspace scaffolded) |
| Linting | ESLint 10 + React Hooks / React Refresh plugins |

---

## Design system

The complete visual language is documented in
[`DESIGN_SYSTEM.md`](DESIGN_SYSTEM.md): palette, typography, spacing, radius,
elevation, reusable components and motion rules.

- **Palette** — forest `#153F35`, deep forest `#102F29`, mint `#E8F3EC`, lime
  `#C7ED75`, warm off-white `#F7F8F5`, plus semantic status colors.
- **Type** — Manrope for headings, Inter for body and UI.
- **Components** — Button (`primary`, `secondary`, `outline`, `destructive`),
  Card, Badge / `StatusBadge` (funding, verification, dispute, completed),
  form controls, animated Dropdown, Modal and EmptyState.
- **Motion** — Framer Motion page transitions, reveals, staggered collections,
  hover and entrance/exit, all respecting `prefers-reduced-motion`.

Design tokens live in `src/index.css` (Tailwind v4 CSS-first theme). Pages
compose the shared primitives rather than defining local styles.

---

## Requirements

- Node.js **20.19+** (or 22.12+) and npm.
- An EVM-compatible browser wallet (MetaMask, Rainbow, etc.) for wallet-gated
  areas.
- Optional: [Foundry](https://book.getfoundry.sh/getting-started/installation)
  for contract work.

## Quick start

```bash
# 1. Install frontend dependencies
npm install

# 2. Create local environment configuration
cp .env.example .env.local

# 3. Start the development server
npm run dev
```

Open <http://localhost:5173>.

Production build and preview:

```bash
npm run build
npm run preview
```

Lint:

```bash
npm run lint
```

---

## Environment variables

Copy `.env.example` to `.env.local`. The defaults already target the official
QDay Aevum testnet; override them only when you know the endpoint is legitimate.

| Variable | Default | Purpose |
| --- | --- | --- |
| `VITE_APP_ENV` | `development` | Visible environment label |
| `VITE_CHAIN_ID` | `44005` | QDay Aevum testnet chain ID |
| `VITE_CHAIN_NAME` | `QDay Aevum Testnet` | Display name |
| `VITE_CHAIN_WALLET_NAME` | `QDay Aevum` | Canonical EIP-3085 name used when adding the chain to a wallet |
| `VITE_RPC_URL` | `https://rpc-test.qday.info` | Public RPC endpoint |
| `VITE_EXPLORER_URL` | `https://explorer-test.qday.info` | Block explorer |
| `VITE_TUSD8_ADDRESS` | `0x4565…3483` | Official tUSD8 token address |
| `VITE_TUSD8_DECIMALS` | `6` | tUSD8 decimals used for balance formatting |
| `VITE_CIVICPROOF_CONTRACT_ADDRESS` | *(empty)* | Deployed `CivicProofEscrow` address |
| `VITE_CIVICPROOF_DEPLOYMENT_BLOCK` | `0` | Block where the escrow was deployed, used to bound event scans |
| `VITE_FAUCET_URL` | `https://faucet.qday.info/en` | Testnet faucet |
| `VITE_QDAY_DOCS_URL` | `https://wiki.qday.info` | QDay documentation |

Never place a private key or seed phrase in any `VITE_*` variable. Vite exposes
these values to the browser.

---

## QDay Aevum Testnet

| Parameter | Value |
| --- | --- |
| Network | QDay Aevum Testnet |
| Wallet network name | `QDay Aevum` (EIP-3085) |
| Chain ID | `44005` (`0xABE5`) |
| RPC | `https://rpc-test.qday.info` |
| Explorer | `https://explorer-test.qday.info` |
| Faucet | `https://faucet.qday.info/en` |
| Native gas token | tQDAY (18 decimals) |
| Settlement token | tUSD8 (6 decimals) |
| tUSD8 contract | `0x456569838f1d43009A91ebA4263147Afd7233483` |

These parameters were checked against the official QDay documentation:
[Chain parameters](https://wiki.qday.info/Knowledge/reference/chains),
[Add QDay to your wallet](https://wiki.qday.info/guide/start/add-network) and
[Token list](https://wiki.qday.info/Knowledge/reference/tokens).

Only rely on addresses published by QDay's official links. CivicProof never
asks for a private key or seed phrase.

---

## Wallet integration

CivicProof uses the browser wallet's EIP-1193 provider through viem. No wallet
SDK or backend signer is involved, and no private key ever reaches the app.

### Connection lifecycle

- Detects an injected wallet on load. MetaMask is labelled explicitly; other
  EIP-1193 providers fall back to "Browser wallet".
- `Connect wallet` requests public accounts only.
- If the wallet is on another chain, CivicProof requests
  `wallet_switchEthereumChain`. If chain `44005` is missing, it sends the
  official EIP-3085 parameters through `wallet_addEthereumChain` using the
  canonical `QDay Aevum` chain name.
- Listens for `accountsChanged` and `chainChanged` and updates balances,
  address, badges and route gates immediately.
- Declined requests (`4001`), pending requests (`-32002`), unauthorized accounts
  (`4100`) and missing chains (`4902`) are surfaced as readable messages.
- Disconnect clears the app session; it does not revoke the extension's site
  permission.
- A wrong network is shown with the wallet's actual chain name and ID, and
  wallet-gated routes stay closed until the user switches.

### Balances

- tUSD8 `balanceOf` is read for the connected address and formatted with
  **6 decimals**.
- Native tQDAY is read with `eth_getBalance` / viem `getBalance` and formatted
  with **18 decimals**.
- Both values are live QDay Aevum reads. If the RPC fails, the UI says
  "Unavailable" rather than inventing a number.
- Token metadata (`symbol`, `decimals`) is read from the contract and checked
  against the configured 6 decimals.

### Token amounts

Every ERC-20 write uses integer base units:

| Human amount | Base units (6 decimals) |
| --- | --- |
| `0.000001` tUSD8 | `1` |
| `1` tUSD8 | `1000000` |
| `10` tUSD8 | `10000000` |

`src/services/token.js` exports `parseTokenAmount`, `formatTokenUnits`,
`validateTokenTransfer`, `sendTokenTransfer`, `sendTokenApproval` and
`waitForTokenTransaction`. The Settings page includes a review-first transfer
flow: recipient, amount and base-unit value are shown before the wallet is asked
to sign. Approve and allowance helpers are ready for the future escrow contract.

### Security rules

- Private keys, seed phrases and wallet passwords are never requested, read or
  stored.
- No transaction is submitted silently. Every write is triggered by an explicit
  user action and confirmed inside the wallet.
- CivicProof does not custody funds and does not hold an escrow balance.

---

## Project structure

```text
Civicproof/
├── public/                     Static assets, favicon and demo imagery
├── src/
│   ├── components/
│   │   ├── common/             Button, Card, Badge, form fields, dropdowns…
│   │   ├── layout/             AppLayout, Sidebar, Topbar, PageHeader…
│   │   ├── motion/             Reveal, StaggerGroup, PageTransition
│   │   ├── dashboard/          Featured project, activity, funding, transactions
│   │   ├── projects/           Shared project card, funding progress
│   │   │   └── create/         Five-step wizard, review and file validation
│   │   └── wallet/             Wallet button, modal, tUSD8 transfer flow, route gate
│   ├── config/                 Environment config, navigation, categories/statuses
│   ├── context/                Notification, wallet and network providers
│   ├── data/                   Labelled demo projects and preview datasets
│   ├── pages/                  Dashboard, Discover, Create, Details, etc.
│   ├── services/               QDay reads, tUSD8 token helpers, local drafts, contract mapper
│   ├── utils/                  Formatting, clipboard, class utilities
│   ├── App.jsx                 Providers, route table, lazy page loading
│   ├── index.css               Tailwind v4 theme and design tokens
│   └── main.jsx                Application entry point
├── contracts/                  Foundry workspace for Solidity contracts
├── .env.example                Documented environment template
├── DESIGN_SYSTEM.md            Palette, type, components and motion rules
├── DEPENDENCIES.md             Third-party licenses
└── README.md
```

### Routes

| Route | Page | Access |
| --- | --- | --- |
| `/` | Overview / Dashboard | Public |
| `/projects` | Discover Projects | Public |
| `/projects/:projectId` | Project Details | Public |
| `/create-project` | Create Project | Wallet required |
| `/contributions` | My Contributions | Wallet required |
| `/verification` | Verification Centre | Wallet required |
| `/transactions` | Transaction History | Wallet required |
| `/settings` | Settings | Public |
| `*` | Not Found | Public |

Wallet-gated routes redirect into an in-page gate. If a wallet is connected on
the wrong chain, the gate asks the user to switch to QDay Aevum before the page
renders.

---

## Project creation and management

`/create-project` is a five-step wizard:

1. **Project information** — title, category, community, location, detailed
   description and the problem being solved.
2. **Funding details** — tUSD8 target, funding deadline, contractor wallet and
   contractor scope.
3. **Verification settings** — authorized verifier wallet addresses, minimum
   approval percentage, verification deadline, challenge period and dispute
   resolver.
4. **Project evidence** — cover image, supporting photographs, supporting
   documents and a location description. File type and size limits are enforced
   per field.
5. **Review and submission** — a complete summary, required confirmations, a
   local draft save, and an explicit **Publish on-chain** action.

**Save local draft** creates a browser-local record under
`civicproof.projects.v1` with `publication.onChain = false` and no transaction
hash. **Publish on-chain** opens the connected wallet and calls
`createProject` on the deployed `CivicProofEscrow` contract. The UI only reports
success after a confirmed receipt and then reads the new project from the
contract. The Create Project page lists saved drafts so they can be resumed,
viewed or deleted; published projects are opened as `chain-<id>` records.

### Evidence handling

- Cover images are accepted as JPEG, PNG or WebP up to 4 MB.
- Supporting photographs are limited to 6 files of up to 5 MB each.
- Supporting documents are limited to 5 files of up to 10 MB each.
- Images are resized and compressed into local previews for browser storage.
- A SHA-256 hash is calculated locally for each selected file where the browser
  supports `crypto.subtle`.
- Files are **not uploaded, pinned or made permanently available on-chain**. The
  UI states this explicitly and never claims a local preview is already stored
  permanently.

### Contract publishing and escrow

`src/services/escrow.js` contains every contract read and write. It maps the
wizard form to `CivicProofEscrow.CreateProjectParams`, encodes project metadata,
initiates tUSD8 approval when needed, contributes to escrow and submits
completion, verification, challenge, dispute and refund actions. `src/config/contracts.js`
centralises the chain, token, escrow address and generated ABI.

Project detail pages read `getProject`, verifiers, required approvals,
contributions and contract events directly from QDay Aevum. Event rows link
their real transaction hashes to the QDay explorer. No action is shown as
successful until the transaction receipt confirms.

### Funding states

The shared status vocabulary in `src/config/projectOptions.js` supports `Draft`,
`Funding`, `Successfully Funded`, `Funding Failed`, `Awaiting Completion`,
`Under Verification`, `Disputed`, `Completed` and `Refund Available`. The project
details page shows the current state, its meaning and the supported lifecycle.

### Community verification, disputes and refunds

The **Verification Center** (`/verification`) lists every contract case that has
reached completion review — awaiting completion, under verification, in its
challenge period, disputed or resolved — with funds held, verification deadline,
approval threshold, approval progress, rejection count and remaining approvals.
Each case card shows the contractor's submitted evidence (description,
before-and-after photograph manifest and documents), the on-chain vote record
with reasons and explorer-linked hashes, and only reveals voting controls to
wallets registered as verifiers for that project. Rejections require a reason,
written to the contract event log. Each verifier wallet can vote once; the
contract rejects duplicates.

The designated contractor submits completion evidence through a dedicated form
(description, before-and-after photographs, supporting documents). The contract
stores a keccak256 evidence hash plus a compact base64 JSON manifest URI; full
photograph previews stay in the submitting browser's local storage and are
labelled "Local preview" — they are never recovered from the chain. The UI
states on both submit and review surfaces that photographs are supporting
evidence, not independent proof that work meets technical standards.

During the challenge period, eligible stakeholders (creator, contractor,
verifiers, contributors) can raise a dispute with a reason and optional evidence
URI. The project moves to `Disputed`, which blocks payment release entirely,
and the detail page shows the reason, supporting evidence, funds held, assigned
resolver and resolution outcome. Only the resolver named at creation can resolve
— releasing the escrow to the contractor or opening refunds.

Payment release happens through `releasePayment` once the approval threshold is
met and the challenge period has elapsed with no active dispute. The
**Refund Center** (`/refunds`) lists the connected wallet's refundable projects
with the refund reason (failed funding, failed/expired verification, or a
dispute resolved to refunds), the exact recorded contribution and a claim button
backed by the contract's zero-before-transfer refund. Claimed refunds from the
session are listed with explorer links, and Transaction History adds a real
"escrow activity" section for the connected wallet alongside the labelled demo
ledger.

---

## Data integrity rules

These rules are part of the product, not just engineering preferences:

1. **Demo data is always labelled.** The four preview projects, sample
   contributions, activity and transaction rows are interface-development data.
   They carry `Demo` / `Sample` labels and are never presented as deployed
   contracts, escrow events or blockchain records.
2. **Preview data never enters live surfaces.** Demo content is kept separate
   from live network reads and from wallet balances. The dashboard, network
   menu and sidebar label which values are real.
3. **No fake wallet balances.** The tUSD8 balance is a `balanceOf` read and
   the tQDAY balance is an `eth_getBalance` read for the connected address.
4. **No invented on-chain transactions.** Sample transaction rows use
   `DEMO-` references that do not resolve on an explorer. Real rows appear only
   after a transaction is signed through the app.
5. **Clear empty states.** Areas without a deployed contract or real activity
   explain what is missing and why.
6. **Local drafts are not on-chain projects.** A draft saved by the wizard stays
   in browser storage with `publication.onChain = false`. It has no contract
   address and no transaction hash, and the UI labels it accordingly on every
   surface.
7. **Publication requires a receipt.** No project is described as deployed until
   the registry/escrow transaction succeeds and returns a receipt. A submitted
   wallet prompt is not publication.
8. **Photos are not proof.** Uploaded photographs support human verification;
   they do not independently prove physical work quality or completion. File
   hashes detect changes; they do not prove what an image shows.
9. **Testnet only.** No mainnet deployment and no real-value tokens.

Live network values on the dashboard are fetched from the configured QDay Aevum
RPC. If the RPC is unavailable, the UI says so instead of falling back to
fabricated values.

Preview imagery is sourced from [Unsplash](https://unsplash.com) under the
Unsplash License and stored locally in `public/demo/` so the interface does not
depend on third-party image requests at runtime.

---

## Wallet security

- CivicProof uses the browser wallet's standard EIP-1193 interface through
  viem and never runs a backend signer.
- It requests public accounts and transaction signatures only.
- It never requests, transmits or stores private keys, seed phrases or wallet
  passwords.
- The app never holds funds; future funding flows will send tUSD8 directly to a
  project escrow contract.
- Token writes use base units derived from the token's 6 decimals and always
  require a wallet confirmation. Nothing is submitted silently.
- "Disconnect" clears the local app session; it does not revoke the wallet
  extension's site permission.

---

## Smart contracts

The `CivicProofEscrow` contract (`contracts/src/CivicProofEscrow.sol`) holds
tUSD8 per project with role-fixed access control, SafeERC20 transfers,
reentrancy guards and checks-effects-interactions refunds. It is covered by 46
Foundry tests (`contracts/test/CivicProofEscrow.t.sol`). See
[`contracts/README.md`](contracts/README.md) for Foundry setup, network
parameters and deployment rules.

Current escrow address: **not yet deployed to QDay Aevum Testnet** — deployment
requires a funded testnet key supplied locally (never in chat); configure via
`VITE_CIVICPROOF_CONTRACT_ADDRESS` and `VITE_CIVICPROOF_DEPLOYMENT_BLOCK` after
deploying, then rebuild. Until then the verification/refund surfaces show an
honest "contract not configured" state rather than demo cases.

---

## Security and quality audit (Prompt 9)

A full functional audit was run against the contract and the built frontend.
Contract findings were verified with executable Foundry tests, including:
access control on every state-changing function; reentrancy on refunds and
contractor payment (malicious callback token); unauthorized withdrawals and
contractor-only payment destination; duplicate voting; approval-threshold
ceiling rounding across verifier counts and basis points; exact base-unit
refund amounts with double-claim prevention; deadline boundaries (submit/vote
at the deadline succeed, expiry one second later, early close/expire/release
revert); invalid state transitions; dispute bypass (release during `Disputed`
and second/late disputes revert); SafeERC20 handling of false-return tokens;
fee-on-transfer contributions reverting with nothing recorded; a blocked
outbound token transfer rolling back refund zeroing so the contributor keeps
their entitlement (and leaving a failed contractor payment retryable in
`ChallengePeriod`); zero-address and invalid-project validation; smallest-unit
(0.000001 tUSD8) precision; and overfunding paid in full to the contractor.

One hardening change resulted: `voteOnCompletion` now bounds `rationaleURI` to
4,096 bytes, matching the other length-bounded inputs (an oversized rationale
reverts without consuming the verifier's vote).

Frontend findings fixed during the audit: WCAG AA contrast for the `muted`
(4.0:1 → 6.0:1 on white), `faint` (2.6:1 → 5.3:1) and `lime-600` on lime-100
(4.2:1 → 5.3:1) text tokens; a focus trap, Escape handling and focus restore in
the shared Modal; a descriptive accessible name for the connected wallet
button; visible focus rings for hidden file inputs; removal of misleading
"live/claimable" indicators when no contract is configured; elimination of
duplicate verification actions on the project page (one implementation per
contract call via `VerificationReviewCard`); real wallet escrow activity in
Transaction History; and redundant per-card chain reads removed (vote/event
scans and held-balance reads now run only in states that need them).

Verified with `npm run lint`, `npm run build`, 46/46 Foundry tests, and browser
suites covering wallet connection/network switching/balances/approvals/
transfers, the creation wizard and drafts, project detail states, and a
Prompt 8/9 suite across five viewports (360px small mobile, 390px large mobile,
820px tablet, 1440px desktop, 1920px large desktop) checking every route for
overflow and console errors, link integrity against the route table, gated
protected routes without a wallet, keyboard focus visibility, Modal focus
trapping, Escape/focus restore, and reduced-motion behaviour.

### Remaining limitations

- **Testnet deployment pending.** No escrow contract address is configured in
  this build, so verification/refund surfaces show their unconfigured empty
  states. Deploying with a locally supplied funded key, exporting the ABI and
  setting `VITE_CIVICPROOF_CONTRACT_ADDRESS` is the remaining step; no
  deployment is faked.
- **Photograph previews are browser-local.** The chain stores hashes and a
  small manifest only; previews are labelled "Local preview" and other
  browsers/verifiers see file names and hashes, not images. A production
  deployment should pin evidence files to content-addressed storage and store
  the resulting CID as the evidence URI.
- **Assumes standard ERC20 behaviour for payouts.** Contributions reject
  fee-on-transfer tokens, but a token that skims outbound transfers would
  deliver less than `totalRaised` to the contractor; tUSD8 is treated as a
  standard transfer token. Payments are exact-amount SafeERC20 transfers.
- **Overfunding is paid in full.** Contributions remain open until the funding
  deadline after the target is reached, and the contractor receives the full
  `totalRaised`. Creators who want a hard cap should set the target accordingly.
- **Event scans start at the configured deployment block.** Vote/activity
  history reads use `getContractEvents` from
  `VITE_CIVICPROOF_DEPLOYMENT_BLOCK`; keep it accurate after deployment or
  history reads widen (or narrow) accordingly.
- **Demo surfaces remain, clearly labelled.** Preview projects, sample
  contributions and the demo ledger are interface-development data and never
  mix into live contract reads.

---

## Backend API (Phase 12)

`server/` contains the production backend: Node.js + Express + Prisma +
PostgreSQL, wallet-signature authentication (single-use nonces, HTTP-only
session cookies), Zod validation, Helmet/CORS/rate-limiting, Cloudinary
uploads, chain-verified contribution/verification/dispute recording, a
database-backed blockchain event-sync service, notifications and a dashboard
API. Projects, contributions, verifications, disputes, transactions and
notifications persist in PostgreSQL across refreshes, logout/login and
server restarts (proven by the backend test suite, including a restart
persistence test). The frontend activates it only when `VITE_API_URL` is set
at build time; the public GitHub Pages demo runs frontend+contract-only.
Full setup (local embedded PostgreSQL, Neon + Render deployment) is in
[`server/README.md`](server/README.md). The backend never holds funds or
private keys, and refuses chain-verification (`503`) until
`CIVICPROOF_CONTRACT_ADDRESS` is configured — it never fakes confirmations.

---

## Dependencies and licenses

All third-party dependencies and their licenses are documented in
[`DEPENDENCIES.md`](DEPENDENCIES.md). Fonts are self-hosted from Fontsource
packages under the SIL Open Font License 1.1.

CivicProof source code is provided for the QDay Aevum Builder Challenge. No
license is granted beyond the terms of that competition unless stated
separately.

---

## Build roadmap

| Stage | Scope | Status |
| --- | --- | --- |
| 1 | Foundation, design system, routing, wallet shell, live reads, labelled demo dashboard preview | Complete |
| 2 | Project creation and management wizard, local drafts, contract-input preparation | Complete (on-chain publishing pending contracts) |
| 3 | Discovery, funding and project-details experience | Preview complete |
| 4 | Wallet connection, QDay network integration, tUSD8/tQDAY balances, token helpers | Complete |
| 5 | Escrow smart contract + tests | Complete (46 Foundry tests; testnet deployment pending funded key) |
| 6 | Contributions, verification workflow and transaction indexing | Complete |
| 7 | Community verification, dispute center and refund center | Complete |
| 8 | Hardening, accessibility, final QA | Complete (see audit above) |
