import { useState, type FormEvent } from 'react'
import { Eye, EyeOff, LockKeyhole } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { Alert, AuthShell } from '../components/UI'
import { supabase } from '../lib/supabase'

export function ResetPassword() {
  const { user, loading } = useAuth()
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [visible, setVisible] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const navigate = useNavigate()

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    if (password.length < 8) {
      setError('Your password must be at least 8 characters long.')
      return
    }
    if (password !== confirmPassword) {
      setError('Your passwords don’t match. Please check and try again.')
      return
    }
    setBusy(true)
    const { error: updateError } = await supabase.auth.updateUser({ password })
    setBusy(false)
    if (updateError) {
      setError(updateError.message)
      return
    }
    setSuccess(true)
    window.setTimeout(() => navigate('/board', { replace: true }), 1400)
  }

  return (
    <AuthShell>
      <div>
        <p className="text-sm font-semibold text-brand-700">SECURE YOUR ACCOUNT</p>
        <h2 className="mt-2 text-3xl font-bold tracking-tight text-ink">Set a new password</h2>
        <p className="mt-2 text-sm leading-6 text-slate-500">Choose a strong password you haven’t used before.</p>
        {loading ? (
          <p className="mt-8 text-sm text-slate-500">Verifying your reset link…</p>
        ) : !user ? (
          <div className="mt-8 space-y-4">
            <Alert>This reset link is invalid or has expired. Request a new one to continue.</Alert>
            <Link to="/forgot-password" className="font-semibold text-brand-700 hover:text-brand-800">Request a new reset link</Link>
          </div>
        ) : success ? (
          <div className="mt-8"><Alert tone="success">Password updated successfully. Redirecting to your board…</Alert></div>
        ) : (
          <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
            {error && <Alert>{error}</Alert>}
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-slate-700">New password</span>
              <span className="relative block">
                <LockKeyhole className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                <input autoComplete="new-password" type={visible ? 'text' : 'password'} required minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" className="field pl-11 pr-12" />
                <button type="button" aria-label={visible ? 'Hide password' : 'Show password'} onClick={() => setVisible(!visible)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                  {visible ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </span>
            </label>
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-slate-700">Confirm new password</span>
              <span className="relative block">
                <LockKeyhole className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                <input autoComplete="new-password" type={visible ? 'text' : 'password'} required value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder="Re-enter your new password" className="field pl-11" />
              </span>
            </label>
            <button type="submit" disabled={busy} className="primary-button">
              {busy ? 'Updating password…' : 'Update password'}
            </button>
          </form>
        )}
      </div>
    </AuthShell>
  )
}
