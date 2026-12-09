# CivicProof

**Community Verified. Transparently Funded.**

CivicProof is a blockchain-powered community infrastructure funding platform.
Communities pool tUSD8 stablecoins on **QDay Aevum Testnet** to fund essential
repairs — boreholes, water systems, electrical works and other shared services.
Contributions are held in smart-contract escrow and released to a contractor
only after the community's agreed verification conditions are satisfied.

> **Testnet only.** tUSD8 and tQDAY have no real monetary value. CivicProof does
> not hold, custodian or move user funds through a platform account.

---

## Build status — Stage 1: Foundation

This repository currently contains the Stage 1 application foundation:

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
- Real EIP-1193 wallet connection (MetaMask and other EVM providers), network
  add/switch and live tUSD8 balance reads.
- Live QDay Aevum network reads: chain ID, latest block and tUSD8 metadata.
- Dashboard, discovery and project-detail previews populated with four
  **clearly labelled demo projects** (`Community Borehole Restoration`, `Solar
  Streetlight Installation`, `Community Water Pipeline Repair` and `Rural Health
  Centre Electricity Restoration`), plus sample contributions, activity and
  transaction rows for visual development.
- Environment-driven configuration and documented dependencies.
- Foundry workspace scaffold for the upcoming escrow and registry contracts.

**Not built yet (later stages):** escrow/registry Solidity contracts, on-chain
project creation, contributions, verification workflows and transaction
indexing. Those areas still show clear, honest empty states. The four preview
projects and their related rows are sample data marked **Demo** / **Sample** on
every surface — they are not deployed contracts, escrow events or blockchain
records, and they never seed a wallet balance. There are **no fake transaction
hashes or fictional balances** in this build.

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
| `VITE_RPC_URL` | `https://rpc-test.qday.info` | Public RPC endpoint |
| `VITE_EXPLORER_URL` | `https://explorer-test.qday.info` | Block explorer |
| `VITE_TUSD8_ADDRESS` | `0x4565…3483` | Official tUSD8 token address |
| `VITE_TUSD8_DECIMALS` | `6` | tUSD8 decimals used for balance formatting |
| `VITE_CIVICPROOF_CONTRACT_ADDRESS` | *(empty)* | Escrow address once deployed |
| `VITE_FAUCET_URL` | `https://faucet.qday.info/en` | Testnet faucet |
| `VITE_QDAY_DOCS_URL` | `https://wiki.qday.info` | QDay documentation |

Never place a private key or seed phrase in any `VITE_*` variable. Vite exposes
these values to the browser.

---

## QDay Aevum Testnet

| Parameter | Value |
| --- | --- |
| Network | QDay Aevum Testnet |
| Chain ID | `44005` (`0xABE5`) |
| RPC | `https://rpc-test.qday.info` |
| Explorer | `https://explorer-test.qday.info` |
| Faucet | `https://faucet.qday.info/en` |
| Native gas token | tQDAY (18 decimals) |
| Settlement token | tUSD8 (6 decimals) |
| tUSD8 contract | `0x456569838f1d43009A91ebA4263147Afd7233483` |

Only rely on addresses published by QDay's official links. CivicProof never
asks for a private key or seed phrase.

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
│   │   ├── projects/           Shared project card and funding progress
│   │   └── wallet/             Wallet button, wallet modal, route gate
│   ├── config/                 Environment config and navigation model
│   ├── context/                Notification, wallet and network providers
│   ├── data/                   Labelled demo projects and preview datasets
│   ├── pages/                  Dashboard, Discover, Create, Details, etc.
│   ├── services/               QDay chain reads and wallet network helpers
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

## Data integrity rules

These rules are part of the product, not just engineering preferences:

1. **Demo data is always labelled.** The four preview projects, sample
   contributions, activity and transaction rows are interface-development data.
   They carry `Demo` / `Sample` labels and are never presented as deployed
   contracts, escrow events or blockchain records.
2. **Preview data never enters live surfaces.** Demo content is kept separate
   from live network reads and from wallet balances. The dashboard, network
   menu and sidebar label which values are real.
3. **No fake wallet balances.** The tUSD8 balance shown is a `balanceOf` read
   for the connected address.
4. **No invented on-chain transactions.** Sample transaction rows use
   `DEMO-` references that do not resolve on an explorer. Real rows appear only
   after a transaction is signed through the app.
5. **Clear empty states.** Areas without a deployed contract or real activity
   explain what is missing and why.
6. **Photos are not proof.** Uploaded photographs support human verification;
   they do not independently prove physical work quality or completion.
7. **Testnet only.** No mainnet deployment and no real-value tokens.

Live network values on the dashboard are fetched from the configured QDay Aevum
RPC. If the RPC is unavailable, the UI says so instead of falling back to
fabricated values.

Preview imagery is sourced from [Unsplash](https://unsplash.com) under the
Unsplash License and stored locally in `public/demo/` so the interface does not
depend on third-party image requests at runtime.

---

## Wallet security

- CivicProof uses the browser wallet's standard EIP-1193 interface.
- It requests public accounts and transaction signatures only.
- It never requests, transmits or stores private keys, seed phrases or wallet
  passwords.
- The app never holds funds; future funding flows will send tUSD8 directly to a
  project escrow contract.
- "Disconnect" clears the local app session; it does not revoke the wallet
  extension's site permission.

---

## Smart contracts

The `contracts/` folder is a Foundry workspace scaffold. Stage 1 does not deploy
a contract. See [`contracts/README.md`](contracts/README.md) for Foundry setup,
network parameters and deployment rules.

Current escrow address: **not deployed** (configure via
`VITE_CIVICPROOF_CONTRACT_ADDRESS` after deployment).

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
| 2 | Escrow and registry smart contracts + tests | Next |
| 3 | Project creation and on-chain publishing | Planned |
| 4 | Discovery, funding and project details | Planned |
| 5 | Community verification workflow | Planned |
| 6 | Transaction history and contribution records | Planned |
| 7 | Hardening, accessibility, final QA | Planned |
