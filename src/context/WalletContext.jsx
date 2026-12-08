import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import appConfig from '@/config/env'
import { addQdayNetworkToWallet } from '@/services/chain'
import { fetchTokenBalance } from '@/services/network'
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

function describeWalletError(error) {
  if (error?.code === 4001) {
    return 'The request was declined in your wallet.'
  }
  if (error?.code === -32002) {
    return 'A wallet request is already pending. Open your wallet to continue.'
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
  const [balance, setBalance] = useState(null)
  const [balanceStatus, setBalanceStatus] = useState('idle')
  const [lastError, setLastError] = useState(null)

  const expectedChainId = appConfig.chain.id
  const isWalletAvailable = Boolean(provider)
  const isConnected = Boolean(address)
  const isCorrectNetwork = chainId === expectedChainId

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
        setBalance(null)
        setBalanceStatus('idle')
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

  useEffect(() => {
    if (!address) return undefined

    let active = true

    fetchTokenBalance(address)
      .then((value) => {
        if (!active) return
        setBalance(value)
        setBalanceStatus('ready')
      })
      .catch(() => {
        if (!active) return
        setBalance(null)
        setBalanceStatus('error')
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

      let currentChainId = parseChainId(
        await provider.request({ method: 'eth_chainId' }),
      )

      if (currentChainId !== expectedChainId) {
        try {
          await addQdayNetworkToWallet(provider)
          currentChainId = parseChainId(
            await provider.request({ method: 'eth_chainId' }),
          )
        } catch (switchError) {
          if (switchError?.code === 4001) {
            throw new Error(
              'CivicProof runs on QDay Aevum Testnet. Network access was declined in your wallet.',
              { cause: switchError },
            )
          }
          throw switchError
        }
      }

      setAddress(accounts[0])
      setChainId(currentChainId)
      setStatus('connected')

      notify(
        currentChainId === expectedChainId
          ? {
              variant: 'success',
              title: 'Wallet connected',
              description: `Connected on ${appConfig.chain.name}. No private key was requested or stored.`,
            }
          : {
              variant: 'warning',
              title: 'Wallet connected to another network',
              description: `Switch to ${appConfig.chain.name} before funding or verifying a project.`,
            },
      )

      return accounts[0]
    } catch (error) {
      const message = describeWalletError(error)
      setLastError(message)
      setStatus(address ? 'connected' : 'disconnected')
      notify({
        variant: 'error',
        title: 'Could not connect wallet',
        description: message,
      })
      return null
    }
  }, [provider, expectedChainId, notify, address])

  const switchNetwork = useCallback(async () => {
    if (!provider) {
      notify({
        variant: 'warning',
        title: 'No EVM wallet detected',
        description: 'Install an EVM-compatible wallet to switch networks.',
      })
      return false
    }

    try {
      await addQdayNetworkToWallet(provider)
      const currentChainId = parseChainId(
        await provider.request({ method: 'eth_chainId' }),
      )
      setChainId(currentChainId)
      setLastError(null)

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
      const message =
        error?.code === 4001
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

  const refreshBalance = useCallback(async () => {
    if (!address) return null

    try {
      const value = await fetchTokenBalance(address)
      setBalance(value)
      setBalanceStatus('ready')
      return value
    } catch {
      setBalanceStatus('error')
      return null
    }
  }, [address])

  const disconnect = useCallback(() => {
    setAddress(null)
    setChainId(null)
    setBalance(null)
    setBalanceStatus('idle')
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
      balance,
      balanceStatus,
      lastError,
      isWalletAvailable,
      isConnected,
      isCorrectNetwork,
      isReady: isConnected && isCorrectNetwork,
      connect,
      disconnect,
      switchNetwork,
      refreshBalance,
      expectedChainId,
    }),
    [
      provider,
      status,
      address,
      chainId,
      balance,
      balanceStatus,
      lastError,
      isWalletAvailable,
      isConnected,
      isCorrectNetwork,
      connect,
      disconnect,
      switchNetwork,
      refreshBalance,
      expectedChainId,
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
