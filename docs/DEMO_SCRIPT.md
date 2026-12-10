# CivicProof — 3–5 Minute Demo Script

> **Honesty rule for presenters:** only narrate steps that actually execute on
> camera. If a transaction is pending or reverts, say so and show the receipt/
> error state. Never claim a workflow succeeded unless its transaction
> confirmed and is visible on the explorer. Steps marked **[needs deployment]**
> require the escrow contract deployed to QDay Aevum Testnet and
> `VITE_CIVICPROOF_CONTRACT_ADDRESS` set in the demo build (see
> `contracts/README.md`); until then, present those steps as the labelled demo
> preview and say so explicitly.

**Roles needed:** one funded testnet wallet (contributor). For the full
lifecycle, pre-create one project with three additional wallets as verifiers,
one as contractor and one as dispute resolver. All wallets need tUSD8 and a
little tQDAY for gas.

## 0:00 — Open CivicProof (30s)
- Load the demo URL. Point at the green **DEMO** labelling: sample projects are
  interface previews; block height is live.
- Open **Discover Projects**; open the clearly labelled demo project
  “Community Borehole Restoration” and walk the brief, verification plan and
  sample activity. Say: “This one is a labelled demo — no contract calls.
  The live flow uses identically-shaped on-chain projects.”

## 0:45 — Connect wallet & network (30s)
- Click **Connect wallet**, approve in MetaMask. Show the modal: address,
  chain 44005 QDay Aevum, live tUSD8 and tQDAY balances read from chain.
- (If on the wrong network, use **Switch network** — the app adds the
  canonical Aevum chain parameters itself.)

## 1:15 — Create or open a live project (45s) **[needs deployment]**
- **Create Project** wizard: fill title, community, location, target in tUSD8,
  deadlines, contractor, three verifier addresses, approval threshold
  (e.g. 60%), challenge period, dispute resolver. Add a cover photo (hashed
  locally). Review, then **Publish on-chain** and sign. Show the transaction
  progress → confirmed receipt → the project opens with a real `#projectId`
  and explorer-linked creation hash.
- Alternatively open the pre-created live project from Discover.

## 2:00 — Contribute tUSD8 (45s) **[needs deployment]**
- On an open live project, enter e.g. `10` tUSD8. Sign the allowance, then the
  contribution. Narrate: “10 tUSD8 = 10,000,000 base units — no floats.”
- Show the confirmed hash on the **QDay Aevum explorer**, the updated funding
  bar, and the contribution in **My Contributions** and the project’s event
  list. Repeat from a second wallet if time permits; note per-wallet
  aggregation.

## 2:45 — Completion & community verification (75s) **[needs deployment]**
- Switch to the contractor wallet. After funding closes, open the project →
  **Submit completion evidence**: description, before/after photos, a document.
  Explain the on-chain hash + manifest URI, and that photos support — not
  prove — the work.
- Switch to a verifier wallet → **Verification Center**: evidence, deadline,
  threshold (e.g. 2 of 3), approve. Switch to a second verifier and approve
  again. The card flips to **Challenge period** with the countdown; votes and
  reasons are on-chain.

## 3:50 — Dispute or release (45s)
- Option A (release): after the challenge period, call **Release payment**
  (anyone may trigger it; funds can only go to the contractor). Show the
  explorer `PaymentReleased` event and the contractor's increased tUSD8
  balance.
- Option B (dispute → refund): as a contributor, raise a dispute inside the
  challenge window; show release is now blocked, then resolve as the dispute
  resolver with **Open refunds**, and claim from the **Refund Center**,
  showing the exact-amount refund hash. (Pick ONE branch live per recording;
  mention the other exists.)

## 4:35 — Close (25s)
- **Transaction History**: real escrow activity for the connected wallet,
  every hash explorer-linked. Recap: “Escrow holds the money, verifiers gate
  the release, disputes pause payment, and failures refund exactly — all on
  QDay Aevum with tUSD8.”
- Point at the GitHub repo, tests (46 Foundry tests) and architecture doc.

## Fallbacks
- If the live contract is not deployed for the recording: run steps 0–1 and
  the demo-labelled walkthrough, and state plainly that on-chain steps are
  pending deployment. Do not simulate hashes or receipts.
