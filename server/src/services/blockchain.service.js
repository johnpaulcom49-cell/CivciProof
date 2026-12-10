import {
  createPublicClient,
  decodeEventLog,
  http,
  parseAbiItem,
} from 'viem'
import { config, isContractConfigured } from '../config/environment.js'
import { ApiError } from '../utils/ApiError.js'
import escrowAbi from '../contracts/escrowAbi.json' with { type: 'json' }

export const ESCROW_ABI = escrowAbi

const chain = {
  id: config.chain.chainId,
  name: 'QDay Aevum Testnet',
  nativeCurrency: { name: 'tQDAY', symbol: 'tQDAY', decimals: 18 },
  rpcUrls: { default: { http: [config.chain.rpcUrl] } },
}

let client = null
export function getPublicClient() {
  if (!client) {
    client = createPublicClient({ chain, transport: http(config.chain.rpcUrl) })
  }
  return client
}

export function escrowAddress() {
  if (!isContractConfigured()) {
    throw new ApiError(
      503,
      'CivicProof escrow contract is not configured on this server',
      'CHAIN_NOT_CONFIGURED',
    )
  }
  return config.chain.escrowAddress
}

function sameAddress(a, b) {
  return (
    typeof a === 'string' &&
    typeof b === 'string' &&
    a.toLowerCase() === b.toLowerCase()
  )
}

/**
 * Fetch a transaction + receipt and decode the first matching escrow event.
 * Nothing about contributor/amount/status is trusted from the client: every
 * value returned here is read from the chain by the backend.
 */
async function fetchDecodedEvent(txHash, eventName) {
  const address = escrowAddress()
  const publicClient = getPublicClient()
  let transaction
  let receipt
  try {
    transaction = await publicClient.getTransaction({ hash: txHash })
    receipt = await publicClient.getTransactionReceipt({ hash: txHash })
  } catch {
    throw new ApiError(
      404,
      'Transaction not found on QDay Aevum Testnet',
      'TX_NOT_FOUND',
    )
  }
  if (receipt.status !== 'success') {
    throw new ApiError(
      422,
      'Transaction reverted on-chain',
      'TX_REVERTED',
    )
  }
  if (!transaction.to || !sameAddress(transaction.to, address)) {
    throw new ApiError(
      422,
      'Transaction was not sent to the CivicProof escrow contract',
      'TX_WRONG_TARGET',
    )
  }
  for (const log of receipt.logs) {
    if (!sameAddress(log.address, address)) continue
    try {
      const decoded = decodeEventLog({
        abi: ESCROW_ABI,
        data: log.data,
        topics: log.topics,
      })
      if (decoded.eventName === eventName) {
        return {
          from: transaction.from,
          blockNumber: receipt.blockNumber,
          logIndex: log.logIndex,
          args: decoded.args,
        }
      }
    } catch {
      // Not a decodable escrow event log; keep scanning.
    }
  }
  throw new ApiError(
    422,
    `No ${eventName} event found in this transaction`,
    'EVENT_NOT_FOUND',
  )
}

export async function verifyContributionTransaction(txHash) {
  const result = await fetchDecodedEvent(txHash, 'ContributionReceived')
  return {
    blockNumber: result.blockNumber,
    logIndex: result.logIndex,
    contractProjectId: Number(result.args.projectId),
    contributor: result.args.contributor,
    amountBaseUnits: BigInt(result.args.amount).toString(),
  }
}

export async function verifyVerifierVoteTransaction(txHash) {
  const result = await fetchDecodedEvent(txHash, 'VerifierVoted')
  return {
    blockNumber: result.blockNumber,
    logIndex: result.logIndex,
    contractProjectId: Number(result.args.projectId),
    verifier: result.args.verifier,
    approve: Boolean(result.args.approve),
    rationaleURI: String(result.args.rationaleURI || ''),
  }
}

export async function verifyCompletionTransaction(txHash) {
  const result = await fetchDecodedEvent(txHash, 'CompletionSubmitted')
  return {
    blockNumber: result.blockNumber,
    logIndex: result.logIndex,
    contractProjectId: Number(result.args.projectId),
    contractor: result.args.contractor,
    evidenceHash: result.args.evidenceHash,
    evidenceURI: String(result.args.evidenceURI || ''),
  }
}

export async function verifyDisputeRaisedTransaction(txHash) {
  const result = await fetchDecodedEvent(txHash, 'DisputeRaised')
  return {
    blockNumber: result.blockNumber,
    logIndex: result.logIndex,
    contractProjectId: Number(result.args.projectId),
    raisedBy: result.args.raisedBy,
    reason: String(result.args.reason || ''),
  }
}

export async function verifyDisputeResolvedTransaction(txHash) {
  const result = await fetchDecodedEvent(txHash, 'DisputeResolved')
  return {
    blockNumber: result.blockNumber,
    logIndex: result.logIndex,
    contractProjectId: Number(result.args.projectId),
    resolver: result.args.resolver,
    releaseFunds: Boolean(result.args.releaseFunds),
    resolutionURI: String(result.args.resolutionURI || ''),
  }
}

export async function verifyProjectCreatedTransaction(txHash) {
  const result = await fetchDecodedEvent(txHash, 'ProjectCreated')
  return {
    blockNumber: result.blockNumber,
    logIndex: result.logIndex,
    contractProjectId: Number(result.args.projectId),
    creator: result.args.creator,
    contractor: result.args.contractor,
    targetBaseUnits: BigInt(result.args.target).toString(),
  }
}

export async function latestBlockNumber() {
  return getPublicClient().getBlockNumber()
}

export async function readEscrowEvents(fromBlock, toBlock, eventName) {
  const address = escrowAddress()
  const logs = await getPublicClient().getContractEvents({
    address,
    abi: ESCROW_ABI,
    eventName,
    fromBlock,
    toBlock,
  })
  return logs
}

export { parseAbiItem }
