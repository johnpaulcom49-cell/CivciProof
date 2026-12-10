import appConfig from '@/config/env'
import { CIVICPROOF_ESCROW_ABI } from '@/contracts/CivicProofEscrowAbi'

/**
 * Central contract configuration used by every blockchain read and write.
 *
 * Addresses come from environment variables so a testnet deployment can be
 * changed without touching application code. The ABI is generated from the
 * compiled Foundry artifact by `contracts/script/export-abi.mjs`.
 */
export const civicProofContracts = Object.freeze({
  chainId: appConfig.chain.id,
  rpcUrl: appConfig.chain.rpcUrl,
  explorerUrl: appConfig.chain.explorerUrl,
  token: Object.freeze({
    address: appConfig.token.address,
    symbol: appConfig.token.symbol,
    decimals: appConfig.token.decimals,
  }),
  escrow: Object.freeze({
    address: appConfig.contracts.escrow,
    deploymentBlock: appConfig.contracts.deploymentBlock,
    abi: CIVICPROOF_ESCROW_ABI,
  }),
})

export const isEscrowConfigured = Boolean(civicProofContracts.escrow.address)

export function requireEscrowAddress() {
  if (!isEscrowConfigured) {
    throw new Error(
      'The CivicProof escrow contract is not configured. Add VITE_CIVICPROOF_CONTRACT_ADDRESS to .env.local after deployment.',
    )
  }
  return civicProofContracts.escrow.address
}

export default civicProofContracts
