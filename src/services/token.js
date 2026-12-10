import {
  createWalletClient,
  custom,
  formatUnits,
  isAddress,
  maxUint256,
  parseUnits,
} from 'viem'
import appConfig from '@/config/env'
import { ERC20_ABI, qdayAevum } from '@/services/chain'
import { publicClient } from '@/services/network'

/**
 * tUSD8 token helpers.
 *
 * The token has 6 decimals. Every function that accepts a human-readable amount
 * converts it to integer base units before producing a transaction argument:
 *
 *   10 tUSD8  ->  10000000n
 *   0.000001  ->  1n
 *
 * Nothing in this module submits a transaction unless a UI action explicitly
 * calls it, and every write goes through the wallet's own confirmation prompt.
 */

export const TOKEN_DECIMALS = appConfig.token.decimals

export function isTokenAddress(value) {
  return typeof value === 'string' && isAddress(value)
}

export function formatTokenUnits(rawAmount, options = {}) {
  if (rawAmount === null || rawAmount === undefined) return '—'
  const formatted = formatUnits(BigInt(rawAmount), TOKEN_DECIMALS)
  if (options.maximumFractionDigits === undefined) return formatted

  const [whole, fraction = ''] = formatted.split('.')
  const trimmed = fraction
    .slice(0, options.maximumFractionDigits)
    .replace(/0+$/, '')
  return trimmed ? `${whole}.${trimmed}` : whole
}

/**
 * Convert a user-entered tUSD8 amount into its integer base units.
 * Rejects negative, zero, malformed and over-precise input.
 */
export function parseTokenAmount(value) {
  const normalized = String(value ?? '').trim()

  if (!normalized) {
    throw new Error('Enter a tUSD8 amount.')
  }

  if (!/^\d+(\.\d+)?$/.test(normalized)) {
    throw new Error('Enter a positive tUSD8 amount using digits only.')
  }

  const [, fraction = ''] = normalized.split('.')
  if (fraction.length > TOKEN_DECIMALS) {
    throw new Error(
      `tUSD8 supports at most ${TOKEN_DECIMALS} decimal places.`,
    )
  }

  const amount = parseUnits(normalized, TOKEN_DECIMALS)
  if (amount <= 0n) {
    throw new Error('The amount must be greater than zero.')
  }

  return amount
}

export function describeTokenError(error) {
  let code = null
  let current = error
  const seen = new Set()
  while (current && typeof current === 'object' && !seen.has(current)) {
    seen.add(current)
    if (current.code !== undefined && current.code !== null) {
      code = current.code
      break
    }
    current = current.cause
  }

  const text = `${error?.shortMessage || ''} ${error?.message || ''} ${error?.details || ''}`

  if (
    code === 4001 ||
    /user rejected|declined|rejected the request/i.test(text)
  ) {
    return 'The transaction was declined in your wallet. Nothing was sent.'
  }
  if (code === -32002) {
    return 'A wallet request is already pending. Open your wallet to continue.'
  }
  if (code === 4100) {
    return 'Your wallet has not authorized this account. Reconnect the wallet.'
  }
  return (
    error?.shortMessage ||
    error?.message ||
    'The wallet could not complete this request.'
  )
}

export function createInjectedWalletClient(provider) {
  return createWalletClient({
    chain: qdayAevum,
    transport: custom(provider),
  })
}

export async function getConnectedAccount(provider) {
  const accounts = await provider.request({ method: 'eth_accounts' })
  if (!accounts?.[0]) {
    throw new Error('Connect a wallet before signing a transaction.')
  }
  return accounts[0]
}

export async function assertWalletOnQday(provider) {
  const rawChainId = await provider.request({ method: 'eth_chainId' })
  const chainId = Number.parseInt(rawChainId, rawChainId?.startsWith('0x') ? 16 : 10)

  if (chainId !== appConfig.chain.id) {
    throw new Error(
      `Switch your wallet to ${appConfig.chain.name} before sending tUSD8.`,
    )
  }

  return chainId
}

function assertProvider(provider) {
  if (!provider?.request) {
    throw new Error('No EVM wallet provider is available.')
  }
}

/**
 * Validate a transfer before the review screen is shown. Does not touch the
 * wallet or the network.
 */
export function validateTokenTransfer({ to, amount, balance }) {
  const recipient = String(to ?? '').trim()

  if (!isTokenAddress(recipient)) {
    throw new Error('Enter a valid 42-character EVM recipient address.')
  }

  // Accept either a human-readable string ("10") or an already-converted
  // base-unit bigint. Never re-scale a bigint.
  const amountRaw =
    typeof amount === 'bigint' ? amount : parseTokenAmount(amount)

  if (amountRaw <= 0n) {
    throw new Error('The amount must be greater than zero.')
  }

  if (balance !== null && balance !== undefined) {
    let balanceRaw
    try {
      balanceRaw = parseUnits(String(balance), TOKEN_DECIMALS)
    } catch {
      balanceRaw = null
    }
    if (balanceRaw !== null && amountRaw > balanceRaw) {
      throw new Error('The amount is larger than your available tUSD8 balance.')
    }
  }

  return {
    to: recipient,
    amountRaw,
    amountFormatted: formatUnits(amountRaw, TOKEN_DECIMALS),
  }
}

/**
 * Send tUSD8 to a recipient. The wallet shows the transaction for review and
 * approval before anything is broadcast.
 */
export async function sendTokenTransfer({ provider, to, amount }) {
  assertProvider(provider)

  const transfer = validateTokenTransfer({ to, amount })
  const account = await getConnectedAccount(provider)
  await assertWalletOnQday(provider)

  const walletClient = createInjectedWalletClient(provider)

  const hash = await walletClient.writeContract({
    account,
    chain: qdayAevum,
    address: appConfig.token.address,
    abi: ERC20_ABI,
    functionName: 'transfer',
    args: [transfer.to, transfer.amountRaw],
  })

  return {
    hash,
    from: account,
    ...transfer,
  }
}

/**
 * Approve a spender (for example, the future escrow contract) to move tUSD8.
 * Pass `amount: 'max'` for an unlimited allowance.
 */
export async function sendTokenApproval({ provider, spender, amount }) {
  assertProvider(provider)

  if (!isTokenAddress(spender)) {
    throw new Error('Enter a valid 42-character spender address.')
  }

  const amountRaw = amount === 'max' ? maxUint256 : parseTokenAmount(amount)
  const account = await getConnectedAccount(provider)
  await assertWalletOnQday(provider)

  const walletClient = createInjectedWalletClient(provider)

  const hash = await walletClient.writeContract({
    account,
    chain: qdayAevum,
    address: appConfig.token.address,
    abi: ERC20_ABI,
    functionName: 'approve',
    args: [spender, amountRaw],
  })

  return {
    hash,
    from: account,
    spender,
    amountRaw,
  }
}

export async function waitForTokenTransaction(hash) {
  if (!hash) throw new Error('A transaction hash is required.')
  return publicClient.waitForTransactionReceipt({ hash })
}
