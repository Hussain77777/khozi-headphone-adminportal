import { useCallback, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import BrandMark from '../components/layout/BrandMark'
import OtpInput from '../components/ui/OtpInput'

export default function TwoFactorPage() {
  const { verify } = useAuth()
  const navigate = useNavigate()
  const [digits, setDigits] = useState(['', '', '', '', '', ''])
  const [backupMode, setBackupMode] = useState(false)
  const [backupCode, setBackupCode] = useState('')
  const [error, setError] = useState('')

  const onSubmit = useCallback(async (event: React.FormEvent) => {
    event.preventDefault()
    try {
      if (backupMode) {
        await verify(sessionStorage.getItem('khozi_challenge') || '', '', backupCode.trim())
      } else {
        await verify(sessionStorage.getItem('khozi_challenge') || '', digits.join(''))
      }
      navigate('/')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'That code is wrong.')
    }
  }, [backupCode, backupMode, digits, navigate, verify])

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
          <h2>{backupMode ? 'Enter a backup code' : 'Enter your 6-digit code'}</h2>
          <p className="muted">
            {backupMode
              ? 'Paste or type one of your backup codes.'
              : 'Open your authenticator app and enter the code for Khozi Halo Admin.'}
          </p>
          {backupMode ? (
            <label className="field">
              Backup code
              <input
                value={backupCode}
                onChange={(event) => setBackupCode(event.target.value.replace(/\s+/g, '').toUpperCase())}
                onPaste={(event) => {
                  event.preventDefault()
                  setBackupCode(event.clipboardData.getData('text').replace(/\s+/g, '').toUpperCase())
                }}
                autoComplete="one-time-code"
                spellCheck={false}
              />
            </label>
          ) : (
            <OtpInput value={digits} onChange={setDigits} />
          )}
          <div className="note">This is your staff sign-in code. It is not a headphone PIN. Staff never see or use headphone PINs.</div>
          {error ? <div className="alert">{error}</div> : null}
          <button className="btn auth-submit">Verify</button>
          <div className="auth-links">
            <button type="button" className="linkish" onClick={() => { setBackupMode((current) => !current); setError('') }}>
              {backupMode ? 'Use authenticator code' : 'Use a backup code'}
            </button>
            <Link to="/login">Back to sign in</Link>
          </div>
          <p className="muted">Lost your phone? Ask an Owner to reset your two-step sign-in.</p>
        </form>
      </section>
    </div>
  )
}
