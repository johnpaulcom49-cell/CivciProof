import { createPublicClient, formatEther, formatUnits, http } from 'viem'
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

export async function readTokenMetadata({ force = false } = {}) {
  if (cachedTokenMetadata && !force) return cachedTokenMetadata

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

    const onChainDecimals = Number(decimals)
    cachedTokenMetadata = {
      name,
      symbol,
      decimals: onChainDecimals,
      configuredDecimals: appConfig.token.decimals,
      // CivicProof always formats tUSD8 with 6 decimals, but if the configured
      // contract ever reports something else we surface the mismatch instead of
      // silently mis-scaling amounts.
      decimalsMatch: onChainDecimals === appConfig.token.decimals,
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

export async function fetchTokenBalanceRaw(address) {
  if (!address) return null

  return publicClient.readContract({
    address: appConfig.token.address,
    abi: ERC20_ABI,
    functionName: 'balanceOf',
    args: [address],
  })
}

/**
 * tUSD8 has 6 decimals. The raw uint256 from `balanceOf` is formatted with the
 * configured token decimals — never the 18 decimals used by the native token.
 */
export async function fetchTokenBalance(address) {
  const rawBalance = await fetchTokenBalanceRaw(address)
  if (rawBalance === null) return null
  return formatUnits(rawBalance, appConfig.token.decimals)
}

export async function fetchNativeBalance(address) {
  if (!address) return null

  const rawBalance = await publicClient.getBalance({ address })
  return formatEther(rawBalance)
}

export async function fetchTokenAllowance({ owner, spender }) {
  if (!owner || !spender) return null

  const rawAllowance = await publicClient.readContract({
    address: appConfig.token.address,
    abi: ERC20_ABI,
    functionName: 'allowance',
    args: [owner, spender],
  })

  return {
    raw: rawAllowance,
    formatted: formatUnits(rawAllowance, appConfig.token.decimals),
    spender,
  }
}
