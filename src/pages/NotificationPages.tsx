import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { apiGet, apiSend } from '../api/client'
import Pagination from '../components/ui/Pagination'
import { LoadingState } from '../components/states/StatusScreens'
import { useAuth } from '../auth/AuthContext'
import { useToast } from '../components/ui/Toast'
import { formatDateTime } from '../utils/format'
import type { ApiResponse, LookupItem } from '../types'

type Row = {
  id: number
  title: string
  category_name: string
  audience_name: string
  audience_count: number
  scheduled_at: string
  sent_at: string
  status_name: string
  status_code: string
  blocked: number
  blocked_reason: string
  sent_count: number
  delivered_count: number
  failed_count: number
}

export function NotificationsPage() {
  const { can } = useAuth()
  const [params, setParams] = useSearchParams()
  const [rows, setRows] = useState<Row[]>([])
  const [meta, setMeta] = useState<ApiResponse<Row[]>['meta']>()
  const [summary, setSummary] = useState({ service: 0, marketing: 0, announcements_off: 0, quiet_hours_start: '', quiet_hours_end: '' })
  const [categories, setCategories] = useState<LookupItem[]>([])
  const [statuses, setStatuses] = useState<LookupItem[]>([])

  const load = useCallback(() => {
    const query = new URLSearchParams({ page: params.get('page') || '1', per_page: params.get('per_page') || '8' })
    if (params.get('status')) query.set('status', params.get('status') || '')
    if (params.get('category')) query.set('category', params.get('category') || '')
    Promise.all([
      apiGet<Row[]>(`/notifications?${query}`),
      apiGet<typeof summary>('/notifications/summary'),
      apiGet<{ notification_categories: LookupItem[]; notification_statuses: LookupItem[] }>('/lookups')
    ]).then(([list, sum, lookups]) => {
      setRows(list.data)
      setMeta(list.meta)
      setSummary(sum.data)
      setCategories(lookups.data.notification_categories)
      setStatuses(lookups.data.notification_statuses)
    })
  }, [params])

  useEffect(() => { load() }, [load])

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Notifications</h1>
          <p className="muted">Announcements to parents, never to children</p>
        </div>
        {can('notifications.send') ? <Link className="btn" to="/notifications/new">New notification</Link> : null}
      </div>
      <div className="cards">
        <div className="card"><div className="metric">{summary.service}</div><div className="muted">Can get service messages · {summary.announcements_off} families turned announcements off</div></div>
        <div className="card"><div className="metric">{summary.marketing}</div><div className="muted">Opted in to marketing</div></div>
        <div className="card"><div className="metric">{summary.quiet_hours_start} – {summary.quiet_hours_end}</div><div className="muted">Quiet hours, parent&apos;s local time</div></div>
      </div>
      <div className="toolbar">
        <select value={params.get('category') || ''} onChange={(event) => setParams({ category: event.target.value })}>
          <option value="">Category: any</option>
          {categories.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}
        </select>
        <div className="tabs">
          <button className={!params.get('status') ? 'active' : ''} onClick={() => setParams({})}>All</button>
          {statuses.map((item) => <button key={item.code} className={params.get('status') === item.code ? 'active' : ''} onClick={() => setParams({ status: item.code })}>{item.name}</button>)}
        </div>
      </div>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Title</th><th>Category</th><th>Audience</th><th>Families</th><th>When</th><th>Status</th><th>Delivery</th></tr></thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td>{row.title}{row.blocked ? <div className="muted">{row.blocked_reason}</div> : null}</td>
                <td><span className="chip blue">{row.category_name}</span></td>
                <td>{row.audience_name}</td>
                <td>{row.audience_count || '—'}</td>
                <td>{formatDateTime(row.scheduled_at || row.sent_at)}</td>
                <td>{row.status_name}{row.blocked ? ' · blocked' : ''}</td>
                <td>{row.status_code === 'sent' ? `${row.sent_count} sent · ${row.delivered_count} delivered · ${row.failed_count} failed` : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {meta ? <Pagination page={meta.page} lastPage={meta.last_page} from={meta.from} to={meta.to} total={meta.total} perPage={meta.per_page} onPage={(value) => setParams({ page: String(value) })} onPerPage={(value) => setParams({ per_page: String(value) })} /> : null}
      </div>
    </>
  )
}

export function NewNotificationPage() {
  const toast = useToast()
  const navigate = useNavigate()
  const [lookups, setLookups] = useState<{ notification_categories: LookupItem[]; notification_audiences: LookupItem[] } | null>(null)
  const [title, setTitle] = useState('Check your break settings')
  const [message, setMessage] = useState('Every Khozi Halo session ends with a 15-minute break. Open the app to see your child\'s session length.')
  const [categoryId, setCategoryId] = useState('')
  const [audienceId, setAudienceId] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [draftId, setDraftId] = useState<number | null>(null)
  const [preview, setPreview] = useState<{ audience_count: number; left_out: number } | null>(null)
  const [confirmCount, setConfirmCount] = useState('')

  useEffect(() => {
    apiGet<{ notification_categories: LookupItem[]; notification_audiences: LookupItem[] }>('/lookups').then((res) => {
      setLookups(res.data)
      setCategoryId(String(res.data.notification_categories[0]?.id || ''))
      setAudienceId(String(res.data.notification_audiences[0]?.id || ''))
    })
  }, [])

  const save = async () => {
    try {
      const res = await apiSend<{ id: number }>('/notifications', 'POST', {
        title, message, category_id: Number(categoryId), audience_id: Number(audienceId)
      })
      setDraftId(res.data.id)
      const previewRes = await apiGet<{ audience_count: number; left_out: number }>(`/notifications/${res.data.id}/preview`)
      setPreview(previewRes.data)
      setConfirmOpen(true)
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not save draft')
    }
  }

  const send = async () => {
    if (!draftId || !preview) return
    try {
      const res = await apiSend(`/notifications/${draftId}/send`, 'POST', { confirm_count: Number(confirmCount) })
      toast(res.message)
      navigate('/notifications')
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not send')
    }
  }

  if (!lookups) return <LoadingState />

  return (
    <>
      <p><Link to="/notifications">Notifications</Link></p>
      <h1>New notification</h1>
      <div className="grid-2">
        <div className="card">
          <label className="field">Category
            <select value={categoryId} onChange={(event) => setCategoryId(event.target.value)}>
              {lookups.notification_categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </label>
          <label className="field">Title<input value={title} maxLength={50} onChange={(event) => setTitle(event.target.value)} /></label>
          <label className="field">Message<textarea value={message} maxLength={160} onChange={(event) => setMessage(event.target.value)} /></label>
          <label className="field">Who gets it
            <select value={audienceId} onChange={(event) => setAudienceId(event.target.value)}>
              {lookups.notification_audiences.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </label>
          <div className="form-actions">
            <button className="btn" onClick={save}>Review</button>
          </div>
        </div>
        <div className="card">
          <h3>Preview</h3>
          <p><strong>{title}</strong></p>
          <p>{message}</p>
        </div>
      </div>
      {confirmOpen && preview ? (
        <div className="modal-backdrop">
          <div className="modal">
            <h3>Send to {preview.audience_count} families?</h3>
            <p>Left out · {preview.left_out}</p>
            <label className="field">Type {preview.audience_count} to confirm<input value={confirmCount} onChange={(event) => setConfirmCount(event.target.value)} /></label>
            <div className="form-actions">
              <button className="btn secondary" onClick={() => setConfirmOpen(false)}>Back</button>
              <button className="btn" onClick={send}>Send</button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  )
}
