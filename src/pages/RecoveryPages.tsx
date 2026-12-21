import { useCallback, useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { apiGet, apiSend } from '../api/client'
import Pagination from '../components/ui/Pagination'
import { ErrorState, LoadingState } from '../components/states/StatusScreens'
import { useAuth } from '../auth/AuthContext'
import { useToast } from '../components/ui/Toast'
import { formatDateTime } from '../utils/format'
import type { ApiResponse, LookupItem } from '../types'

type Row = {
  id: number
  public_id: string
  type_name: string
  parent_name: string
  kh_id: string
  opened_at: string
  status_name: string
  status_code: string
}

export function RecoveryListPage() {
  const [params, setParams] = useSearchParams()
  const [rows, setRows] = useState<Row[]>([])
  const [meta, setMeta] = useState<ApiResponse<Row[]>['meta']>()
  const [summary, setSummary] = useState<{ open: number; waiting_over_24_hours: number; codes_enabled: boolean; types: Array<{ code: string; name: string; description: string; headphone_action: string; open: number }> } | null>(null)
  const [statuses, setStatuses] = useState<LookupItem[]>([])
  const [error, setError] = useState('')
  const page = Number(params.get('page') || 1)
  const status = params.get('status') || ''

  const load = useCallback(() => {
    const query = new URLSearchParams({ page: String(page), per_page: params.get('per_page') || '8' })
    if (status) query.set('status', status)
    if (params.get('search')) query.set('search', params.get('search') || '')
    Promise.all([
      apiGet<Row[]>(`/recovery?${query}`),
      apiGet<NonNullable<typeof summary>>('/recovery/summary'),
      apiGet<{ recovery_statuses: LookupItem[] }>('/lookups')
    ]).then(([list, sum, lookups]) => {
      setRows(list.data)
      setMeta(list.meta)
      setSummary(sum.data)
      setStatuses(lookups.data.recovery_statuses)
    }).catch((err: Error) => setError(err.message))
  }, [page, params, status])

  useEffect(() => { load() }, [load])

  if (error) return <ErrorState message={error} onRetry={load} />
  if (!summary) return <LoadingState />

  return (
    <>
      <div className="page-head">
        <div>
          <h1>PIN and ownership recovery</h1>
          <p className="muted">{summary.open} open requests · {summary.waiting_over_24_hours} waiting over 24 hours</p>
        </div>
      </div>
      {!summary.codes_enabled ? <div className="planned">Not live yet. Headphones can&apos;t accept recovery codes until the manufacturer delivers the firmware update. Approved requests wait in Waiting for headphone support, and no code is created.</div> : null}
      <div className="grid-3" style={{ margin: '12px 0' }}>
        {summary.types.map((type) => (
          <div className="card" key={type.code}>
            <h3>{type.name}</h3>
            <p>{type.open} open</p>
            <p className="muted">{type.description}</p>
            <p>On the headphones: {type.headphone_action}</p>
          </div>
        ))}
      </div>
      <div className="tabs" style={{ marginBottom: 12 }}>
        <button className={!status ? 'active' : ''} onClick={() => setParams({})}>All</button>
        {statuses.map((item) => <button key={item.code} className={status === item.code ? 'active' : ''} onClick={() => setParams({ status: item.code })}>{item.name}</button>)}
      </div>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Request</th><th>Type</th><th>Parent</th><th>Headphones</th><th>Opened</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td>{row.public_id}</td>
                <td>{row.type_name}</td>
                <td>{row.parent_name}</td>
                <td>{row.kh_id}</td>
                <td>{formatDateTime(row.opened_at)}</td>
                <td><span className="chip blue">{row.status_name}</span></td>
                <td><Link to={`/recovery/${row.id}`}>Open</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
        {meta ? <Pagination page={meta.page} lastPage={meta.last_page} from={meta.from} to={meta.to} total={meta.total} perPage={meta.per_page} onPage={(value) => setParams({ page: String(value), status })} onPerPage={(value) => setParams({ per_page: String(value) })} /> : null}
      </div>
    </>
  )
}

export function RecoveryDetailPage() {
  const { id } = useParams()
  const { can } = useAuth()
  const toast = useToast()
  const [data, setData] = useState<any>(null)
  const [reason, setReason] = useState('')

  const load = useCallback(() => {
    apiGet(`/recovery/${id}`).then((res) => setData(res.data)).catch((err: Error) => toast(err.message))
  }, [id, toast])

  useEffect(() => { load() }, [load])
  if (!data) return <LoadingState />

  const act = async (path: string, payload?: unknown) => {
    try {
      const res = await apiSend(`/recovery/${id}/${path}`, 'POST', payload)
      toast(res.message)
      load()
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Request failed')
    }
  }

  return (
    <>
      <p><Link to="/recovery">PIN and ownership</Link></p>
      <h1>Request {data.public_id}</h1>
      <p className="muted">{data.type_name} · {data.status_name}</p>
      <div className="grid-2">
        <div className="card">
          <h3>Identity check</h3>
          {data.checks.map((check: any) => (
            <p key={check.id}>
              {check.confirmed ? '✓' : '○'} {check.check_name}
              {can('recovery.check') && !check.confirmed ? <button className="btn secondary" onClick={() => act('checks', { check_code: check.check_code })}>Confirm</button> : null}
            </p>
          ))}
          <div className="form-actions">
            {can('recovery.check') ? <button className="btn" onClick={() => act('send-approval')}>Send for second approval</button> : null}
            {can('recovery.approve') ? <button className="btn" disabled={!data.can_approve} onClick={() => act('approve')}>Approve</button> : null}
          </div>
          {!data.can_approve && can('recovery.approve') ? <p className="muted">You checked this request, so someone else must approve it.</p> : null}
          <label className="field">Reason the parent will see<textarea value={reason} onChange={(event) => setReason(event.target.value)} /></label>
          <div className="form-actions">
            <button className="btn danger" onClick={() => act('refuse', { reason })}>Refuse request</button>
          </div>
        </div>
        <div className="card">
          <h3>Request</h3>
          <p>Parent · {data.parent_name}</p>
          <p>Headphones · {data.kh_id}</p>
          <p>Bluetooth MAC · {data.bluetooth_mac}</p>
          <p>Checked by · {data.checker_name || '—'}</p>
          {!data.codes_enabled ? <div className="planned">Not live yet. Until the firmware update, approval moves the request to Waiting for headphone support.</div> : null}
          <h3>From the parent</h3>
          <p>{data.parent_message}</p>
        </div>
      </div>
    </>
  )
}
