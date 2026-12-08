import appConfig from '@/config/env'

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
    name: 'balanceOf',
    stateMutability: 'view',
    inputs: [{ name: 'account', type: 'address' }],
    outputs: [{ name: '', type: 'uint256' }],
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

/**
 * Adds (or switches to) QDay Aevum in an EIP-1193 wallet.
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
    const code = switchError?.code

    // 4902 = chain not added to the wallet yet
    if (code !== 4902) {
      throw switchError
    }

    await provider.request({
      method: 'wallet_addEthereumChain',
      params: [
        {
          chainId: chainIdHex,
          chainName: appConfig.chain.name,
          nativeCurrency: appConfig.chain.nativeCurrency,
          rpcUrls: [appConfig.chain.rpcUrl],
          blockExplorerUrls: [appConfig.chain.explorerUrl],
        },
      ],
    })

    return { switched: true, added: true }
  }
}
