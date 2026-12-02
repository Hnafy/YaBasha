const BASE_URL = import.meta.env.VITE_API_BASE_URL

function buildUrl(path) {
  if (!BASE_URL) throw new Error('VITE_API_BASE_URL is missing')
  return `${BASE_URL}${path.startsWith('/') ? path : `/${path}`}`
}

export async function api(path, options = {}) {
  const { method = 'GET', body, headers, ...rest } = options
  const res = await fetch(buildUrl(path), {
    method,
    credentials: 'include',
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(headers || {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
    ...rest,
  })

  const contentType = res.headers.get('content-type') || ''
  const payload = contentType.includes('application/json') ? await res.json().catch(() => null) : await res.text().catch(() => null)

  if (!res.ok) {
    const message = payload?.message || (typeof payload === 'string' && payload) || `Request failed (${res.status})`
    const error = new Error(message)
    error.status = res.status
    error.payload = payload
    throw error
  }

  return payload?.data !== undefined ? payload.data : payload
}

export const apiClient = {
  get: (path, options) => api(path, { ...options, method: 'GET' }),
  post: (path, body, options) => api(path, { ...options, method: 'POST', body }),
  patch: (path, body, options) => api(path, { ...options, method: 'PATCH', body }),
  delete: (path, options) => api(path, { ...options, method: 'DELETE' }),
}
