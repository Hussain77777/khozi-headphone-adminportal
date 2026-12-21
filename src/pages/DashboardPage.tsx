import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiGet } from '../api/client'
import { ErrorState, LoadingState } from '../components/states/StatusScreens'
import { familyLabel, formatCount, relativeTime, ukDateLine, weekOfLabel } from '../utils/format'

type RangeKey = 'today' | '7d' | '12w'

type Dashboard = {
  range: RangeKey
  updated_at: string | null
  families: number
  families_joined: number
  headphones: number
  headphones_added: number
  reported_last_24_hours: number
  reported_percent: number
  open_requests: number
  waiting_over_24_hours: number
  recent: Array<{ id: number; kh_id: string; parent_name: string; last_reported_at: string; battery_percent: number; safety_profile_name: string }>
  chart: {
    title: string
    subtitle: string
    points: Array<{ label: string; added: number; reported: number }>
    new_count: number
    reported_count: number
    reported_label: string
  }
  firmware: Array<{ version: string; is_latest: number; break_bypass: number; total: number }>
  profiles: Array<{ code: string; name: string; total: number; percent: number }>
  battery_buckets: Array<{ key: string; label: string; total: number }>
  last_report: Array<{ key: string; label: string; total: number; percent: number }>
  low_battery: number
  stale: number
  lockouts: number
  firmware_10: number
}

const ranges: Array<[RangeKey, string]> = [
  ['today', 'Today'],
  ['7d', 'Last 7 days'],
  ['12w', 'Last 12 weeks']
]

function batteryTone(value: number) {
  if (value <= 10) return 'red'
  if (value <= 20) return 'amber'
  return 'green'
}

function WeekChart({ points }: { points: Dashboard['chart']['points'] }) {
  const width = 320
  const height = 148
  const padX = 8
  const padTop = 8
  const padBottom = 22
  const maxAdded = Math.max(1, ...points.map((point) => point.added))
  const maxReported = Math.max(1, ...points.map((point) => point.reported))
  const slot = (width - padX * 2) / Math.max(points.length, 1)
  const barWidth = Math.max(8, slot * 0.46)
  const plot = (value: number, max: number) => padTop + (height - padTop - padBottom) * (1 - value / max)
  const line = points.map((point, index) => {
    const x = padX + slot * index + slot / 2
    return `${x},${plot(point.reported, maxReported)}`
  }).join(' ')

  return (
    <svg className="week-chart" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Headphones each week">
      {points.map((point, index) => {
        const x = padX + slot * index + (slot - barWidth) / 2
        const top = plot(point.added, maxAdded)
        const barHeight = Math.max(point.added ? 6 : 2, height - padBottom - top)
        return <rect key={point.label + index} x={x} y={top} width={barWidth} height={barHeight} rx="3" className={index === points.length - 1 ? 'bar current' : 'bar'} />
      })}
      <polyline points={line} className="trend" />
      {points.map((point, index) => {
        const x = padX + slot * index + slot / 2
        return <circle key={`dot-${index}`} cx={x} cy={plot(point.reported, maxReported)} r="2.4" className="trend-dot" />
      })}
      <text x={padX} y={height - 4} className="axis">{points[0]?.label}</text>
      <text x={width - padX} y={height - 4} textAnchor="end" className="axis">{points[points.length - 1]?.label}</text>
    </svg>
  )
}

function BatteryChart({ buckets }: { buckets: Dashboard['battery_buckets'] }) {
  const max = Math.max(1, ...buckets.map((bucket) => bucket.total))
  return (
    <div className="battery-chart">
      {buckets.map((bucket, index) => (
        <div key={bucket.key} className="battery-col">
          <div className="battery-track">
            <div className={index === 0 ? 'battery-bar low' : 'battery-bar'} style={{ height: `${Math.max(8, (bucket.total / max) * 100)}%` }} />
          </div>
          <span>{bucket.label}</span>
        </div>
      ))}
    </div>
  )
}

export default function DashboardPage() {
  const [range, setRange] = useState<RangeKey>('7d')
  const [data, setData] = useState<Dashboard | null>(null)
  const [error, setError] = useState('')

  const load = useCallback(() => {
    setError('')
    apiGet<Dashboard>(`/dashboard?range=${range}`).then((res) => setData(res.data)).catch((err: Error) => setError(err.message))
  }, [range])

  useEffect(() => { load() }, [load])

  if (error && !data) return <ErrorState message={error} onRetry={load} />
  if (!data) return <LoadingState />

  const joinedLabel = range === 'today' ? 'joined today' : range === '12w' ? 'joined in the last 12 weeks' : 'joined this week'
  const addedLabel = range === 'today'
    ? `${formatCount(data.headphones_added)} added today`
    : range === '12w'
      ? `${formatCount(data.headphones_added)} added in the last 12 weeks`
      : `${formatCount(data.headphones_added)} added, week of ${weekOfLabel()}`

  return (
    <div className="dash">
      <div className="dash-head">
        <div>
          <h1>Dashboard</h1>
          <p className="muted">{ukDateLine()} · All figures come from parents&apos; apps, last updated {relativeTime(data.updated_at)}</p>
        </div>
        <div className="range-tabs" role="tablist" aria-label="Dashboard range">
          {ranges.map(([key, label]) => (
            <button key={key} type="button" role="tab" aria-selected={range === key} className={range === key ? 'active' : ''} onClick={() => setRange(key)}>{label}</button>
          ))}
        </div>
      </div>

      <div className="dash-stats">
        <article className="card stat-card">
          <span className="stat-icon purple" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M16 19v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1M9.5 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM20 19v-1a3.5 3.5 0 0 0-2.6-3.4M16.2 4.2a3.5 3.5 0 0 1 0 6.6" /></svg>
          </span>
          <div>
            <h3>Families</h3>
            <div className="metric">{formatCount(data.families)}</div>
            <div className="muted">{formatCount(data.families_joined)} {joinedLabel}</div>
          </div>
        </article>
        <article className="card stat-card">
          <span className="stat-icon blue" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M4 13v3a2 2 0 0 0 2 2h1v-7H6a2 2 0 0 0-2 2Zm16 0v3a2 2 0 0 1-2 2h-1v-7h1a2 2 0 0 1 2 2ZM4 13a8 8 0 0 1 16 0" /></svg>
          </span>
          <div>
            <h3>Headphones</h3>
            <div className="metric">{formatCount(data.headphones)}</div>
            <div className="muted">{addedLabel}</div>
          </div>
        </article>
        <article className="card stat-card">
          <span className="stat-icon green" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M8 3h8a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm3 15h2" /></svg>
          </span>
          <div>
            <h3>Reported in last 24 hours</h3>
            <div className="metric">{formatCount(data.reported_last_24_hours)}</div>
            <div className="muted">{data.reported_percent}% of headphones</div>
          </div>
        </article>
        <article className="card stat-card">
          <span className="stat-icon red" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M8 11V8a4 4 0 1 1 8 0v3M7 11h10a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1Z" /></svg>
          </span>
          <div>
            <h3>Open requests</h3>
            <div className="metric">{formatCount(data.open_requests)}</div>
            <div className="muted">{formatCount(data.waiting_over_24_hours)} waiting over 24 hours</div>
          </div>
        </article>
      </div>

      <div className="dash-mid">
        <section className="card dash-card">
          <div className="dash-card-head">
            <div>
              <h2>Recently reported headphones</h2>
              <p className="muted">Last report from each parent&apos;s phone</p>
            </div>
            <Link className="see-all" to="/headphones">See all {formatCount(data.headphones)}</Link>
          </div>
          <table className="dash-table">
            <thead>
              <tr><th>Headphones</th><th>Last report</th><th>Battery</th><th>Safety profile</th></tr>
            </thead>
            <tbody>
              {data.recent.map((row) => (
                <tr key={row.id}>
                  <td>
                    <Link to={`/headphones/${row.id}`}>{row.kh_id}</Link>
                    <span>{familyLabel(row.parent_name)}</span>
                  </td>
                  <td>{relativeTime(row.last_reported_at)}</td>
                  <td><span className={`chip ${batteryTone(row.battery_percent)}`}>{row.battery_percent}%</span></td>
                  <td>{row.safety_profile_name}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="dash-foot">Read only. Changes are made in the parent&apos;s app.</p>
        </section>

        <section className="card dash-card">
          <div className="dash-card-head">
            <div>
              <h2>{data.chart.title}</h2>
              <p className="muted">{data.chart.subtitle}</p>
            </div>
          </div>
          <WeekChart points={data.chart.points} />
          <div className="chart-legend">
            <span><i className="swatch blue" />{formatCount(data.chart.new_count)} new</span>
            <span><i className="swatch green" />{formatCount(data.chart.reported_count)} {data.chart.reported_label}</span>
          </div>
        </section>

        <section className="card dash-card attention-card">
          <h2>Needs attention</h2>
          <Link className="attention-row" to="/recovery">
            <span className="attention-icon red"><svg viewBox="0 0 24 24"><path d="M5 12h10M12 6l6 6-6 6" /></svg></span>
            <span><strong>{formatCount(data.waiting_over_24_hours)} requests over 24 hours</strong><small>PIN and ownership</small></span>
            <span className="chevron">›</span>
          </Link>
          <Link className="attention-row" to="/headphones?filter=pin_locked">
            <span className="attention-icon red"><svg viewBox="0 0 24 24"><path d="M8 11V8a4 4 0 1 1 8 0v3M7 11h10v8H7z" /></svg></span>
            <span><strong>{formatCount(data.lockouts)} locked after wrong PINs</strong><small>This week, from security logs</small></span>
            <span className="chevron">›</span>
          </Link>
          <Link className="attention-row" to="/headphones?firmware=1.0">
            <span className="attention-icon amber"><svg viewBox="0 0 24 24"><path d="M12 8v5l3 2M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16Z" /></svg></span>
            <span><strong>{formatCount(data.firmware_10)} on firmware 1.0</strong><small>Reset can skip the break on 1.0 and 1.1</small></span>
            <span className="chevron">›</span>
          </Link>
          <Link className="attention-row" to="/headphones?filter=low_battery">
            <span className="attention-icon amber"><svg viewBox="0 0 24 24"><path d="M7 8h9a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2Zm12 3v2" /></svg></span>
            <span><strong>{formatCount(data.low_battery)} at 20% battery or less</strong><small>At last report</small></span>
            <span className="chevron">›</span>
          </Link>
          <Link className="attention-row" to="/headphones?filter=stale">
            <span className="attention-icon gray"><svg viewBox="0 0 24 24"><path d="M12 7v5l3 2M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16Z" /></svg></span>
            <span><strong>{formatCount(data.stale)} not reported for 7 days</strong><small>No upload from the app</small></span>
            <span className="chevron">›</span>
          </Link>
        </section>
      </div>

      <div className="dash-bottom">
        <section className="card dash-card">
          <h2>Last report</h2>
          <p className="muted">When each pair last uploaded</p>
          <ul className="report-list">
            {data.last_report.map((row) => (
              <li key={row.key}>
                <span><i className={`dot ${row.key}`} />{row.label}</span>
                <strong>{formatCount(row.total)} · {row.percent}%</strong>
              </li>
            ))}
          </ul>
        </section>
        <section className="card dash-card">
          <h2>Firmware versions</h2>
          <p className="muted">Latest per the release list</p>
          <ul className="firmware-list">
            {data.firmware.map((row) => (
              <li key={row.version}>
                <span>{row.version}</span>
                {row.is_latest ? <span className="chip green">Latest</span> : row.break_bypass ? <span className="chip amber">Break bypass</span> : null}
                <strong>{formatCount(row.total)}</strong>
              </li>
            ))}
          </ul>
        </section>
        <section className="card dash-card">
          <h2>Battery at last report</h2>
          <BatteryChart buckets={data.battery_buckets} />
        </section>
        <section className="card dash-card">
          <h2>Current safety profile</h2>
          <p className="muted">Low volume is also the default after a reset</p>
          <div className="split-bar" aria-hidden="true">
            {data.profiles.map((row) => (
              <span key={row.code} className={row.code === 'standard' ? 'standard' : 'low'} style={{ width: `${row.percent}%` }} />
            ))}
          </div>
          <ul className="profile-list">
            {data.profiles.map((row) => (
              <li key={row.code}>
                <span>{row.name}</span>
                <strong>{formatCount(row.total)} · {row.percent}%</strong>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  )
}
