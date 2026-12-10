/**
 * Local-only completion photo previews.
 *
 * The contract stores a hash and URI. Full images cannot be recovered from the
 * chain, so previews are kept in this browser and matched to the project id.
 * They are clearly labelled as local previews, never as on-chain files.
 */

const PREFIX = 'civicproof.completion-preview.v1.'
const MAX_PREVIEWS_BYTES = 3_500_000

function key(projectId) {
  return `${PREFIX}${projectId}`
}

export function saveCompletionPreviews(projectId, previews) {
  if (typeof window === 'undefined' || !window.localStorage) return
  const payload = JSON.stringify(previews)
  if (new TextEncoder().encode(payload).length > MAX_PREVIEWS_BYTES) return
  try {
    window.localStorage.setItem(key(projectId), payload)
  } catch {
    // A full or disabled storage area must not block the confirmed contract
    // transaction. The on-chain hashes remain the authoritative record.
  }
}

export function getCompletionPreviews(projectId) {
  if (typeof window === 'undefined' || !window.localStorage) return null
  try {
    const raw = window.localStorage.getItem(key(projectId))
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function clearCompletionPreviews(projectId) {
  if (typeof window === 'undefined' || !window.localStorage) return
  try {
    window.localStorage.removeItem(key(projectId))
  } catch {
    // Ignore storage failures.
  }
}
