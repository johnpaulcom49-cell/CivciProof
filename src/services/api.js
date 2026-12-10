/**
 * Backend API client (Phase 12).
 *
 * Active only when VITE_API_URL is set in this build. When unset, every
 * helper is a no-op / resolves empty so the existing demo + on-chain flows
 * keep working unchanged (e.g. the public GitHub Pages demo build has no
 * backend configured).
 *
 * Sessions use the backend's HTTP-only cookie (`civicproof_session`), so
 * requests always send credentials and no token is stored in JS-accessible
 * storage.
 */
const API_BASE = String(import.meta.env.VITE_API_URL || '').replace(/\/$/, '')

export const isApiConfigured = Boolean(API_BASE)
export const API_URL = API_BASE

export class ApiClientError extends Error {
  constructor(message, { status = 0, code = undefined } = {}) {
    super(message)
    this.name = 'ApiClientError'
    this.status = status
    this.code = code
  }
}

async function apiRequest(path, { method = 'GET', body, form } = {}) {
  if (!isApiConfigured) {
    throw new ApiClientError('Backend API is not configured in this build', {
      code: 'API_NOT_CONFIGURED',
    })
  }
  const headers = {}
  const init = { method, headers, credentials: 'include' }
  if (form !== undefined) {
    init.body = form
  } else if (body !== undefined) {
    headers['content-type'] = 'application/json'
    init.body = JSON.stringify(body)
  }

  let response
  try {
    response = await fetch(`${API_BASE}${path}`, init)
  } catch {
    throw new ApiClientError(
      'Could not reach the CivicProof backend. Check the API URL and try again.',
      { code: 'NETWORK_ERROR' },
    )
  }

  const text = await response.text()
  let json
  try {
    json = text ? JSON.parse(text) : null
  } catch {
    json = null
  }

  if (!response.ok) {
    throw new ApiClientError(
      json?.message || `Request failed (${response.status})`,
      { status: response.status, code: json?.code },
    )
  }
  return json?.data ?? json
}

export const authApi = {
  async requestNonce(walletAddress) {
    return apiRequest(`/api/auth/nonce?wallet=${encodeURIComponent(walletAddress)}`)
  },
  async verify(walletAddress, message, signature) {
    return apiRequest('/api/auth/verify', {
      method: 'POST',
      body: { walletAddress, message, signature },
    })
  },
  async me() {
    return apiRequest('/api/auth/me')
  },
  async logout() {
    return apiRequest('/api/auth/logout', { method: 'POST' })
  },
}

export const projectsApi = {
  async list(params = {}) {
    const query = new URLSearchParams()
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null && value !== '') {
        query.set(key, String(value))
      }
    }
    return apiRequest(`/api/projects?${query.toString()}`)
  },
  async get(idOrSlug) {
    return apiRequest(`/api/projects/${encodeURIComponent(idOrSlug)}`)
  },
  async featured() {
    return apiRequest('/api/projects/featured')
  },
  async mine() {
    return apiRequest('/api/projects/my-projects')
  },
  async create(data) {
    return apiRequest('/api/projects', { method: 'POST', body: data })
  },
  async update(idOrSlug, data) {
    return apiRequest(`/api/projects/${encodeURIComponent(idOrSlug)}`, {
      method: 'PATCH',
      body: data,
    })
  },
  async contributions(idOrSlug) {
    return apiRequest(`/api/projects/${encodeURIComponent(idOrSlug)}/contributions`)
  },
}

export const contributionsApi = {
  async verify(transactionHash) {
    return apiRequest('/api/contributions/verify', {
      method: 'POST',
      body: { transactionHash },
    })
  },
  async mine() {
    return apiRequest('/api/contributions/my-contributions')
  },
}

export const usersApi = {
  async me() {
    return apiRequest('/api/users/me')
  },
  async updateMe(data) {
    return apiRequest('/api/users/me', { method: 'PATCH', body: data })
  },
  async overview() {
    return apiRequest('/api/dashboard/overview')
  },
}

export const notificationsApi = {
  async list() {
    return apiRequest('/api/notifications')
  },
  async markRead(id) {
    return apiRequest(`/api/notifications/${encodeURIComponent(id)}/read`, {
      method: 'PATCH',
    })
  },
  async markAllRead() {
    return apiRequest('/api/notifications/read-all', { method: 'PATCH' })
  },
}

export const transactionsApi = {
  async list() {
    return apiRequest('/api/transactions')
  },
}
