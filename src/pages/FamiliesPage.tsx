import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { apiGet, apiUrl } from '../api/client'
import Pagination from '../components/ui/Pagination'
import { EmptyState, ErrorState, LoadingState } from '../components/states/StatusScreens'
import { useAuth } from '../auth/AuthContext'
import { formatDate, relativeTime } from '../utils/format'
import type { ApiResponse, LookupItem } from '../types'

type FamilyRow = {
  id: number
  parent_name: string
  email: string
  child_count: number
  headphone_count: number
  joined_at: string
  last_active_at: string
  status_code: string
  status_name: string
}

export default function FamiliesPage() {
  const { can } = useAuth()
  const [params, setParams] = useSearchParams()
  const [rows, setRows] = useState<FamilyRow[]>([])
  const [meta, setMeta] = useState<ApiResponse<FamilyRow[]>['meta']>()
  const [statuses, setStatuses] = useState<LookupItem[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const search = params.get('search') || ''
  const status = params.get('status') || ''
  const page = Number(params.get('page') || 1)
  const perPage = Number(params.get('per_page') || 8)

  const load = useCallback(() => {
    setLoading(true)
    setError('')
    const query = new URLSearchParams({ page: String(page), per_page: String(perPage), sort: 'joined_at', direction: 'desc' })
    if (search) query.set('search', search)
    if (status) query.set('status', status)
    Promise.all([
      apiGet<FamilyRow[]>(`/families?${query.toString()}`),
      apiGet<{ family_statuses: LookupItem[] }>('/lookups')
    ]).then(([list, lookups]) => {
      setRows(list.data)
      setMeta(list.meta)
      setStatuses(lookups.data.family_statuses)
    }).catch((err: Error) => setError(err.message)).finally(() => setLoading(false))
  }, [page, perPage, search, status])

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
          <h1>Families</h1>
          <p className="muted">{meta?.total || 0} parent accounts</p>
        </div>
        {can('exports.create') ? <a className="btn secondary" href={apiUrl('/families/export')}>Export (Owner only)</a> : null}
      </div>
      <div className="toolbar">
        <input value={search} onChange={(event) => setFilter('search', event.target.value)} placeholder="Search this list" />
        <div className="tabs">
          <button className={!status ? 'active' : ''} onClick={() => setFilter('status', '')}>All</button>
          {statuses.map((item) => (
            <button key={item.code} className={status === item.code ? 'active' : ''} onClick={() => setFilter('status', item.code)}>{item.name}</button>
          ))}
        </div>
      </div>
      {loading ? <LoadingState /> : null}
      {error ? <ErrorState message={error} onRetry={load} /> : null}
      {!loading && !error && rows.length === 0 ? <EmptyState title={`No families match "${search}"`} hint="Check the spelling or search by email or KH ID." onClear={() => setFilter('search', '')} /> : null}
      {!loading && !error && rows.length > 0 ? (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Parent</th><th>Child profiles</th><th>Headphones</th><th>Joined</th><th>Last active in app</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td><strong>{row.parent_name}</strong><div className="muted">{row.email}</div></td>
                  <td>{row.child_count}</td>
                  <td>{row.headphone_count}</td>
                  <td>{formatDate(row.joined_at)}</td>
                  <td>{relativeTime(row.last_active_at)}</td>
                  <td><span className={`chip ${row.status_code === 'suspended' ? 'red' : row.status_code === 'inactive' ? 'gray' : 'green'}`}>{row.status_name}</span></td>
                  <td><Link to={`/families/${row.id}`}>Open</Link></td>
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
