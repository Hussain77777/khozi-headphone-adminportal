import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { apiGet, apiSend } from '../api/client'
import { ErrorState, LoadingState } from '../components/states/StatusScreens'
import { useToast } from '../components/ui/Toast'
import { formatDate, relativeTime, reported } from '../utils/format'
import type { LookupItem } from '../types'

type Detail = {
  id: number
  family_id: number | null
  kh_id: string
  parent_name: string | null
  firmware_version: string | null
  firmware_latest: number
  battery_percent: number | null
  is_charging: number | null
  volume_level: number | null
  volume_max: number
  safety_profile_name: string | null
  safety_profile_default: number
  safety_profile_changed_at: string | null
  session_label: string
  session_minutes_left: number | null
  on_break: number | null
  break_minutes_left: number | null
  halo_name: string | null
  halo_color: string | null
  chime_on: number | null
  chime_minutes: number | null
  last_reported_at: string | null
  source_phone: string | null
  bluetooth_mac: string
  model_name: string
  protocol: string | null
  capabilities_reported: number | null
  capabilities_total: number | null
  added_at: string
  auto_power_off_minutes: number | null
  study_mode: number | null
  pin: string
  bound_phone_name: string | null
  battery_week: Array<{ report_date: string; battery_percent: number | null }>
  security_log: Array<{ id: number; event_name: string; result_label: string; read_by_app_at: string; from_app: number }>
  listening: { hidden: boolean; days: Array<{ report_date: string; minutes: number }> }
  open_request: { id: number; public_id: string } | null
}

export default function HeadphoneDetailPage() {
  const { id } = useParams()
  const toast = useToast()
  const [data, setData] = useState<Detail | null>(null)
  const [reasons, setReasons] = useState<LookupItem[]>([])
  const [error, setError] = useState('')
  const [open, setOpen] = useState(false)
  const [reasonId, setReasonId] = useState('')

  const load = useCallback(() => {
    apiGet<Detail>(`/headphones/${id}`).then((res) => setData(res.data)).catch((err: Error) => setError(err.message))
    apiGet<{ reveal_reasons: LookupItem[] }>('/lookups').then((res) => setReasons(res.data.reveal_reasons)).catch(() => undefined)
  }, [id])

  useEffect(() => { load() }, [load])

  const reveal = async () => {
    try {
      await apiSend(`/families/${data?.family_id}/reveal`, 'POST', { reason_id: Number(reasonId), scope: 'listening', headphone_id: data?.id })
      setOpen(false)
      toast('Listening time shown')
      load()
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not show listening time')
    }
  }

  if (error) return <ErrorState message={error} onRetry={load} />
  if (!data) return <LoadingState />

  const profileNote = !data.safety_profile_name
    ? ''
    : data.safety_profile_changed_at
      ? `Changed by the parent on ${formatDate(data.safety_profile_changed_at)}`
      : data.safety_profile_default ? 'Default' : ''
  const sessionNote = data.on_break
    ? `On a break, ${reported(data.break_minutes_left, ' min')} left at last report`
    : data.study_mode
      ? 'Study Mode'
      : data.session_minutes_left === null ? '' : `${data.session_minutes_left} min left at last report`
  const onOff = (value: number | null) => value === null ? 'Not reported' : value ? 'On' : 'Off'

  return (
    <>
      <p><Link to="/headphones">Headphones</Link></p>
      <div className="page-head">
        <div>
          <h1>{data.kh_id}</h1>
          <p className="muted">Device details</p>
        </div>
        {data.open_request ? <Link className="btn secondary" to={`/recovery/${data.open_request.id}`}>View request {data.open_request.public_id}</Link> : null}
      </div>
      <div className="card">
        <p><span className={`chip ${data.last_reported_at ? 'green' : 'gray'}`}>{data.last_reported_at ? `Last reported ${relativeTime(data.last_reported_at)}` : 'Nothing reported yet'}</span> {data.source_phone}</p>
        <p>{data.model_name} · Firmware {reported(data.firmware_version)} {data.firmware_latest ? '(latest)' : ''} · Owner: {data.family_id ? <Link to={`/families/${data.family_id}`}>{data.parent_name}</Link> : 'None'}</p>
        <div className="cards">
          <div><h3>Battery</h3><div className="metric">{reported(data.battery_percent, '%')}</div><div className="muted">{data.is_charging ? 'Charging at last report' : 'At last report'}</div></div>
          <div><h3>Volume level</h3><div className="metric">{data.volume_level === null ? 'Not reported' : `${data.volume_level} of ${data.volume_max}`}</div><div className="muted">At last report</div></div>
          <div><h3>Safety profile</h3><div className="metric">{reported(data.safety_profile_name)}</div><div className="muted">{profileNote}</div></div>
          <div><h3>Session</h3><div>{data.session_label}</div><div className="muted">{sessionNote}</div></div>
        </div>
        <div className="note">Read only. The portal can&apos;t reach headphones. These are the values the parent&apos;s app last read over Bluetooth.</div>
      </div>
      <div className="grid-3" style={{ marginTop: 12 }}>
        <div className="card">
          <h3>Battery this week</h3>
          {data.battery_week.length === 0 ? <p>Not reported</p> : data.battery_week.map((day) => <p key={day.report_date}>{formatDate(day.report_date)} · {reported(day.battery_percent, '%')}</p>)}
        </div>
        <div className="card">
          <h3>Device information</h3>
          <p>KH ID · {data.kh_id}</p>
          <p>Bluetooth MAC · {data.bluetooth_mac}</p>
          <p>Firmware · {reported(data.firmware_version)} · protocol {reported(data.protocol)}</p>
          <p>PIN · {data.pin}</p>
          <p>Bound phone · {reported(data.bound_phone_name)}</p>
          <p>Added · {formatDate(data.added_at)}</p>
          <p>Features · {data.capabilities_reported === null ? 'Not reported' : `${data.capabilities_reported} of ${data.capabilities_total}`}</p>
          <p>Study Mode · {onOff(data.study_mode)}</p>
          <p>Halo light · {reported(data.halo_name)}{data.halo_color ? ` · ${data.halo_color}` : ''}</p>
          <p>End-of-session chime · {data.chime_on ? `${reported(data.chime_minutes, ' min')} before` : onOff(data.chime_on)}</p>
          <p>Auto power-off · {data.auto_power_off_minutes === 0 ? 'Off' : reported(data.auto_power_off_minutes, ' min')}</p>
        </div>
        <div className="card">
          <h3>Security log</h3>
          <p className="muted">The headphones don&apos;t record dates. We show when the app read each entry.</p>
          {data.security_log.length === 0 ? <p>Nothing reported. A parent can switch this off.</p> : data.security_log.map((entry) => <p key={entry.id}>{entry.event_name} · {entry.result_label} · Read by the app {formatDate(entry.read_by_app_at)}</p>)}
        </div>
      </div>
      <div className="card" style={{ marginTop: 12 }}>
        <h3>Listening time</h3>
        {!data.family_id ? <p>These headphones have no owner.</p> : data.listening.hidden ? <button className="btn secondary" onClick={() => setOpen(true)}>Show listening time</button> : data.listening.days.length === 0 ? <p>Nothing reported. Parents choose whether to share this.</p> : data.listening.days.map((day) => <p key={day.report_date}>{formatDate(day.report_date)} · {day.minutes} min</p>)}
      </div>
      {open ? (
        <div className="modal-backdrop">
          <div className="modal">
            <h3>Why do you need to see listening time?</h3>
            {reasons.map((reason) => (
              <label key={reason.id} className="field"><input type="radio" checked={reasonId === String(reason.id)} onChange={() => setReasonId(String(reason.id))} /> {reason.name}</label>
            ))}
            <div className="form-actions">
              <button className="btn secondary" onClick={() => setOpen(false)}>Cancel</button>
              <button className="btn" onClick={reveal}>Show listening time</button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  )
}
