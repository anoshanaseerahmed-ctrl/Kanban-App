import { useState, type FormEvent } from 'react'
import { ArrowLeft, Mail } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Alert, AuthShell } from '../components/UI'
import { supabase } from '../lib/supabase'

export function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLoading(true)
    setError('')
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    })
    setLoading(false)
    if (resetError) {
      setError(resetError.message)
      return
    }
    setSent(true)
  }

  return (
    <AuthShell>
      <div>
        <p className="text-sm font-semibold text-brand-700">ACCOUNT RECOVERY</p>
        <h2 className="mt-2 text-3xl font-bold tracking-tight text-ink">Forgot your password?</h2>
        <p className="mt-2 text-sm leading-6 text-slate-500">Enter your email and we’ll send you a secure link to reset it.</p>
        <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
          {error && <Alert>{error}</Alert>}
          {sent && <Alert tone="success">If an account exists for this address, a password reset link is on its way.</Alert>}
          {!sent && (
            <>
              <label className="block">
                <span className="mb-2 block text-sm font-semibold text-slate-700">Email address</span>
                <span className="relative block">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                  <input autoComplete="email" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@company.com" className="field pl-11" />
                </span>
              </label>
              <button type="submit" disabled={loading} className="primary-button">
                {loading ? 'Sending link…' : 'Send reset link'}
              </button>
            </>
          )}
        </form>
        <Link className="mt-7 inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-brand-700" to="/login">
          <ArrowLeft size={16} /> Back to sign in
        </Link>
      </div>
    </AuthShell>
  )
}
