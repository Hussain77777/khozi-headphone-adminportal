import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { apiGet, apiUrl } from '../api/client'
import Pagination from '../components/ui/Pagination'
import { LoadingState, UnauthorizedState } from '../components/states/StatusScreens'
import { useAuth } from '../auth/AuthContext'
import { formatDateTime } from '../utils/format'
import type { ApiResponse, LookupItem } from '../types'

type LogRow = {
  id: number
  action: string
  actor_name: string
  actor_role: string
  created_at: string
  area_name: string
  subject: string
  result_name: string
  result_code: string
  reason: string
  request_id: string
}

export function ActivityPage() {
  const { can } = useAuth()
  const [params, setParams] = useSearchParams()
  const [rows, setRows] = useState<LogRow[]>([])
  const [meta, setMeta] = useState<ApiResponse<LogRow[]>['meta']>()
  const [areas, setAreas] = useState<LookupItem[]>([])
  const [selected, setSelected] = useState<LogRow | null>(null)

  const load = useCallback(() => {
    const query = new URLSearchParams({ page: params.get('page') || '1', per_page: params.get('per_page') || '8' })
    if (params.get('area')) query.set('area', params.get('area') || '')
    apiGet<LogRow[]>(`/activity?${query}`).then((res) => {
      setRows(res.data)
      setMeta(res.meta)
      setSelected(res.data[0] || null)
    })
    apiGet<{ activity_areas: LookupItem[] }>('/lookups').then((res) => setAreas(res.data.activity_areas))
  }, [params])

  useEffect(() => { if (can('activity.view')) load() }, [can, load])
  if (!can('activity.view')) return <UnauthorizedState />

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Activity log</h1>
          <p className="muted">Everything staff do in this portal, newest first</p>
        </div>
        {can('exports.create') ? <a className="btn secondary" href={apiUrl('/activity/export')}>Export CSV (Owner only)</a> : null}
      </div>
      <div className="tabs" style={{ marginBottom: 12 }}>
        <button className={!params.get('area') ? 'active' : ''} onClick={() => setParams({})}>All</button>
        {areas.map((area) => <button key={area.code} className={params.get('area') === area.code ? 'active' : ''} onClick={() => setParams({ area: area.code })}>{area.name}</button>)}
      </div>
      <div className="grid-2">
        <div className="table-wrap">
          <table>
            <thead><tr><th>Action</th><th>Done by</th><th>When</th><th>Area</th><th>About</th><th>Result</th></tr></thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} onClick={() => setSelected(row)}>
                  <td>{row.action}</td>
                  <td>{row.actor_name}</td>
                  <td>{formatDateTime(row.created_at)}</td>
                  <td>{row.area_name}</td>
                  <td>{row.subject || '—'}</td>
                  <td><span className={`chip ${row.result_code === 'allowed' ? 'green' : 'amber'}`}>{row.result_name}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
          {meta ? <Pagination page={meta.page} lastPage={meta.last_page} from={meta.from} to={meta.to} total={meta.total} perPage={meta.per_page} onPage={(value) => setParams({ page: String(value) })} onPerPage={(value) => setParams({ per_page: String(value) })} /> : null}
        </div>
        <div className="card">
          <h3>Entry details</h3>
          {selected ? (
            <>
              <p>Action · {selected.action}</p>
              <p>Done by · {selected.actor_name} · {selected.actor_role}</p>
              <p>About · {selected.subject || '—'}</p>
              <p>When · {formatDateTime(selected.created_at)}</p>
              <p>Reason · {selected.reason || '—'}</p>
              <p>Result · {selected.result_name}</p>
              <p>Request ID · {selected.request_id}</p>
              <p className="muted">Nobody can edit or delete log entries, including Owners.</p>
            </>
          ) : <LoadingState />}
        </div>
      </div>
    </>
  )
}

export function DataRequestsPage() {
  const [data, setData] = useState<any>(null)
  useEffect(() => { apiGet('/data-requests').then((res) => setData(res.data)) }, [])
  if (!data) return <LoadingState />
  return (
    <>
      <h1>Data requests</h1>
      <p className="muted">Parents asking to export or delete their family&apos;s data</p>
      {data.planned ? <div className="planned">Planned. Not live yet. This page is a placeholder so the layout doesn&apos;t change later. Requests can&apos;t be processed here yet.</div> : null}
      <div className="cards" style={{ marginTop: 12 }}>
        <div className="card"><div className="metric">{data.open}</div><div className="muted">Open</div></div>
        <div className="card"><div className="metric">{data.exports}</div><div className="muted">Exports</div></div>
        <div className="card"><div className="metric">{data.deletions}</div><div className="muted">Deletions</div></div>
      </div>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Request</th><th>Type</th><th>Parent</th><th>Received</th><th>Due by</th><th>Status</th></tr></thead>
          <tbody>
            {data.rows.map((row: any) => (
              <tr key={row.id}>
                <td>{row.public_id}</td>
                <td>{row.type_name}</td>
                <td>{row.parent_name}</td>
                <td>{formatDateTime(row.received_at)}</td>
                <td>{formatDateTime(row.due_at)}</td>
                <td>{row.status_name}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
