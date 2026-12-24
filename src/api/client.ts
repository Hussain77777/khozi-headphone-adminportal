import type { ApiResponse } from '../types'

// npm run dev sends /api on to VITE_API_URL, see vite.config.ts.
const API_URL = import.meta.env.DEV ? '/api' : import.meta.env.VITE_API_URL

let csrfToken = ''

async function parse<T>(response: Response): Promise<ApiResponse<T>> {
  const body = await response.json().catch(() => ({ success: false, message: 'Something went wrong', data: null }))
  if (!response.ok) {
    const error = new Error(body.message || 'Request failed') as Error & { status: number; errors?: Record<string, string> }
    error.status = response.status
    error.errors = body.errors
    throw error
  }
  return body
}

export async function ensureCsrf() {
  if (csrfToken) return csrfToken
  const response = await fetch(`${API_URL}/auth/csrf`, { credentials: 'include' })
  const body = await parse<{ csrf_token: string }>(response)
  csrfToken = body.data.csrf_token
  return csrfToken
}

export async function apiGet<T>(path: string) {
  const response = await fetch(`${API_URL}${path}`, { credentials: 'include' })
  return parse<T>(response)
}

async function send(path: string, method: string, payload?: unknown) {
  const token = await ensureCsrf()
  return fetch(`${API_URL}${path}`, {
    method,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      'X-CSRF-Token': token
    },
    body: payload === undefined ? undefined : JSON.stringify(payload)
  })
}

export async function apiSend<T>(path: string, method: string, payload?: unknown) {
  let response = await send(path, method, payload)
  // Another tab got a newer security token. The server refused this request
  // before doing anything, so it is safe to send it once more.
  if (response.status === 419) {
    csrfToken = ''
    response = await send(path, method, payload)
  }
  return parse<T>(response)
}

export function apiUrl(path: string) {
  return `${API_URL}${path}`
}
