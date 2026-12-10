import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import appConfig from '@/config/env'
import {
  addQdayNetworkToWallet,
  getChainDisplayName,
} from '@/services/chain'
import { fetchNativeBalance, fetchTokenBalance } from '@/services/network'
import { authApi, isApiConfigured } from '@/services/api'
import { useNotifications } from '@/context/NotificationContext'

const WalletContext = createContext(null)

function getInjectedProvider() {
  if (typeof window === 'undefined') return null
  return window.ethereum || null
}

function parseChainId(value) {
  if (typeof value === 'number') return value
  if (typeof value === 'string') {
    return Number.parseInt(value, value.startsWith('0x') ? 16 : 10)
  }
  return null
}

function getErrorCode(error) {
  return (
    error?.code ??
    error?.data?.originalError?.code ??
    error?.cause?.code ??
    null
  )
}

function isUserRejection(error) {
  return getErrorCode(error) === 4001
}

function describeWalletError(error) {
  const code = getErrorCode(error)

  if (code === 4001) {
    return 'The request was declined in your wallet. Nothing was submitted.'
  }
  if (code === -32002) {
    return 'A wallet request is already pending. Open your wallet to continue.'
  }
  if (code === 4100) {
    return 'Your wallet has not authorized this account. Reconnect the wallet.'
  }
  if (code === 4902) {
    return `${appConfig.chain.name} is not configured in your wallet yet.`
  }
  return error?.shortMessage || error?.message || 'The wallet request failed.'
}

export function WalletProvider({ children }) {
  const { notify } = useNotifications()
  const [provider] = useState(() => getInjectedProvider())
  const [status, setStatus] = useState(() =>
    getInjectedProvider() ? 'detecting' : 'unsupported',
  )
  const [address, setAddress] = useState(null)
  const [chainId, setChainId] = useState(null)
  const [tokenState, setTokenState] = useState({
    address: null,
    value: null,
    status: 'idle',
  })
  const [nativeState, setNativeState] = useState({
    address: null,
    value: null,
    status: 'idle',
  })
  const [lastError, setLastError] = useState(null)
  // Keyed by wallet address (same pattern as balances below) so switching
  // accounts never shows another wallet's backend session.
  const [backendState, setBackendState] = useState({
    address: null,
    user: null,
    status: isApiConfigured ? 'idle' : 'disabled',
  })

  const expectedChainId = appConfig.chain.id
  const isWalletAvailable = Boolean(provider)
  const isConnected = Boolean(address)
  const isCorrectNetwork = chainId === expectedChainId
  const isMetaMask = Boolean(provider?.isMetaMask)
  const backendUser =
    backendState.address && backendState.address.toLowerCase() === address?.toLowerCase()
      ? backendState.user
      : null
  const backendStatus = !address
    ? isApiConfigured
      ? 'idle'
      : 'disabled'
    : backendState.address?.toLowerCase() === address.toLowerCase()
      ? backendState.status
      : 'idle'
  const connectedChainName = getChainDisplayName(chainId)
  const walletLabel = isMetaMask ? 'MetaMask' : 'Browser wallet'

  // Derived read state: as soon as the account changes, the previous balance is
  // no longer shown and the UI reports a fresh read in progress.
  const balance = tokenState.address === address ? tokenState.value : null
  const balanceStatus = !address
    ? 'idle'
    : tokenState.address === address
      ? tokenState.status
      : 'loading'
  const nativeBalance =
    nativeState.address === address ? nativeState.value : null
  const nativeBalanceStatus = !address
    ? 'idle'
    : nativeState.address === address
      ? nativeState.status
      : 'loading'

  useEffect(() => {
    if (!provider) return undefined

    let active = true

    const syncWallet = async () => {
      try {
        const [accounts, currentChainId] = await Promise.all([
          provider.request({ method: 'eth_accounts' }),
          provider.request({ method: 'eth_chainId' }),
        ])

        if (!active) return

        setChainId(parseChainId(currentChainId))

        if (accounts?.[0]) {
          setAddress(accounts[0])
          setStatus('connected')
        } else {
          setAddress(null)
          setStatus('disconnected')
        }
      } catch {
        if (!active) return
        setStatus('disconnected')
      }
    }

    syncWallet()

    const handleAccountsChanged = async (accounts) => {
      if (!active) return

      if (!accounts?.length) {
        setAddress(null)
        setTokenState({ address: null, value: null, status: 'idle' })
        setNativeState({ address: null, value: null, status: 'idle' })
        setStatus('disconnected')
        notify({
          variant: 'info',
          title: 'Wallet disconnected',
          description:
            'Your wallet removed access to CivicProof. Reconnect whenever you are ready.',
        })
        return
      }

      setAddress(accounts[0])
      setStatus('connected')
      try {
        const currentChainId = await provider.request({
          method: 'eth_chainId',
        })
        if (active) setChainId(parseChainId(currentChainId))
      } catch {
        // The chain can still be read on the next interaction.
      }
    }

    const handleChainChanged = (nextChainId) => {
      if (!active) return
      setChainId(parseChainId(nextChainId))
    }

    provider.on?.('accountsChanged', handleAccountsChanged)
    provider.on?.('chainChanged', handleChainChanged)

    return () => {
      active = false
      provider.removeListener?.('accountsChanged', handleAccountsChanged)
      provider.removeListener?.('chainChanged', handleChainChanged)
    }
  }, [provider, notify])

  // Restore an existing backend session (HTTP-only cookie) without ever
  // prompting a signature on page load. Signing happens only inside the
  // explicit connect() gesture below.
  useEffect(() => {
    if (!isApiConfigured || !address) return undefined
    let active = true
    authApi
      .me()
      .then((data) => {
        if (!active) return
        if (data?.user && data.user.walletAddress?.toLowerCase() === address.toLowerCase()) {
          setBackendState({ address, user: data.user, status: 'ready' })
        } else {
          setBackendState({ address, user: null, status: 'idle' })
        }
      })
      .catch(() => {
        if (active) setBackendState({ address, user: null, status: 'idle' })
      })
    return () => {
      active = false
    }
  }, [address])

  const signInToBackend = useCallback(
    async (account) => {
      if (!isApiConfigured || !provider || !account) return null
      setBackendState({ address: account, user: null, status: 'pending' })
      const { message } = await authApi.requestNonce(account)
      const signature = await provider.request({
        method: 'personal_sign',
        params: [message, account],
      })
      const data = await authApi.verify(account, message, signature)
      setBackendState({ address: account, user: data.user, status: 'ready' })
      return data.user
    },
    [provider],
  )

  useEffect(() => {
    if (!address) return undefined

    let active = true

    fetchTokenBalance(address)
      .then((value) => {
        if (!active) return
        setTokenState({ address, value, status: 'ready' })
      })
      .catch(() => {
        if (!active) return
        setTokenState({ address, value: null, status: 'error' })
      })

    fetchNativeBalance(address)
      .then((value) => {
        if (!active) return
        setNativeState({ address, value, status: 'ready' })
      })
      .catch(() => {
        if (!active) return
        setNativeState({ address, value: null, status: 'error' })
      })

    return () => {
      active = false
    }
  }, [address])

  const connect = useCallback(async () => {
    setLastError(null)

    if (!provider) {
      setStatus('unsupported')
      notify({
        variant: 'warning',
        title: 'No EVM wallet detected',
        description:
          'Install MetaMask or another EVM-compatible browser wallet, then refresh CivicProof.',
      })
      return null
    }

    setStatus('connecting')

    try {
      const accounts = await provider.request({
        method: 'eth_requestAccounts',
      })

      if (!accounts?.[0]) {
        throw new Error('No wallet account was authorized.')
      }

      const account = accounts[0]
      let currentChainId = parseChainId(
        await provider.request({ method: 'eth_chainId' }),
      )

      setAddress(account)
      setChainId(currentChainId)
      setStatus('connected')

      if (currentChainId !== expectedChainId) {
        try {
          await addQdayNetworkToWallet(provider)
          currentChainId = parseChainId(
            await provider.request({ method: 'eth_chainId' }),
          )
          setChainId(currentChainId)
        } catch (switchError) {
          const message = isUserRejection(switchError)
            ? `Wallet connected, but the request to add or switch to ${appConfig.chain.name} was declined.`
            : `Wallet connected, but the network could not be switched: ${describeWalletError(switchError)}`
          setLastError(message)
          notify({
            variant: 'warning',
            title: 'Wallet connected on another network',
            description: message,
          })
          return account
        }
      }

      notify(
        currentChainId === expectedChainId
          ? {
              variant: 'success',
              title: 'Wallet connected',
              description: `Connected to ${walletLabel} on ${appConfig.chain.name}. No private key was requested or stored.`,
            }
          : {
              variant: 'warning',
              title: 'Wallet connected to another network',
              description: `Switch to ${appConfig.chain.name} before funding or verifying a project.`,
            },
      )

      // Optional backend session: proves wallet control to the API so
      // records created from this wallet persist in PostgreSQL. Failure
      // here never undoes the wallet connection itself.
      if (isApiConfigured && currentChainId === expectedChainId) {
        try {
          await signInToBackend(account)
        } catch (backendError) {
          setBackendState({ address: account, user: null, status: 'idle' })
          notify({
            variant: 'warning',
            title: 'Backend sign-in skipped',
            description: isUserRejection(backendError)
              ? 'You declined to sign the backend sign-in message. Wallet features still work; saved records stay local to this browser.'
              : `Wallet connected, but backend sign-in failed: ${backendError?.message || 'unknown error'}. You can retry from the wallet menu.`,
          })
        }
      }

      return account
    } catch (error) {
      const message = describeWalletError(error)
      setLastError(message)
      setStatus('disconnected')
      notify({
        variant: 'error',
        title: 'Could not connect wallet',
        description: message,
      })
      return null
    }
  }, [provider, expectedChainId, notify, walletLabel, signInToBackend])

  const switchNetwork = useCallback(async () => {
    if (!provider) {
      notify({
        variant: 'warning',
        title: 'No EVM wallet detected',
        description: 'Install an EVM-compatible wallet to switch networks.',
      })
      return false
    }

    setLastError(null)

    try {
      await addQdayNetworkToWallet(provider)
      const currentChainId = parseChainId(
        await provider.request({ method: 'eth_chainId' }),
      )
      setChainId(currentChainId)

      if (currentChainId === expectedChainId) {
        notify({
          variant: 'success',
          title: 'Network switched',
          description: `Your wallet is now on ${appConfig.chain.name}.`,
        })
        return true
      }

      return false
    } catch (error) {
      const message = isUserRejection(error)
        ? 'The network switch was declined in your wallet.'
        : describeWalletError(error)
      setLastError(message)
      notify({
        variant: 'error',
        title: 'Could not switch network',
        description: message,
      })
      return false
    }
  }, [provider, expectedChainId, notify])

  const refreshBalances = useCallback(async () => {
    if (!address) return null

    setTokenState((current) => ({
      address,
      value: current.address === address ? current.value : null,
      status: 'loading',
    }))
    setNativeState((current) => ({
      address,
      value: current.address === address ? current.value : null,
      status: 'loading',
    }))

    const [tokenResult, nativeResult] = await Promise.allSettled([
      fetchTokenBalance(address),
      fetchNativeBalance(address),
    ])

    setTokenState({
      address,
      value: tokenResult.status === 'fulfilled' ? tokenResult.value : null,
      status: tokenResult.status === 'fulfilled' ? 'ready' : 'error',
    })
    setNativeState({
      address,
      value: nativeResult.status === 'fulfilled' ? nativeResult.value : null,
      status: nativeResult.status === 'fulfilled' ? 'ready' : 'error',
    })

    return {
      token: tokenResult.status === 'fulfilled' ? tokenResult.value : null,
      native: nativeResult.status === 'fulfilled' ? nativeResult.value : null,
    }
  }, [address])

  // Retained for callers that only care about the tUSD8 balance.
  const refreshBalance = useCallback(async () => {
    const result = await refreshBalances()
    return result?.token ?? null
  }, [refreshBalances])

  const disconnect = useCallback(() => {
    if (isApiConfigured) {
      authApi.logout().catch(() => {})
    }
    setBackendState({
      address: null,
      user: null,
      status: isApiConfigured ? 'idle' : 'disabled',
    })
    setAddress(null)
    setChainId(null)
    setTokenState({ address: null, value: null, status: 'idle' })
    setNativeState({ address: null, value: null, status: 'idle' })
    setStatus('disconnected')
    setLastError(null)
    notify({
      variant: 'info',
      title: 'Disconnected from CivicProof',
      description:
        'CivicProof has cleared its local session. Your wallet extension may still be connected to this site.',
    })
  }, [notify])

  const value = useMemo(
    () => ({
      provider,
      status,
      address,
      chainId,
      connectedChainName,
      balance,
      balanceStatus,
      nativeBalance,
      nativeBalanceStatus,
      lastError,
      isWalletAvailable,
      isConnected,
      isCorrectNetwork,
      isReady: isConnected && isCorrectNetwork,
      isMetaMask,
      walletLabel,
      connect,
      disconnect,
      switchNetwork,
      refreshBalance,
      refreshBalances,
      expectedChainId,
      backendUser,
      backendStatus,
      signInToBackend,
      isBackendConfigured: isApiConfigured,
    }),
    [
      provider,
      status,
      address,
      chainId,
      connectedChainName,
      balance,
      balanceStatus,
      nativeBalance,
      nativeBalanceStatus,
      lastError,
      isWalletAvailable,
      isConnected,
      isCorrectNetwork,
      isMetaMask,
      walletLabel,
      connect,
      disconnect,
      switchNetwork,
      refreshBalance,
      refreshBalances,
      expectedChainId,
      backendUser,
      backendStatus,
      signInToBackend,
    ],
  )

  return (
    <WalletContext.Provider value={value}>{children}</WalletContext.Provider>
  )
}

export function useWallet() {
  const context = useContext(WalletContext)
  if (!context) {
    throw new Error('useWallet must be used within a WalletProvider')
  }
  return context
}
