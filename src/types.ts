export type ApiResponse<T> = {
  success: boolean
  message: string
  data: T
  meta?: {
    page: number
    per_page: number
    total: number
    last_page: number
    from: number
    to: number
    next_cursor: number | null
  }
  errors?: Record<string, string>
}

export type StaffProfile = {
  id: number
  first_name: string
  last_name: string
  email: string
  role: string
  role_label: string
  totp_enabled: boolean
  permissions: string[]
}

export type LookupItem = {
  id: number
  code: string
  name: string
  description?: string | null
  note_required?: number | boolean
  request_required?: number | boolean
  version?: string
  is_latest?: number | boolean
  break_bypass?: number | boolean
}

export type Lookups = Record<string, LookupItem[]> & {
  feature_flags: { code: string; name: string; enabled: number | boolean; description: string }[]
  app_settings: { code: string; value: string; label: string }[]
  roles: { id: number; name: string; label: string }[]
}
