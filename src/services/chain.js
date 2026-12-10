import appConfig from '@/config/env'

/**
 * Minimal, complete ERC-20 ABI for tUSD8.
 * Amounts are always expressed in the token's smallest unit (uint256), so a
 * human amount of 10 tUSD8 is passed as 10000000 with 6 decimals.
 */
export const ERC20_ABI = [
  {
    type: 'function',
    name: 'name',
    stateMutability: 'view',
    inputs: [],
    outputs: [{ name: '', type: 'string' }],
  },
  {
    type: 'function',
    name: 'symbol',
    stateMutability: 'view',
    inputs: [],
    outputs: [{ name: '', type: 'string' }],
  },
  {
    type: 'function',
    name: 'decimals',
    stateMutability: 'view',
    inputs: [],
    outputs: [{ name: '', type: 'uint8' }],
  },
  {
    type: 'function',
    name: 'totalSupply',
    stateMutability: 'view',
    inputs: [],
    outputs: [{ name: '', type: 'uint256' }],
  },
  {
    type: 'function',
    name: 'balanceOf',
    stateMutability: 'view',
    inputs: [{ name: 'account', type: 'address' }],
    outputs: [{ name: '', type: 'uint256' }],
  },
  {
    type: 'function',
    name: 'allowance',
    stateMutability: 'view',
    inputs: [
      { name: 'owner', type: 'address' },
      { name: 'spender', type: 'address' },
    ],
    outputs: [{ name: '', type: 'uint256' }],
  },
  {
    type: 'function',
    name: 'approve',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'spender', type: 'address' },
      { name: 'amount', type: 'uint256' },
    ],
    outputs: [{ name: '', type: 'bool' }],
  },
  {
    type: 'function',
    name: 'transfer',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'to', type: 'address' },
      { name: 'amount', type: 'uint256' },
    ],
    outputs: [{ name: '', type: 'bool' }],
  },
  {
    type: 'function',
    name: 'transferFrom',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'from', type: 'address' },
      { name: 'to', type: 'address' },
      { name: 'amount', type: 'uint256' },
    ],
    outputs: [{ name: '', type: 'bool' }],
  },
  {
    type: 'event',
    name: 'Transfer',
    inputs: [
      { name: 'from', type: 'address', indexed: true },
      { name: 'to', type: 'address', indexed: true },
      { name: 'value', type: 'uint256', indexed: false },
    ],
  },
  {
    type: 'event',
    name: 'Approval',
    inputs: [
      { name: 'owner', type: 'address', indexed: true },
      { name: 'spender', type: 'address', indexed: true },
      { name: 'value', type: 'uint256', indexed: false },
    ],
  },
]

export const qdayAevum = {
  id: appConfig.chain.id,
  name: appConfig.chain.name,
  nativeCurrency: appConfig.chain.nativeCurrency,
  rpcUrls: {
    default: {
      http: [appConfig.chain.rpcUrl],
    },
  },
  blockExplorers: {
    default: {
      name: 'QDay Aevum Explorer',
      url: appConfig.chain.explorerUrl,
    },
  },
  testnet: true,
}

const KNOWN_CHAINS = Object.freeze({
  1: 'Ethereum Mainnet',
  10: 'OP Mainnet',
  56: 'BNB Smart Chain',
  100: 'Gnosis',
  137: 'Polygon',
  324: 'zkSync Era',
  8453: 'Base',
  42161: 'Arbitrum One',
  43114: 'Avalanche C-Chain',
  11155111: 'Sepolia',
  17000: 'Holesky',
  44002: 'QDay Origin',
  44005: 'QDay Aevum Testnet',
})

/**
 * Human-readable chain name for a wallet-reported chain ID. The wallet may be
 * on a network CivicProof does not support; in that case we still show the
 * numeric chain ID instead of pretending it is Aevum.
 */
export function getChainDisplayName(chainId) {
  if (chainId === null || chainId === undefined) return null
  return KNOWN_CHAINS[chainId] || `Chain ${chainId}`
}

export function explorerAddressUrl(address) {
  if (!address) return appConfig.chain.explorerUrl
  return `${appConfig.chain.explorerUrl.replace(/\/$/, '')}/address/${address}`
}

export function explorerTxUrl(hash) {
  if (!hash) return appConfig.chain.explorerUrl
  return `${appConfig.chain.explorerUrl.replace(/\/$/, '')}/tx/${hash}`
}

export function explorerBlockUrl(blockNumber) {
  if (blockNumber === null || blockNumber === undefined) {
    return appConfig.chain.explorerUrl
  }
  return `${appConfig.chain.explorerUrl.replace(/\/$/, '')}/block/${blockNumber}`
}

function getErrorCode(error) {
  return (
    error?.code ??
    error?.data?.originalError?.code ??
    error?.cause?.code ??
    null
  )
}

/**
 * Adds (or switches to) QDay Aevum in an EIP-1193 wallet using the canonical
 * EIP-3085 parameters published at https://wiki.qday.info/Knowledge/reference/chains.
 * This never requests private keys — the wallet handles the account prompt.
 */
export async function addQdayNetworkToWallet(provider) {
  if (!provider?.request) {
    throw new Error('No EVM wallet provider is available.')
  }

  const chainIdHex = `0x${appConfig.chain.id.toString(16)}`

  try {
    await provider.request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: chainIdHex }],
    })
    return { switched: true, added: false }
  } catch (switchError) {
    // 4902 = chain not added to the wallet yet
    if (getErrorCode(switchError) !== 4902) {
      throw switchError
    }

    await provider.request({
      method: 'wallet_addEthereumChain',
      params: [
        {
          chainId: chainIdHex,
          chainName: appConfig.chain.walletName,
          nativeCurrency: appConfig.chain.nativeCurrency,
          rpcUrls: [appConfig.chain.rpcUrl],
          blockExplorerUrls: [appConfig.chain.explorerUrl],
        },
      ],
    })

    return { switched: true, added: true }
  }
}
