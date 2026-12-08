# CivicProof Smart Contracts

This directory is the Foundry workspace for CivicProof's escrow and project
registry contracts. **No contract has been deployed in Stage 1.** The frontend
will only display contract-backed data after a real deployment on QDay Aevum
Testnet (chain `44005`).

## Directory layout

```
contracts/
├── src/       Solidity contracts
├── test/      Foundry tests
├── script/    Deployment scripts
└── foundry.toml
```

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
forge build
forge test
```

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

## Deployment rules

- **Testnet only.** Never deploy these contracts to a mainnet.
- Never commit private keys, mnemonic phrases or `.env` files.
- Use a dedicated deployment wallet funded only with testnet tQDAY.
- Verify contract source on the QDay explorer after deployment.
- Publish the deployed escrow address to the frontend through
  `VITE_CIVICPROOF_CONTRACT_ADDRESS` in `.env.local`.

## Deploy (once contracts exist)

```bash
cd contracts
forge script script/DeployCivicProof.s.sol:DeployCivicProof \
  --rpc-url aevum \
  --private-key "$PRIVATE_KEY" \
  --broadcast
```

Only run this after the contract implementation and tests are complete, and
only with a testnet key. The frontend does not request or store private keys.

## Stage 1 scope

Stage 1 establishes the workspace layout and network configuration. Contract
implementation, tests and deployment arrive in later build stages. Until then,
the UI shows honest empty states rather than simulated project or transaction
data.
