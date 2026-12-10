# CivicProof Architecture

CivicProof is a community infrastructure funding platform on **QDay Aevum
Testnet** (chain 44005). Contributors fund projects in **tUSD8**; funds sit in a
smart-contract escrow and are released to the contractor only after independent
community verification and a challenge period, or refunded in full if funding
or verification fails.

> **No payment without proof.** Photos and documents support human review;
> they never independently prove that work meets technical standards.

## Frontend architecture

- **React + Vite + Tailwind CSS 4**, React Router, Framer Motion, Lucide icons.
- Routes are code-split (`React.lazy`) with skeleton fallbacks; a keyed
  `PageTransition` gives a subtle fade/slide per route, honouring
  `prefers-reduced-motion` (MotionConfig `reducedMotion="user"` plus a global
  CSS reduction).
- Demo/preview projects (`src/data/demoProjects.js`), local wizard drafts
  (`localStorage`, `publication.onChain = false`) and live on-chain projects are
  three strictly separated data classes. Demo data is always labelled `DEMO`
  and never mixes into live reads, balances or event lists.
- Shared UI primitives live in `src/components/common/` (Button with
  hover/tap motion, Modal with focus trap + Escape + focus restore,
  FormField, Badge, EmptyState, skeleton LoadingState).

## Wallet integration

- Browser-wallet only via EIP-1193 (`window.ethereum`) through viem's
  `createWalletClient`/`createPublicClient`. No backend signer, no wagmi.
- Wallets are detected (MetaMask explicitly labelled; any injected wallet is
  discoverable). Connection state is validated against the chain ID; wrong
  networks get a one-click `wallet_switchEthereumChain`, falling back to
  `wallet_addEthereumChain` with the canonical QDay Aevum parameters
  (RPC `https://rpc-test.qday.info`, explorer
  `https://explorer-test.qday.info`, native `tQDAY`, 18 decimals).
- Balances are live reads: `eth_getBalance` for tQDAY and `balanceOf` for
  tUSD8 (`0x456569838f1d43009A91ebA4263147Afd7233483`, 6 decimals). Amounts are
  parsed to base units with explicit decimal validation — never floats.
- "Disconnect" clears the in-memory app session only; it cannot revoke the
  extension's site permission.
- **Security rules:** the app never requests, transmits or stores private keys,
  seed phrases or passwords; token writes always require a wallet signature;
  nothing is submitted silently; success is claimed only after a confirmed
  receipt.

## Smart contract architecture

One contract, `CivicProofEscrow` (`contracts/src/CivicProofEscrow.sol`,
Solidity 0.8.28, OpenZeppelin `SafeERC20` + `ReentrancyGuard`):

- **No owner, no upgrade path.** All roles are fixed per project at creation:
  creator, contractor, an independent dispute resolver, and 1–25 verifiers
  (creator/contractor/resolver can never be verifiers; the resolver differs
  from creator and contractor). Zero addresses, duplicate verifiers, empty
  verifier sets, zero/over-long metadata, non-positive targets, disordered
  deadlines, zero/over-long challenge periods (max 365 days) and thresholds
  outside 1–10,000 bps all revert at creation.
- **States:** `Funding → Funded → AwaitingCompletion → UnderVerification →
  ChallengePeriod → Completed`, with `Disputed`, `Refundable` and `Cancelled`
  as the recovery branches.
- **Events are the audit trail:** every transition emits an event carrying the
  actor, amounts and free-text rationale/URI inputs (all length-bounded), so
  the UI can render a complete, explorer-linkable history without an indexer.

## ERC-20 payment flow

1. Creator publishes a project (`createProject`). Metadata (brief, evidence
   file hashes, verification terms) is encoded as a compact base64 JSON URI
   plus a keccak256 hash — bounded to 8,192 bytes on-chain.
2. Contributor approves tUSD8 to the escrow (exact amount, or max allowance
   on request), then contributes. The contract measures the balance delta and
   reverts on fee-on-transfer tokens (`UnexpectedTokenAmount`); amounts are
   recorded exactly in base units and aggregated per wallet.
3. At the funding deadline anyone may call `closeFunding`: target met →
   `AwaitingCompletion`; otherwise → `Refundable`.

## Escrow mechanism

Contributions are held by the contract, never by CivicProof. The contractor
has no withdrawal path before verification passes; payment is a single
SafeERC20 transfer of the project's full `totalRaised` from the contract to
the contractor recorded at creation. `releasePayment` is permissionless after
the challenge period, but the destination can never be changed by the caller.

## Community verification

1. The contractor calls `submitCompletion` with a keccak256 evidence hash and
   an evidence URI (our frontend encodes a JSON manifest: description,
   before/after photo names + SHA-256 hashes, document manifest). Full local
   image previews stay in the submitter's browser and are labelled as such.
2. Registered verifiers vote once each (`voteOnCompletion`). Required
   approvals = `ceil(verifiers × minimumApprovalBps / 10,000)`, minimum 1.
   Reaching the threshold starts the challenge period
   (`challengeEndsAt = now + challengePeriod`). If rejections make the
   threshold arithmetically unreachable, the project becomes `Refundable`
   immediately. After `verificationDeadline`, anyone may `expireVerification`
   to open refunds.
3. The Verification Center renders evidence, deadlines, thresholds, progress
   and the full vote record; voting controls appear only for wallets that are
   registered verifiers for that project.

## Dispute handling

During `ChallengePeriod`, stakeholders (creator, contractor, verifiers,
contributors) may `raiseDispute(reason)` — reason length-bounded, optionally
packing an evidence URI. The project enters `Disputed`: `releasePayment`
reverts in that state, so payment cannot bypass an active dispute. Only the
named resolver may `resolveDispute(releaseFunds, resolutionURI)`: `true`
pays the contractor immediately; `false` opens refunds. The resolution
reference is stored and displayed with the outcome.

## Refund mechanism

In `Refundable`, `claimRefund` pays each wallet exactly its recorded
`contributions[projectId][wallet]` and zeroes the record **before** the token
transfer (checks-effects-interactions) under a reentrancy guard, so a second
claim reverts with `NoContribution`. If the token transfer itself fails, the
whole transaction reverts and the entitlement is restored — contributors can
never lose their recorded amount to a failed payout. The Refund Center shows
the reason a project became refundable (failed funding, failed/expired
verification, or a dispute resolved to refunds), per-wallet claimable amounts
and session-confirmed refund hashes.

## Data loading & performance

- Route-level code splitting; lazy-loaded images on project cards.
- Verification cards only fetch vote events in states where votes exist, and
  only query live held balances for refundable projects (where partial claims
  make `totalRaised` stale).
- Event reads start at `VITE_CIVICPROOF_DEPLOYMENT_BLOCK`; keep it accurate
  after deployment.
