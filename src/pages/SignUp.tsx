import { useEffect, useState, type FormEvent } from 'react'
import { Check, Eye, EyeOff, LockKeyhole, Mail, UserRound } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { Alert } from '../components/UI'
import { ZenAuthLayout } from '../components/ZenAuthLayout'
import { supabase } from '../lib/supabase'

function friendlySignUpError(message: string) {
  if (/already registered|already exists|user already/i.test(message)) {
    return 'An account with this email already exists. Try signing in instead.'
  }
  if (/password.*(weak|short)|weak password/i.test(message)) {
    return 'Choose a stronger password with at least 8 characters.'
  }
  return message
}

export function SignUp() {
  const { user, applySession } = useAuth()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [visible, setVisible] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const navigate = useNavigate()

  useEffect(() => {
    if (user) {
      navigate('/board', { replace: true })
    }
  }, [user, navigate])

  const passwordChecks = [
    { label: '6+ chars', met: password.length >= 6 },
    { label: '1 letter', met: /[A-Za-z]/.test(password) },
    { label: '1 number', met: /\d/.test(password) },
  ]

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setSuccess('')
    if (password.length < 8) {
      setError('Your password must be at least 8 characters long.')
      return
    }
    if (password !== confirmPassword) {
      setError('Your passwords don’t match. Please check and try again.')
      return
    }

    setLoading(true)
    const { data, error: signUpError } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/board`,
        data: { full_name: fullName.trim() },
      },
    })
    setLoading(false)

    if (signUpError) {
      setError(friendlySignUpError(signUpError.message))
      return
    }
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      setError('An account with this email already exists. Please sign in instead.')
      return
    }
    if (data.session) {
      applySession(data.session)
      setSuccess('Your account is ready. Taking you to your workspace…')
      navigate('/board', { replace: true })
      return
    }
    setSuccess('Account created! Please check your email to confirm before signing in.')
  }

  return (
    <ZenAuthLayout mode="signup">
      <div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-[#064E3B]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
          Get Started Free
        </span>

        <h2 className="mt-4 text-[26px] font-bold tracking-tight text-[#0F172A] sm:text-[28px]">
          Create Your Account
        </h2>
        <p className="mt-1.5 text-sm leading-6 text-slate-500">
          Set up your workspace and make every day productive
        </p>

        <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
          {error && <Alert>{error}</Alert>}
          {success && <Alert tone="success">{success}</Alert>}

          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-[#0F172A]">Full Name</span>
            <span className="relative block">
              <UserRound
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-emerald-600/70"
                size={18}
              />
              <input
                autoComplete="name"
                type="text"
                required
                minLength={2}
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                placeholder="Alex Morgan"
                className="zen-field pl-11"
              />
            </span>
          </label>

          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-[#0F172A]">Email Address</span>
            <span className="relative block">
              <Mail
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-emerald-600/70"
                size={18}
              />
              <input
                autoComplete="email"
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@company.com"
                className="zen-field pl-11"
              />
            </span>
          </label>

          <div>
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold text-[#0F172A]">Password</span>
              <span className="relative block">
                <LockKeyhole
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-emerald-600/70"
                  size={18}
                />
                <input
                  autoComplete="new-password"
                  type={visible ? 'text' : 'password'}
                  required
                  minLength={8}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="At least 8 characters"
                  className="zen-field pl-11 pr-12"
                />
                <button
                  type="button"
                  aria-label={visible ? 'Hide password' : 'Show password'}
                  onClick={() => setVisible(!visible)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 rounded-md p-0.5 text-slate-400 transition hover:text-[#064E3B]"
                >
                  {visible ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </span>
            </label>

            <div className="mt-2 flex flex-wrap items-center gap-1.5" aria-live="polite">
              {passwordChecks.map((rule) => (
                <span
                  key={rule.label}
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                    rule.met
                      ? 'border-emerald-200 bg-emerald-50 text-[#064E3B]'
                      : 'border-slate-200 bg-slate-50 text-slate-400'
                  }`}
                >
                  {rule.met ? (
                    <Check size={11} className="text-[#10B981]" strokeWidth={2.75} />
                  ) : (
                    <span className="h-1.5 w-1.5 rounded-full bg-slate-300" />
                  )}
                  {rule.label}
                </span>
              ))}
            </div>
          </div>

          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-[#0F172A]">Confirm Password</span>
            <span className="relative block">
              <LockKeyhole
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-emerald-600/70"
                size={18}
              />
              <input
                autoComplete="new-password"
                type={visible ? 'text' : 'password'}
                required
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder="Re-enter your password"
                className="zen-field pl-11"
              />
            </span>
          </label>

          <button type="submit" disabled={loading} className="zen-button !mt-5">
            {loading ? 'Creating your account…' : 'Create Account →'}
          </button>
        </form>

        <p className="mt-6 border-t border-emerald-100 pt-5 text-center text-sm text-slate-500">
          Already have an account?{' '}
          <Link
            className="font-semibold text-[#064E3B] underline decoration-emerald-300 underline-offset-4 transition hover:text-[#10B981]"
            to="/login"
          >
            Sign in
          </Link>
        </p>
      </div>
    </ZenAuthLayout>
  )
}
