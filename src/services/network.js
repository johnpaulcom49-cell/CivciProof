import { createPublicClient, formatUnits, http } from 'viem'
import appConfig from '@/config/env'
import { ERC20_ABI, qdayAevum } from '@/services/chain'

export const publicClient = createPublicClient({
  chain: qdayAevum,
  transport: http(appConfig.chain.rpcUrl, {
    batch: true,
    retryCount: 2,
    timeout: 15_000,
  }),
})

/**
 * Reads live, public testnet data. Nothing here is simulated: values come
 * directly from the configured QDay Aevum RPC endpoint.
 */

let cachedTokenMetadata = null

async function readTokenMetadata() {
  if (cachedTokenMetadata) return cachedTokenMetadata

  try {
    const [name, symbol, decimals] = await Promise.all([
      publicClient.readContract({
        address: appConfig.token.address,
        abi: ERC20_ABI,
        functionName: 'name',
      }),
      publicClient.readContract({
        address: appConfig.token.address,
        abi: ERC20_ABI,
        functionName: 'symbol',
      }),
      publicClient.readContract({
        address: appConfig.token.address,
        abi: ERC20_ABI,
        functionName: 'decimals',
      }),
    ])

    cachedTokenMetadata = {
      name,
      symbol,
      decimals: Number(decimals),
      address: appConfig.token.address,
    }

    return cachedTokenMetadata
  } catch {
    // Token metadata is optional; the network read below still stands.
    return null
  }
}

export async function fetchNetworkSnapshot() {
  const [chainId, blockNumber, token] = await Promise.all([
    publicClient.getChainId(),
    publicClient.getBlockNumber(),
    readTokenMetadata(),
  ])

  return {
    chainId,
    blockNumber: Number(blockNumber),
    chainIdMatches: chainId === appConfig.chain.id,
    token,
    fetchedAt: Date.now(),
  }
}

export async function fetchTokenBalance(address) {
  if (!address) return null

  const rawBalance = await publicClient.readContract({
    address: appConfig.token.address,
    abi: ERC20_ABI,
    functionName: 'balanceOf',
    args: [address],
  })

  return formatUnits(rawBalance, appConfig.token.decimals)
}
