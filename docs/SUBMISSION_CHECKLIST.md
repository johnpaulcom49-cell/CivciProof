# Submission Checklist — QDay Aevum Builder Challenge

Status key: ✅ done · ⏳ pending (owner action) · ❌ blocked (see note)

| Item | Status | Evidence / next step |
| --- | --- | --- |
| Public GitHub repository | ✅ | https://github.com/johnpaulcom49-cell/CivciProof (public) |
| MIT LICENSE | ✅ | `LICENSE` in repo root |
| No secrets in repo | ✅ | Secret scan clean; only `.env.example` placeholders tracked; `.env*`, `dist`, Foundry artefacts gitignored |
| README (overview, stack, setup, security, limitations) | ✅ | Repo root `README.md` |
| Architecture documentation | ✅ | `docs/ARCHITECTURE.md` |
| Contract source + tests | ✅ | `contracts/src/CivicProofEscrow.sol`, 46 Foundry tests passing |
| Deployment scripts | ✅ | `contracts/script/DeployCivicProof.s.sol`, `export-abi.mjs` |
| Frontend production build | ✅ | `npm run build` clean; SPA fallback configured (`vercel.json`, `public/_redirects`) |
| Public demo URL | ✅ | https://johnpaulcom49-cell.github.io/CivciProof/ (GitHub Pages via `.github/workflows/deploy-pages.yml`; SPA deep links via `404.html` fallback; base-path-safe build). Production env: see below. |
| Actual Aevum Testnet integration (frontend) | ✅ | Live RPC reads: block height, chain 44005 detection, tUSD8/tQDAY balances, explorer links |
| Verified contract deployment on Aevum | ❌ | **Blocked:** needs a funded testnet key supplied locally by the owner (never in chat). Run the deploy script in `contracts/README.md`, then `node contracts/script/export-abi.mjs`, set `VITE_CIVICPROOF_CONTRACT_ADDRESS` + `VITE_CIVICPROOF_DEPLOYMENT_BLOCK`, rebuild, redeploy frontend. |
| tUSD8 payment flow end-to-end on testnet | ❌ | Blocked by the same deployment step. Flow is implemented and contract-tested locally (incl. Anvil ABI round-trip), but no public testnet transaction exists yet. Do not claim otherwise. |
| Screenshots | ✅ | `docs/screenshots/` (dashboard, discover, project detail, verification, refunds, create wizard, wallet modal, mobile) |
| Demo script (3–5 min) | ✅ | `docs/DEMO_SCRIPT.md` — includes honest fallbacks if the contract is not yet deployed |
| Demo video / presentation | ⏳ | Record following `docs/DEMO_SCRIPT.md` once the contract is deployed |
| DoraHacks registration & submission | ⏳ | Owner action before the official deadline; confirm submission ID here once filed |

## Production environment variables (frontend)

Public-safe only — never put private keys or secrets in `VITE_*` variables
(they ship in the bundle):

- `VITE_CIVICPROOF_CONTRACT_ADDRESS` — escrow address after deployment.
- `VITE_CIVICPROOF_DEPLOYMENT_BLOCK` — block the escrow was deployed at
  (event scans start here).
- `VITE_QDAY_RPC_URL` / explorer overrides only if self-hosting a node;
  defaults already point at the official Aevum testnet endpoints.

## Final review vs challenge requirements

- ✅ Community funding with tUSD8 on QDay Aevum (frontend fully wired; awaits contract deploy).
- ✅ Smart-contract escrow with verification-gated release and exact refunds (code + 46 tests).
- ✅ Community verification, disputes, challenge period, refund center.
- ✅ Wallet connection, network switching, live balances, explorer linking.
- ✅ Separated, clearly labelled demo content; no fabricated transactions.
- ❌ **Mandatory gap:** no deployed/verified escrow contract and no end-to-end
  testnet tUSD8 transaction yet. This must be completed (funded key → deploy →
  ABI export → env → rebuild → redeploy → record demo) before claiming full
  readiness.
