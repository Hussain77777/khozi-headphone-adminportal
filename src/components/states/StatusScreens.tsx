import { memo } from 'react'
import { Link } from 'react-router-dom'

export const LoadingState = memo(function LoadingState() {
  return (
    <div className="card">
      <div className="skeleton" style={{ marginBottom: 10 }} />
      <div className="skeleton" style={{ width: '80%', marginBottom: 10 }} />
      <div className="skeleton" style={{ width: '60%' }} />
    </div>
  )
})

export const EmptyState = memo(function EmptyState({ title, hint, onClear }: { title: string; hint: string; onClear?: () => void }) {
  return (
    <div className="state-card">
      <h3>{title}</h3>
      <p className="muted">{hint}</p>
      {onClear ? <button className="btn secondary" onClick={onClear}>Clear search</button> : null}
    </div>
  )
})

export const ErrorState = memo(function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="state-card">
      <h3>We couldn&apos;t load this list</h3>
      <p className="muted">{message}</p>
      <button className="btn secondary" onClick={onRetry}>Try again</button>
    </div>
  )
})

export const UnauthorizedState = memo(function UnauthorizedState() {
  return (
    <div className="state-screen">
      <div className="state-card">
        <h2>Your role can&apos;t see this</h2>
        <p className="muted">Ask an Owner if you need access.</p>
        <Link className="btn" to="/">Back to dashboard</Link>
      </div>
    </div>
  )
})

export const NotFoundState = memo(function NotFoundState() {
  return (
    <div className="state-screen">
      <div className="state-card">
        <h2>Page not found</h2>
        <p className="muted">That screen is not part of the admin portal.</p>
        <Link className="btn" to="/">Back to dashboard</Link>
      </div>
    </div>
  )
})
