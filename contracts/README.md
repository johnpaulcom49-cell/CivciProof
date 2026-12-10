# CivicProof Smart Contracts

This directory is the Foundry workspace for CivicProof's escrow contract.
`CivicProofEscrow` is a single multi-project contract that holds tUSD8
contributions, enforces project terms, records verifier votes and pays out or
refunds according to the project state.

The frontend reads and writes this contract directly through viem and the
connected EIP-1193 wallet. It is deployed to **QDay Aevum Testnet only**
(chain `44005`).

## Directory layout

```
contracts/
├── src/       CivicProofEscrow.sol
├── test/      Foundry tests and mock ERC-20 helpers
├── script/    Deployment script and ABI export
└── foundry.toml
```

## Contract model

`CivicProofEscrow` is created once with the official tUSD8 token address. Each
`createProject` call records:

- creator and contractor addresses;
- dispute resolver address;
- funding target and deadline;
- verification deadline, approval threshold (basis points) and challenge period;
- a list of registered verifier addresses;
- a metadata hash and URI.

State moves through `Funding`, `Funded`, `AwaitingCompletion`,
`UnderVerification`, `ChallengePeriod`, `Disputed`, `Completed`,
`Refundable` and `Cancelled`.

Key guarantees:

- Contributions are aggregated per wallet and held by the contract.
- A verifier wallet can vote once; the creator and contractor cannot be
  verifiers and cannot approve their own work.
- Approval starts a challenge period. Payment can only be released after it
  ends, or by the named dispute resolver.
- Failed funding, failed verification or a resolver refund decision moves the
  project to `Refundable`, where each wallet claims exactly its recorded
  contribution.
- Refunds zero the recorded contribution before transferring (checks, effects,
  interactions) and every state-changing flow is `nonReentrant`.
- There is no owner, admin key or upgrade path.

## Install Foundry

```bash
curl -L https://foundry.paradigm.xyz | bash
foundryup
```

Verify the toolchain:

```bash
forge --version
```

## Build and test

```bash
cd contracts
forge test -vv
forge fmt --check
forge build
```

The test suite covers project creation, contributions, target and deadline
handling, failed-funding refunds, completion evidence, verifier authorization,
duplicate votes, approval thresholds, challenge periods, disputes, payment
release, invalid inputs, unauthorized access and reentrancy.

## Network

| Parameter | Value |
| --- | --- |
| Network | QDay Aevum Testnet |
| Chain ID | `44005` |
| RPC | `https://rpc-test.qday.info` |
| Explorer | `https://explorer-test.qday.info` |
| Settlement token | tUSD8 (`0x456569838f1d43009A91ebA4263147Afd7233483`, 6 decimals) |
| Gas token | tQDAY |

The RPC endpoint is configured in `foundry.toml` as the `aevum` endpoint.

## Deploy

Deployment requires a dedicated testnet-only key supplied through the
environment. Never commit a private key, mnemonic or `.env` file.

```bash
cd contracts
cp .env.example .env        # fill PRIVATE_KEY locally
set -a && source .env && set +a

forge script script/DeployCivicProof.s.sol:DeployCivicProof \
  --rpc-url aevum \
  --broadcast
```

Only deploy after `forge test` passes. The script logs the deployed address and
the exact `VITE_CIVICPROOF_CONTRACT_ADDRESS` value for the frontend.

After deployment, export the ABI consumed by the frontend:

```bash
node script/export-abi.mjs
```

This regenerates `src/contracts/CivicProofEscrowAbi.js`. Then add the address
and deployment block to the frontend environment:

```bash
VITE_CIVICPROOF_CONTRACT_ADDRESS=0x...
VITE_CIVICPROOF_DEPLOYMENT_BLOCK=123456
```

`VITE_CIVICPROOF_DEPLOYMENT_BLOCK` bounds event scans so the application does
not walk the entire test chain.

## Frontend integration

The frontend uses the contract for:

- publishing a project from the creation wizard (after explicit wallet
  approval);
- approving tUSD8 and contributing to a project;
- reading project terms, funding totals, verifier counts, evidence and lifecycle
  state;
- reading project events and linking their transaction hashes to the QDay
  explorer;
- contractor completion evidence submission;
- verifier approval or rejection;
- closing funding, releasing payment after the challenge period;
- raising and resolving disputes;
- claiming refunds.

No private key is ever requested or stored by the application.

## Security notes

- Testnet only. tUSD8 and tQDAY have no real monetary value.
- Verify contract source on the QDay explorer after deployment.
- Treat the explorer as the source of truth for transaction history.
- Do not deploy these contracts to a mainnet.
