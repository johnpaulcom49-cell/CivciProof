const parseChainId = (value, fallback) => {
  const parsed = Number.parseInt(value ?? '', 10)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback
}

const parseDecimals = (value, fallback) => {
  const parsed = Number.parseInt(value ?? '', 10)
  return Number.isFinite(parsed) && parsed >= 0 && parsed <= 36 ? parsed : fallback
}

const parseBlockNumber = (value, fallback = 0) => {
  const parsed = Number.parseInt(value ?? '', 10)
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback
}

const readString = (value, fallback = '') => {
  const normalized = typeof value === 'string' ? value.trim() : ''
  return normalized || fallback
}

export const appConfig = Object.freeze({
  name: 'CivicProof',
  tagline: 'Community Verified. Transparently Funded.',
  description:
    'A community infrastructure funding platform where contributions are held in smart-contract escrow and released after agreed verification conditions are met.',
  environment: readString(import.meta.env.VITE_APP_ENV, 'development'),
  isTestnet: true,
  chain: Object.freeze({
    id: parseChainId(import.meta.env.VITE_CHAIN_ID, 44005),
    name: readString(import.meta.env.VITE_CHAIN_NAME, 'QDay Aevum Testnet'),
    // Canonical EIP-3085 chainName published by QDay's official docs.
    walletName: readString(import.meta.env.VITE_CHAIN_WALLET_NAME, 'QDay Aevum'),
    shortName: 'QDay Aevum',
    rpcUrl: readString(
      import.meta.env.VITE_RPC_URL,
      'https://rpc-test.qday.info',
    ),
    explorerUrl: readString(
      import.meta.env.VITE_EXPLORER_URL,
      'https://explorer-test.qday.info',
    ),
    faucetUrl: readString(
      import.meta.env.VITE_FAUCET_URL,
      'https://faucet.qday.info/en',
    ),
    docsUrl: readString(
      import.meta.env.VITE_QDAY_DOCS_URL,
      'https://wiki.qday.info',
    ),
    nativeCurrency: Object.freeze({
      name: 'tQDAY',
      symbol: 'tQDAY',
      decimals: 18,
    }),
  }),
  token: Object.freeze({
    address: readString(
      import.meta.env.VITE_TUSD8_ADDRESS,
      '0x456569838f1d43009A91ebA4263147Afd7233483',
    ),
    symbol: 'tUSD8',
    decimals: parseDecimals(import.meta.env.VITE_TUSD8_DECIMALS, 6),
  }),
  contracts: Object.freeze({
    escrow: readString(
      import.meta.env.VITE_CIVICPROOF_CONTRACT_ADDRESS,
      '',
    ),
    // The block where the escrow was deployed. Used as the lower bound for
    // event history queries so the app does not scan the entire test chain.
    deploymentBlock: parseBlockNumber(
      import.meta.env.VITE_CIVICPROOF_DEPLOYMENT_BLOCK,
      0,
    ),
  }),
  links: Object.freeze({
    qday: 'https://qday.io',
    qdayDocs: readString(
      import.meta.env.VITE_QDAY_DOCS_URL,
      'https://wiki.qday.info',
    ),
    faucet: readString(
      import.meta.env.VITE_FAUCET_URL,
      'https://faucet.qday.info/en',
    ),
  }),
})

export const isEscrowConfigured = Boolean(appConfig.contracts.escrow)

export default appConfig
