import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { apiGet } from '../api/client'
import Pagination from '../components/ui/Pagination'
import { EmptyState, ErrorState, LoadingState } from '../components/states/StatusScreens'
import { batteryTone, relativeTime, reported } from '../utils/format'
import type { ApiResponse, LookupItem } from '../types'

type Row = {
  id: number
  kh_id: string
  parent_name: string | null
  firmware_version: string | null
  break_bypass: number
  battery_percent: number | null
  safety_profile_name: string | null
  last_reported_at: string | null
  status: string
  status_code: string
  stale: boolean
}

export default function HeadphonesPage() {
  const [params, setParams] = useSearchParams()
  const [rows, setRows] = useState<Row[]>([])
  const [meta, setMeta] = useState<ApiResponse<Row[]>['meta']>()
  const [summary, setSummary] = useState({ total: 0, reported_last_24_hours: 0, latest_firmware: 0, latest_version: '', low_battery: 0, stale: 0 })
  const [firmware, setFirmware] = useState<LookupItem[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const search = params.get('search') || ''
  const filter = params.get('filter') || ''
  const firmwareVersion = params.get('firmware') || ''
  const page = Number(params.get('page') || 1)
  const perPage = Number(params.get('per_page') || 8)

  const load = useCallback(() => {
    setLoading(true)
    const query = new URLSearchParams({ page: String(page), per_page: String(perPage) })
    if (search) query.set('search', search)
    if (filter) query.set('filter', filter)
    if (firmwareVersion) query.set('firmware', firmwareVersion)
    Promise.all([
      apiGet<Row[]>(`/headphones?${query}`),
      apiGet<typeof summary>('/headphones/summary'),
      apiGet<{ firmware_releases: LookupItem[] }>('/lookups')
    ]).then(([list, sum, lookups]) => {
      setRows(list.data)
      setMeta(list.meta)
      setSummary(sum.data)
      setFirmware(lookups.data.firmware_releases)
    }).catch((err: Error) => setError(err.message)).finally(() => setLoading(false))
  }, [filter, firmwareVersion, page, perPage, search])

  useEffect(() => { load() }, [load])

  const setFilter = (key: string, value: string) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    if (key !== 'page') next.set('page', '1')
    setParams(next)
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Headphones</h1>
          <p className="muted">{summary.total} registered pairs · Values are each pair&apos;s last report from the parent&apos;s app</p>
        </div>
      </div>
      <div className="cards">
        <div className="card"><div className="metric">{summary.reported_last_24_hours}</div><div className="muted">Reported in the last 24 hours</div></div>
        <div className="card"><div className="metric">{summary.latest_firmware}</div><div className="muted">On the latest firmware ({summary.latest_version})</div></div>
        <div className="card"><div className="metric">{summary.low_battery}</div><div className="muted">At 20% battery or less</div></div>
        <div className="card"><div className="metric">{summary.stale}</div><div className="muted">Not reported for 7 days</div></div>
      </div>
      <div className="toolbar">
        <input value={search} onChange={(event) => setFilter('search', event.target.value)} placeholder="Search this list" />
        <select value={firmwareVersion} onChange={(event) => setFilter('firmware', event.target.value)}>
          <option value="">Firmware: any</option>
          {firmware.map((item) => <option key={item.code} value={item.version || item.code}>{item.name}</option>)}
        </select>
        <div className="tabs">
          {[['', 'All'], ['last_24h', 'Last 24 h'], ['low_battery', 'Low battery'], ['pin_locked', 'PIN locked'], ['stale', 'Not reported 7+ days']].map(([code, label]) => (
            <button key={code} className={filter === code ? 'active' : ''} onClick={() => setFilter('filter', code)}>{label}</button>
          ))}
        </div>
      </div>
      {loading ? <LoadingState /> : null}
      {error ? <ErrorState message={error} onRetry={load} /> : null}
      {!loading && rows.length === 0 ? <EmptyState title="No headphones match" hint="Check the KH ID or MAC address." /> : null}
      {rows.length > 0 ? (
        <div className="table-wrap">
          <table>
            <thead><tr><th>KH ID</th><th>Parent</th><th>Firmware</th><th>Battery</th><th>Safety profile</th><th>Last report</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className={row.stale ? 'stale' : ''}>
                  <td>{row.kh_id}</td>
                  <td>{row.parent_name || 'No owner'}</td>
                  <td>{reported(row.firmware_version)} {row.break_bypass ? <span className="chip amber">Break bypass</span> : null}</td>
                  <td><span className={`chip ${batteryTone(row.battery_percent)}`}>{reported(row.battery_percent, '%')}</span></td>
                  <td>{reported(row.safety_profile_name)}</td>
                  <td>{relativeTime(row.last_reported_at)}</td>
                  <td><span className="chip gray">{row.status}</span></td>
                  <td><Link to={`/headphones/${row.id}`}>Open</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
          {meta ? <Pagination page={meta.page} lastPage={meta.last_page} from={meta.from} to={meta.to} total={meta.total} perPage={meta.per_page} onPage={(value) => setFilter('page', String(value))} onPerPage={(value) => setFilter('per_page', String(value))} /> : null}
        </div>
      ) : null}
    </>
  )
}
