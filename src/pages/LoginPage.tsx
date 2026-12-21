import { useCallback, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import BrandMark from '../components/layout/BrandMark'

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('amina@khozi.example')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const onSubmit = useCallback(async (event: React.FormEvent) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const result = await login(email, password)
      sessionStorage.setItem('khozi_challenge', result.challenge_token)
      navigate('/two-factor')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Email or password is wrong. After 5 tries, sign-in pauses for 15 minutes.')
    } finally {
      setBusy(false)
    }
  }, [email, login, navigate, password])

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
          <h2>Sign in</h2>
          <p className="muted">Use your Khozi work email.</p>
          <label className="field">Work email<input value={email} onChange={(event) => setEmail(event.target.value)} /></label>
          <label className="field">Password<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} /></label>
          {error ? <div className="alert">{error}</div> : null}
          <Link className="auth-forgot" to="/forgot-password">Forgot your password?</Link>
          <button className="btn auth-submit" disabled={busy}>Sign in</button>
          <p className="auth-hint">Next, you&apos;ll enter the 6-digit code from your authenticator app.</p>
          <p className="auth-hint">No account? Ask an Owner to invite you. There is no public sign-up.</p>
        </form>
      </section>
    </div>
  )
}
