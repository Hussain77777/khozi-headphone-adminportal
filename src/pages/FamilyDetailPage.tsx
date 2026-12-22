import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { apiGet, apiSend } from '../api/client'
import { ErrorState, LoadingState } from '../components/states/StatusScreens'
import { useAuth } from '../auth/AuthContext'
import { useToast } from '../components/ui/Toast'
import { formatDate, relativeTime, reported } from '../utils/format'
import type { LookupItem } from '../types'

type Reminder = { name: string; is_on: boolean; days: number[]; start: string; end: string }

type Settings = {
  schedule: Reminder[] | null
  quiet_hours: Reminder[] | null
  phone_alerts: string[] | null
  auto_connect: number | null
  language: string | null
  appearance: string | null
}

const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const alertNames: Record<string, string> = { batteryLow: 'Battery low', breakTime: 'Break started or ended', disconnected: 'Disconnected' }

function Reminders({ title, items }: { title: string; items: Reminder[] | null }) {
  if (!items) return null
  return items.map((item) => (
    <p key={title + item.name}>{title} · {item.name} · {item.is_on ? `${item.days.map((day) => weekdays[day - 1]).join(', ')}, ${item.start}–${item.end}` : 'Off'}</p>
  ))
}

type Detail = {
  id: number
  parent_name: string
  email: string
  email_confirmed: number
  joined_at: string
  phone_type: string | null
  privacy_terms_version: string | null
  privacy_agreed_at: string | null
  consent_security_events: number
  consent_listening_history: number
  consent_diagnostics: number
  suspension_reason: string | null
  settings: Settings | null
  service_announcements: number
  marketing_opt_in: number
  status_name: string
  status_code: string
  child_count: number
  children: { hidden: boolean; count: number; profiles: Array<{ id: number; display_name: string; age_label: string | number | null; avatar: string | null }> }
  headphones: Array<{ id: number; kh_id: string; firmware_version: string | null; last_reported_at: string | null }>
  activity: Array<{ id: number; title: string; happened_at: string }>
  open_request: { id: number; public_id: string } | null
}

export default function FamilyDetailPage() {
  const { id } = useParams()
  const { can } = useAuth()
  const toast = useToast()
  const [data, setData] = useState<Detail | null>(null)
  const [reasons, setReasons] = useState<LookupItem[]>([])
  const [error, setError] = useState('')
  const [revealOpen, setRevealOpen] = useState(false)
  const [suspendOpen, setSuspendOpen] = useState(false)
  const [reasonId, setReasonId] = useState('')
  const [note, setNote] = useState('')
  const [suspendReason, setSuspendReason] = useState('')

  const load = useCallback(() => {
    apiGet<Detail>(`/families/${id}`).then((res) => setData(res.data)).catch((err: Error) => setError(err.message))
    apiGet<{ reveal_reasons: LookupItem[] }>('/lookups').then((res) => setReasons(res.data.reveal_reasons)).catch(() => undefined)
  }, [id])

  useEffect(() => { load() }, [load])

  const reveal = async () => {
    try {
      await apiSend(`/families/${id}/reveal`, 'POST', { reason_id: Number(reasonId), note })
      setRevealOpen(false)
      toast('Children\'s details shown')
      load()
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not show details')
    }
  }

  const suspend = async () => {
    try {
      await apiSend(`/families/${id}/suspend`, 'POST', { reason: suspendReason })
      setSuspendOpen(false)
      toast('Account suspended')
      load()
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not suspend')
    }
  }

  const restore = async () => {
    try {
      await apiSend(`/families/${id}/restore`, 'POST', {})
      toast('Account restored')
      load()
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not restore')
    }
  }

  if (error) return <ErrorState message={error} onRetry={load} />
  if (!data) return <LoadingState />

  return (
    <>
      <p><Link to="/families">Families</Link></p>
      <div className="page-head">
        <div>
          <h1>{data.parent_name}</h1>
          <p className="muted">Parent account · {data.status_name}</p>
        </div>
        {data.open_request ? <Link className="btn secondary" to={`/recovery/${data.open_request.id}`}>Open request {data.open_request.public_id}</Link> : null}
      </div>
      <div className="grid-2">
        <div className="card">
          <h3>Account</h3>
          <p>Email · {data.email}</p>
          <p>Email confirmed · {data.email_confirmed ? 'Yes' : 'No'}</p>
          <p>Joined · {formatDate(data.joined_at)}</p>
          <p>Phone type · {reported(data.phone_type)}</p>
          <p>Privacy terms · {data.privacy_agreed_at ? `Version ${data.privacy_terms_version}, agreed ${formatDate(data.privacy_agreed_at)}` : 'Not agreed yet'}</p>
          <p>Shares · Security log {data.consent_security_events ? 'on' : 'off'} · Listening time {data.consent_listening_history ? 'on' : 'off'} · Diagnostics {data.consent_diagnostics ? 'on' : 'off'}</p>
          <p>Announcements · Service {data.service_announcements ? 'on' : 'off'} · Marketing {data.marketing_opt_in ? 'on' : 'off'}</p>
        </div>
        <div className="card">
          <h3>Headphones</h3>
          {data.headphones.length === 0 ? <p>None added yet.</p> : data.headphones.map((item) => (
            <p key={item.id}><Link to={`/headphones/${item.id}`}>{item.kh_id}</Link> · Firmware {reported(item.firmware_version)} · {item.last_reported_at ? `Reported ${relativeTime(item.last_reported_at)}` : 'Nothing reported yet'}</p>
          ))}
        </div>
        <div className="card">
          <h3>Children</h3>
          <p className="muted">{data.child_count} profile{data.child_count === 1 ? '' : 's'}. Names and ages stay hidden until you give a reason.</p>
          {data.children.hidden ? (
            <button className="btn secondary" onClick={() => setRevealOpen(true)}>Show details</button>
          ) : data.children.profiles.map((child) => <p key={child.id}>{child.display_name} · Age {reported(child.age_label)}{child.avatar ? ` · Avatar ${child.avatar}` : ''}</p>)}
        </div>
        <div className="card">
          <h3>Recent activity</h3>
          {data.activity.map((item) => <p key={item.id}>{item.title} · {formatDate(item.happened_at)}</p>)}
        </div>
        <div className="card">
          <h3>App settings</h3>
          <p className="muted">Reminders are on the phone only. The headphones keep no clock.</p>
          {data.settings ? (
            <>
              <Reminders title="Schedule" items={data.settings.schedule} />
              <Reminders title="Quiet hours" items={data.settings.quiet_hours} />
              {data.settings.phone_alerts ? <p>Phone alerts · {data.settings.phone_alerts.map((item) => alertNames[item] || item).join(', ') || 'None'}</p> : null}
              {data.settings.auto_connect === null ? null : <p>Reconnect when the app opens · {data.settings.auto_connect ? 'On' : 'Off'}</p>}
              {data.settings.language ? <p>Language · {data.settings.language}</p> : null}
              {data.settings.appearance ? <p>Appearance · {data.settings.appearance}</p> : null}
            </>
          ) : <p>Not changed in the app yet.</p>}
        </div>
        <div className="card">
          <h3>{data.status_code === 'suspended' ? 'Account suspended' : 'Suspend account'}</h3>
          {data.status_code === 'suspended' ? <p>Reason · {data.suspension_reason}</p> : null}
          <p className="muted">Signs the parent out of the app next time it&apos;s online and stops announcements. The headphones keep their PIN, volume, session and break.</p>
          {can('families.suspend') ? data.status_code === 'suspended' ? <button className="btn" onClick={restore}>Restore account</button> : <button className="btn danger" onClick={() => setSuspendOpen(true)}>Suspend account</button> : <span className="muted">Owners and Support leads only</span>}
        </div>
      </div>
      {revealOpen ? (
        <div className="modal-backdrop">
          <div className="modal">
            <h3>Why do you need to see children&apos;s details?</h3>
            {reasons.map((reason) => (
              <label key={reason.id} className="field"><input type="radio" name="reason" checked={reasonId === String(reason.id)} onChange={() => setReasonId(String(reason.id))} /> {reason.name}</label>
            ))}
            <label className="field">Note<textarea value={note} onChange={(event) => setNote(event.target.value)} /></label>
            <div className="form-actions">
              <button className="btn secondary" onClick={() => setRevealOpen(false)}>Cancel</button>
              <button className="btn" onClick={reveal}>Show details</button>
            </div>
          </div>
        </div>
      ) : null}
      {suspendOpen ? (
        <div className="modal-backdrop">
          <div className="modal">
            <h3>Suspend {data.parent_name}&apos;s account?</h3>
            <p className="muted">Nothing on the headphones changes.</p>
            <label className="field">Reason<textarea value={suspendReason} onChange={(event) => setSuspendReason(event.target.value)} /></label>
            <div className="form-actions">
              <button className="btn secondary" onClick={() => setSuspendOpen(false)}>Cancel</button>
              <button className="btn danger" onClick={suspend}>Suspend account</button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  )
}
