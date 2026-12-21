import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiSend } from '../api/client'
import BrandMark from '../components/layout/BrandMark'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')

  const onSubmit = useCallback(async (event: React.FormEvent) => {
    event.preventDefault()
    const res = await apiSend('/auth/forgot-password', 'POST', { email })
    setMessage(res.message)
  }, [email])

  return (
    <div className="auth-page">
      <section className="auth-brand">
        <div className="brand-lockup">
          <BrandMark />
          Khozi Halo
        </div>
        <div>
          <h1>Admin portal</h1>
          <p>For the Khozi team only.<br />Parents use the Khozi Halo mobile app.</p>
          <p className="auth-foot">Every sign-in is recorded in the activity log.</p>
        </div>
      </section>
      <section className="auth-panel">
        <form className="auth-card" onSubmit={onSubmit}>
          <h2>Reset your password</h2>
          <p className="muted">We&apos;ll email you a link to choose a new one.</p>
          <label className="field">Work email<input value={email} onChange={(event) => setEmail(event.target.value)} /></label>
          {message ? <div className="note">{message}</div> : null}
          <button className="btn auth-submit">Send reset link</button>
          <p className="auth-center"><Link to="/login">Back to sign in</Link></p>
          <p className="muted">This changes your portal password only. It can&apos;t change a parent&apos;s account or a headphone PIN. Resetting signs you out everywhere else.</p>
        </form>
      </section>
    </div>
  )
}
