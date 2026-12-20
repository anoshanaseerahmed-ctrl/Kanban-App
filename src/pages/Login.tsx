import { useEffect, useState, type FormEvent } from 'react'
import { Eye, EyeOff, LockKeyhole, Mail } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { Alert } from '../components/UI'
import { ZenAuthLayout } from '../components/ZenAuthLayout'
import { setRememberSession, supabase } from '../lib/supabase'

function authErrorMessage(message: string) {
  if (/invalid login credentials/i.test(message)) {
    return 'Invalid email or password. Please check your credentials and try again.'
  }
  if (/email not confirmed/i.test(message)) {
    return 'Please confirm your email address before signing in. Check your inbox for the confirmation link.'
  }
  return message
}

export function Login() {
  const { user, applySession } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [visible, setVisible] = useState(false)
  const [remember, setRemember] = useState(true)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const location = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    if (user) {
      navigate('/board', { replace: true })
    }
  }, [user, navigate])

  useEffect(() => {
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''))
    const searchParams = new URLSearchParams(location.search)
    const linkError =
      hashParams.get('error_description') ||
      searchParams.get('error_description') ||
      hashParams.get('error') ||
      searchParams.get('error')
    if (linkError) {
      setError(decodeURIComponent(linkError.replace(/\+/g, ' ')))
    }
  }, [location.search])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setLoading(true)
    setRememberSession(remember)

    const { data, error: signInError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })

    if (signInError) {
      setLoading(false)
      setError(authErrorMessage(signInError.message))
      return
    }

    if (data.session) {
      applySession(data.session)
    }

    setLoading(false)
    const fromPath = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname
    const destination =
      fromPath && fromPath !== '/login' && fromPath !== '/signup' ? fromPath : '/board'
    navigate(destination, { replace: true })
  }

  return (
    <ZenAuthLayout mode="login">
      <div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-[#064E3B]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
          Welcome Back
        </span>

        <h2 className="mt-4 text-[26px] font-bold tracking-tight text-[#0F172A] sm:text-[28px]">
          Sign In to ZenBoard
        </h2>
        <p className="mt-1.5 text-sm leading-6 text-slate-500">
          Your boards and tasks are ready for you
        </p>

        <form className="mt-7 space-y-5" onSubmit={handleSubmit}>
          {error && <Alert>{error}</Alert>}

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

          <label className="block">
            <span className="mb-1.5 flex items-center justify-between text-sm font-semibold text-[#0F172A]">
              <span>Password</span>
              <Link
                className="text-xs font-semibold text-[#0EA5E9] transition hover:text-[#064E3B]"
                to="/forgot-password"
              >
                Forgot password?
              </Link>
            </span>
            <span className="relative block">
              <LockKeyhole
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-emerald-600/70"
                size={18}
              />
              <input
                autoComplete="current-password"
                type={visible ? 'text' : 'password'}
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your password"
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

          <label className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-600 select-none">
            <input
              type="checkbox"
              checked={remember}
              onChange={(event) => setRemember(event.target.checked)}
              className="h-4 w-4 rounded border-emerald-300 accent-[#10B981]"
            />
            Keep me signed in
          </label>

          <button type="submit" disabled={loading} className="zen-button">
            {loading ? 'Signing in…' : 'Sign In →'}
          </button>
        </form>

        <p className="mt-7 border-t border-emerald-100 pt-5 text-center text-sm text-slate-500">
          New to ZenBoard?{' '}
          <Link
            className="font-semibold text-[#064E3B] underline decoration-emerald-300 underline-offset-4 transition hover:text-[#10B981]"
            to="/signup"
          >
            Create Account
          </Link>
        </p>
      </div>
    </ZenAuthLayout>
  )
}
