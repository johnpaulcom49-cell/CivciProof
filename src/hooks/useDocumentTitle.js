import { useEffect } from 'react'

/**
 * Keeps the browser tab title in sync with the active route without leaving
 * stale titles behind. This only touches the document, not React state.
 */
export function useDocumentTitle(title) {
  useEffect(() => {
    const previousTitle = document.title
    document.title = title

    return () => {
      document.title = previousTitle
    }
  }, [title])
}

export default useDocumentTitle
