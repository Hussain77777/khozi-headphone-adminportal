import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiGet, apiSend } from '../api/client'
import { LoadingState, UnauthorizedState } from '../components/states/StatusScreens'
import { useAuth } from '../auth/AuthContext'
import { useToast } from '../components/ui/Toast'
import { initials, personName, relativeTime } from '../utils/format'
import type { LookupItem } from '../types'

type Member = {
  id: number
  first_name: string
  last_name: string
  email: string
  role_name: string
  role_label: string
  totp_enabled: number
  last_active_at: string
  status_code: string
  status_name: string
  invite_expires_at: string | null
}

export function TeamPage() {
  const { user, can } = useAuth()
  const toast = useToast()
  const [rows, setRows] = useState<Member[]>([])
  const [roles, setRoles] = useState<LookupItem[]>([])

  const load = useCallback(() => {
    Promise.all([
      apiGet<Member[]>('/team'),
      apiGet<{ invite_roles: LookupItem[] }>('/lookups')
    ]).then(([team, lookups]) => {
      setRows(team.data)
      setRoles(lookups.data.invite_roles)
    })
  }, [])

  useEffect(() => { load() }, [load])

  const act = async (path: string, payload?: unknown) => {
    try {
      const res = await apiSend(path, 'POST', payload)
      toast(res.message)
      load()
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Action failed')
    }
  }

  if (!rows.length) return <LoadingState />

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Team and roles</h1>
          <p className="muted">{rows.length} people can open this portal</p>
        </div>
        {can('team.manage') ? <Link className="btn" to="/team/invite">Invite member</Link> : null}
      </div>
      <div className="tabs" style={{ marginBottom: 12 }}>
        <Link className="btn secondary" to="/team">Team</Link>
        <Link className="btn secondary" to="/team/roles">Roles</Link>
      </div>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Name</th><th>Role</th><th>Two-step sign-in</th><th>Last active</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>
            {rows.map((row) => {
              const name = personName(row.first_name, row.last_name)
              return (
              <tr key={row.id}>
                <td>
                  <div className="person-cell">
                    <span className="avatar">{initials(name)}</span>
                    <div>
                      <strong>{name}</strong>
                      <div className="muted">{row.email}</div>
                    </div>
                  </div>
                </td>
                <td>{row.role_label}</td>
                <td>{row.totp_enabled ? 'On' : 'Not set up'}</td>
                <td>{row.last_active_at ? relativeTime(row.last_active_at) : 'Never'}</td>
                <td>{row.status_name}</td>
                <td>
                  {row.id === user?.id ? 'You' : can('team.manage') ? (
                    <div className="row-actions">
                      <select
                        className="role-select"
                        value={row.role_name}
                        aria-label={`Change role for ${name}`}
                        onChange={(event) => act(`/team/${row.id}/role`, { role: event.target.value })}
                      >
                        {roles.map((role) => <option key={role.code} value={role.code}>{role.name}</option>)}
                      </select>
                      <button className="btn secondary" onClick={() => act(`/team/${row.id}/reset-two-step`)}>Reset two-step</button>
                      <button className="btn danger" onClick={() => act(`/team/${row.id}/remove`)}>Remove</button>
                    </div>
                  ) : null}
                </td>
              </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </>
  )
}

export function RolesPage() {
  const [data, setData] = useState<{ roles: Array<{ name: string; label: string }>; rows: Array<{ permission: string; label: string; cells: Record<string, boolean> }> } | null>(null)
  useEffect(() => { apiGet<typeof data>('/roles').then((res) => setData(res.data as any)) }, [])
  if (!data) return <LoadingState />
  return (
    <>
      <div className="page-head">
        <div>
          <h1>What each role can do</h1>
          <p className="muted">Checked on the server for every request.</p>
        </div>
      </div>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Permission</th>{data.roles.map((role) => <th key={role.name}>{role.label}</th>)}</tr></thead>
          <tbody>
            {data.rows.map((row) => (
              <tr key={row.permission}>
                <td>{row.label}</td>
                {data.roles.map((role) => <td key={role.name}>{row.cells[role.name] ? 'Yes' : 'No'}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}

export function InvitePage() {
  const { can } = useAuth()
  const toast = useToast()
  const [roles, setRoles] = useState<LookupItem[]>([])
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [role, setRole] = useState('support_agent')
  const [totp, setTotp] = useState('')

  useEffect(() => {
    apiGet<{ invite_roles: LookupItem[] }>('/lookups').then((res) => setRoles(res.data.invite_roles))
  }, [])

  if (!can('team.manage')) return <UnauthorizedState />

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    try {
      const res = await apiSend('/team/invite', 'POST', { first_name: firstName, last_name: lastName, email, role, totp_code: totp })
      toast(res.message)
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Invite failed')
    }
  }

  return (
    <form className="card form-card" onSubmit={submit}>
      <h1>Invite a team member</h1>
      <p className="muted">They&apos;ll get an email with a link that works once and expires in 7 days.</p>
      <div className="name-fields">
        <label className="field">First name<input value={firstName} onChange={(event) => setFirstName(event.target.value)} /></label>
        <label className="field">Last name<input value={lastName} onChange={(event) => setLastName(event.target.value)} /></label>
      </div>
      <label className="field">Work email<input value={email} onChange={(event) => setEmail(event.target.value)} /></label>
      <label className="field">Role
        <select value={role} onChange={(event) => setRole(event.target.value)}>
          {roles.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}
        </select>
      </label>
      {role === 'owner' ? <label className="field">Your two-step code<input value={totp} onChange={(event) => setTotp(event.target.value)} /></label> : null}
      <div className="form-actions">
        <Link className="btn secondary" to="/team">Cancel</Link>
        <button className="btn">Send invite</button>
      </div>
    </form>
  )
}
