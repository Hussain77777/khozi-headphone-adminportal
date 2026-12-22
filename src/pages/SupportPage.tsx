import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { apiGet, apiSend } from '../api/client'
import Pagination from '../components/ui/Pagination'
import { EmptyState, ErrorState, LoadingState, UnauthorizedState } from '../components/states/StatusScreens'
import { useAuth } from '../auth/AuthContext'
import { useToast } from '../components/ui/Toast'
import { formatDateTime, relativeTime, reported } from '../utils/format'
import type { ApiResponse } from '../types'

type Message = {
  id: number
  public_id: string
  family_id: number
  headphone_id: number | null
  parent_name: string
  parent_email: string
  kh_id: string | null
  message: string
  status: string
  status_name: string
  battery_percent: number | null
  is_connected: number | null
  firmware_version: string | null
  last_error_id: string | null
  received_at: string
}

type AppError = {
  id: number
  error_id: string
  error_type: string
  app_version: string
  platform: string
  total: number
  last_seen_at: string
}

export default function SupportPage() {
  const { can } = useAuth()
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const [rows, setRows] = useState<Message[]>([])
  const [meta, setMeta] = useState<ApiResponse<Message[]>['meta']>()
  const [errors, setErrors] = useState<AppError[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const allowed = can('recovery.check')
  const status = params.get('status') ?? 'open'
  const page = params.get('page') || '1'
  const perPage = params.get('per_page') || '8'

  const load = useCallback(() => {
    setError('')
    const query = new URLSearchParams({ page, per_page: perPage })
    if (status) query.set('status', status)
    Promise.all([
      apiGet<Message[]>(`/support?${query}`),
      apiGet<AppError[]>('/support/errors')
    ]).then(([list, appErrors]) => {
      setRows(list.data)
      setMeta(list.meta)
      setErrors(appErrors.data)
    }).catch((err: Error) => setError(err.message)).finally(() => setLoading(false))
  }, [page, perPage, status])

  useEffect(() => { if (allowed) load() }, [allowed, load])
  if (!allowed) return <UnauthorizedState />

  const close = async (row: Message) => {
    try {
      await apiSend(`/support/${row.id}/close`, 'POST', {})
      toast(`${row.public_id} closed`)
      load()
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not close the message')
    }
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Support</h1>
          <p className="muted">Messages parents send from the app. Reply by email, and never ask for a PIN.</p>
        </div>
      </div>
      <div className="tabs" style={{ marginBottom: 12 }}>
        {[['open', 'Open'], ['closed', 'Closed'], ['', 'All']].map(([code, label]) => (
          <button key={code} className={status === code ? 'active' : ''} onClick={() => setParams({ status: code })}>{label}</button>
        ))}
      </div>
      {loading ? <LoadingState /> : null}
      {error ? <ErrorState message={error} onRetry={load} /> : null}
      {!loading && !error && rows.length === 0 ? <EmptyState title="No messages here" hint="New messages from the app appear on this page." /> : null}
      {rows.length > 0 ? (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Message</th><th>Parent</th><th>Headphones when sent</th><th>Received</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td><strong>{row.public_id}</strong><div style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', maxWidth: 420 }}>{row.message}</div></td>
                  <td><Link to={`/families/${row.family_id}`}>{row.parent_name}</Link><div className="muted">{row.parent_email}</div></td>
                  <td>
                    {row.headphone_id ? <Link to={`/headphones/${row.headphone_id}`}>{row.kh_id}</Link> : 'None added'}
                    {row.headphone_id ? <div className="muted">Firmware {reported(row.firmware_version)} · Battery {reported(row.battery_percent, '%')} · {row.is_connected ? 'Connected' : 'Not connected'}</div> : null}
                    {row.last_error_id ? <div className="muted">Last error {row.last_error_id}</div> : null}
                  </td>
                  <td>{formatDateTime(row.received_at)}</td>
                  <td><span className={`chip ${row.status === 'open' ? 'amber' : 'green'}`}>{row.status_name}</span></td>
                  <td>{row.status === 'open' ? <button className="btn secondary" onClick={() => close(row)}>Close</button> : null}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {meta ? <Pagination page={meta.page} lastPage={meta.last_page} from={meta.from} to={meta.to} total={meta.total} perPage={meta.per_page} onPage={(value) => setParams({ status, page: String(value), per_page: perPage })} onPerPage={(value) => setParams({ status, per_page: String(value) })} /> : null}
        </div>
      ) : null}
      {!loading && !error ? (
        <div className="card" style={{ marginTop: 12 }}>
          <h3>App errors</h3>
          <p className="muted">Anonymous, and only from parents who switched diagnostics on.</p>
          {errors.length === 0 ? <p>None reported.</p> : errors.map((item) => (
            <p key={item.id}>{item.error_id} · {item.error_type} · {item.platform} · app {item.app_version} · {item.total} time{item.total === 1 ? '' : 's'}, last {relativeTime(item.last_seen_at)}</p>
          ))}
        </div>
      ) : null}
    </>
  )
}
