import { useCallback, useState } from 'react'
import { useNotifications } from '@/context/NotificationContext'
import { useWallet } from '@/context/WalletContext'
import { describeEscrowError } from '@/services/escrow'

/**
 * Shared transaction lifecycle for contract actions.
 *
 * It never submits silently: the wallet must be connected and on QDay Aevum,
 * and every action is signed by the user in their own wallet.
 */
export function useEscrowAction({ onChanged } = {}) {
  const wallet = useWallet()
  const { notify } = useNotifications()
  const [busy, setBusy] = useState(false)
  const [txStatus, setTxStatus] = useState('idle')
  const [txHash, setTxHash] = useState(null)
  const [error, setError] = useState('')

  const reset = useCallback(() => {
    setTxStatus('idle')
    setTxHash(null)
    setError('')
  }, [])

  const run = useCallback(
    async (action, { title, description, successDescription } = {}) => {
      let account = wallet.address
      if (!account) {
        account = await wallet.connect()
        if (!account) return null
      }
      if (!wallet.isCorrectNetwork) {
        const switched = await wallet.switchNetwork()
        if (!switched) return null
      }

      setBusy(true)
      setError('')
      setTxHash(null)
      setTxStatus('wallet')

      try {
        const result = await action({
          provider: wallet.provider,
          onStatus: (status, payload) => {
            setTxStatus(status)
            if (payload?.hash) setTxHash(payload.hash)
          },
        })
        setTxStatus('confirmed')
        if (result?.hash) setTxHash(result.hash)
        notify({
          variant: 'success',
          title: title || 'Transaction confirmed',
          description: successDescription || description,
        })
        await wallet.refreshBalances?.()
        await onChanged?.()
        return result
      } catch (actionError) {
        const message = describeEscrowError(actionError)
        setError(message)
        setTxStatus('failed')
        notify({
          variant: 'error',
          title: 'Action not completed',
          description: message,
        })
        return null
      } finally {
        setBusy(false)
      }
    },
    [wallet, notify, onChanged],
  )

  return { run, reset, busy, txStatus, txHash, error, setError, wallet }
}

export default useEscrowAction
