import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { apiGet, apiSend } from '../api/client'
import { ErrorState, LoadingState } from '../components/states/StatusScreens'
import { useAuth } from '../auth/AuthContext'
import { useToast } from '../components/ui/Toast'
import { formatDate, relativeTime } from '../utils/format'
import type { LookupItem } from '../types'

type Detail = {
  id: number
  parent_name: string
  email: string
  email_confirmed: number
  joined_at: string
  phone_type: string
  privacy_terms_version: string
  privacy_agreed_at: string
  service_announcements: number
  marketing_opt_in: number
  status_name: string
  status_code: string
  child_count: number
  children: { hidden: boolean; count: number; profiles: Array<{ id: number; display_name: string; age_years: number }> }
  headphones: Array<{ id: number; kh_id: string; firmware_version: string; last_reported_at: string }>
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
          <p>Phone type · {data.phone_type}</p>
          <p>Privacy terms · Version {data.privacy_terms_version}, agreed {formatDate(data.privacy_agreed_at)}</p>
          <p>Announcements · Service {data.service_announcements ? 'on' : 'off'} · Marketing {data.marketing_opt_in ? 'on' : 'off'}</p>
        </div>
        <div className="card">
          <h3>Headphones</h3>
          {data.headphones.map((item) => (
            <p key={item.id}><Link to={`/headphones/${item.id}`}>{item.kh_id}</Link> · Firmware {item.firmware_version} · Reported {relativeTime(item.last_reported_at)}</p>
          ))}
        </div>
        <div className="card">
          <h3>Children</h3>
          <p className="muted">{data.child_count} profiles. Names and ages stay hidden until you give a reason.</p>
          {data.children.hidden ? (
            <button className="btn secondary" onClick={() => setRevealOpen(true)}>Show details</button>
          ) : data.children.profiles.map((child) => <p key={child.id}>{child.display_name} · {child.age_years}</p>)}
        </div>
        <div className="card">
          <h3>Recent activity</h3>
          {data.activity.map((item) => <p key={item.id}>{item.title} · {formatDate(item.happened_at)}</p>)}
        </div>
        <div className="card planned">Planned. Requests will be handled from the Data requests page.</div>
        <div className="card">
          <h3>Suspend account</h3>
          <p className="muted">Signs the parent out of the app next time it&apos;s online and stops announcements. The headphones keep their PIN, volume, session and break.</p>
          {can('families.suspend') ? <button className="btn danger" onClick={() => setSuspendOpen(true)}>Suspend account</button> : <span className="muted">Owners and Support leads only</span>}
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
