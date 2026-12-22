export function relativeTime(value?: string | null) {
  if (!value) return 'Not reported'
  const diff = Date.now() - new Date(value).getTime()
  const minutes = Math.max(0, Math.round(diff / 60000))
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`
  const days = Math.round(hours / 24)
  if (days === 1) return 'Yesterday'
  return `${days} days ago`
}

/** A value the app may not have sent yet. */
export function reported(value?: string | number | null, unit = '') {
  return value === null || value === undefined || value === '' ? 'Not reported' : `${value}${unit}`
}

export function batteryTone(value?: number | null) {
  if (value === null || value === undefined) return 'gray'
  if (value <= 10) return 'red'
  return value <= 20 ? 'amber' : 'green'
}

export function formatDate(value?: string | null) {
  if (!value) return '—'
  return new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

export function formatDateTime(value?: string | null) {
  if (!value) return '—'
  return new Date(value).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  })
}

export function personName(firstName?: string | null, lastName?: string | null) {
  return [firstName, lastName].filter(Boolean).join(' ').trim()
}

export function initials(name: string) {
  return name.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()
}

export function familyLabel(parentName?: string | null) {
  if (!parentName) return 'Unassigned'
  const last = parentName.trim().split(/\s+/).pop()
  return `${last} family`
}

export function formatCount(value?: number | null) {
  return Number(value || 0).toLocaleString('en-GB')
}

export function ukDateLine(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Europe/London'
  }).formatToParts(date)
  const pick = (type: string) => parts.find((part) => part.type === type)?.value || ''
  return `${pick('weekday')} ${pick('day')} ${pick('month')} ${pick('year')}`
}

export function weekOfLabel(date = new Date()) {
  const london = new Date(date.toLocaleString('en-US', { timeZone: 'Europe/London' }))
  const day = london.getDay()
  const mondayOffset = day === 0 ? -6 : 1 - day
  london.setDate(london.getDate() + mondayOffset)
  return london.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}
