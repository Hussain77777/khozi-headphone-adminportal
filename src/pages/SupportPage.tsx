import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { apiGet, apiSend, apiUrl } from '../api/client'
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
  topic_name: string | null
  platform: string | null
  app_version: string | null
  attachments: Array<{ uuid: string; name: string }>
  status: string
  status_name: string
  battery_percent: number | null
  is_connected: number | null
  firmware_version: string | null
  last_error_id: string | null
  received_at: string
}

const platforms: Record<string, string> = { ios: 'iPhone', android: 'Android' }

function mailLink(row: Message) {
  return `mailto:${encodeURIComponent(row.parent_email)}?subject=${encodeURIComponent(`Khozi Halo support ${row.public_id}`)}`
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
  const [openId, setOpenId] = useState<number | null>(null)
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
      setOpenId(null)
      load()
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not close the message')
    }
  }

  const open = rows.find((row) => row.id === openId)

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
            <thead><tr><th>Message</th><th>Parent</th><th>Photos</th><th>Received</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td style={{ maxWidth: 360 }}>
                    <strong>{row.public_id}{row.topic_name ? ` · ${row.topic_name}` : ''}</strong>
                    <div className="support-snippet">{row.message}</div>
                  </td>
                  <td><Link to={`/families/${row.family_id}`}>{row.parent_name}</Link><div className="muted">{row.parent_email}</div></td>
                  <td>{row.attachments.length || 'None'}</td>
                  <td title={formatDateTime(row.received_at)}>{relativeTime(row.received_at)}</td>
                  <td><span className={`chip ${row.status === 'open' ? 'amber' : 'green'}`}>{row.status_name}</span></td>
                  <td><button className="btn secondary" aria-label={`View ${row.public_id}`} onClick={() => setOpenId(row.id)}>View</button></td>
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
      {open ? (
        <div className="modal-backdrop" onClick={(event) => { if (event.target === event.currentTarget) setOpenId(null) }}>
          <div className="modal support-detail" role="dialog" aria-modal="true" aria-labelledby="support-title">
            <div className="page-head">
              <div>
                <h3 id="support-title">{open.topic_name || 'Support message'}</h3>
                <p className="muted">{open.public_id} · {formatDateTime(open.received_at)}</p>
              </div>
              <span className={`chip ${open.status === 'open' ? 'amber' : 'green'}`}>{open.status_name}</span>
            </div>
            <p><Link to={`/families/${open.family_id}`}>{open.parent_name}</Link> · {open.parent_email}</p>
            <p className="note support-message">{open.message}</p>
            <h4>Photos</h4>
            {open.attachments.length === 0 ? <p className="muted">None attached.</p> : (
              <div className="support-photos">
                {open.attachments.map((file) => (
                  <a key={file.uuid} href={apiUrl(`/media/${file.uuid}`)} target="_blank" rel="noreferrer">
                    <img src={apiUrl(`/media/${file.uuid}`)} alt={file.name} />
                  </a>
                ))}
              </div>
            )}
            <h4>When it was sent</h4>
            <p>
              Headphones · {open.headphone_id ? <><Link to={`/headphones/${open.headphone_id}`}>{open.kh_id}</Link>, {open.is_connected ? 'connected' : 'not connected'}</> : 'None added'}
            </p>
            {open.headphone_id ? <p>Firmware · {reported(open.firmware_version)} · Battery · {reported(open.battery_percent, '%')}</p> : null}
            <p>App · {reported(open.app_version)}{open.platform ? ` on ${platforms[open.platform]}` : ''}</p>
            <p>Last error · {open.last_error_id || 'None'}</p>
            <div className="form-actions">
              <a className="btn" href={mailLink(open)}>Reply by email</a>
              {open.status === 'open' ? <button className="btn secondary" onClick={() => close(open)}>Close message</button> : null}
              <button className="btn ghost" autoFocus onClick={() => setOpenId(null)}>Back</button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  )
}
