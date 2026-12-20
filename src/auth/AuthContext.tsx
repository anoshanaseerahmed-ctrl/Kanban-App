import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import type { Session, User } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'

export type UserProfile = {
  id: string
  full_name: string | null
}

type AuthContextValue = {
  session: Session | null
  user: User | null
  profile: UserProfile | null
  loading: boolean
  profileError: string | null
  applySession: (nextSession: Session | null) => void
  signOut: () => Promise<void>
  refreshProfile: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [profileError, setProfileError] = useState<string | null>(null)
  const navigate = useNavigate()
  const location = useLocation()

  const loadProfile = useCallback(async (user: User | null) => {
    setProfileError(null)
    if (!user) {
      setProfile(null)
      return
    }

    const { data, error } = await supabase
      .from('profiles')
      .select('id, full_name')
      .eq('id', user.id)
      .maybeSingle()

    if (error) {
      setProfileError(`Your profile could not be loaded: ${error.message}`)
      setProfile({
        id: user.id,
        full_name: user.user_metadata?.full_name ?? null,
      })
      return
    }

    setProfile(
      data ?? {
        id: user.id,
        full_name: user.user_metadata?.full_name ?? null,
      },
    )
  }, [])

  const applySession = useCallback(
    (nextSession: Session | null) => {
      setSession(nextSession)
      if (!nextSession) {
        setProfile(null)
        setProfileError(null)
        return
      }
      void loadProfile(nextSession.user)
    },
    [loadProfile],
  )

  const refreshProfile = useCallback(async () => {
    await loadProfile(session?.user ?? null)
  }, [loadProfile, session])

  useEffect(() => {
    let active = true

    const initialize = async () => {
      const { data, error } = await supabase.auth.getSession()
      if (!active) return
      if (error) {
        setProfileError(`Your session could not be restored: ${error.message}`)
      }
      setSession(data.session)
      await loadProfile(data.session?.user ?? null)
      if (active) setLoading(false)
    }

    void initialize()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!active) return
      setSession(nextSession)

      if (!nextSession) {
        setProfile(null)
        setProfileError(null)
        setLoading(false)
        return
      }

      void loadProfile(nextSession.user)
      setLoading(false)

      if (event === 'PASSWORD_RECOVERY') {
        navigate('/reset-password', { replace: true })
        return
      }

      if (
        event === 'SIGNED_IN' &&
        location.pathname !== '/reset-password' &&
        location.pathname !== '/board'
      ) {
        navigate('/board', { replace: true })
      }
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [loadProfile, navigate, location.pathname])

  const signOut = useCallback(async () => {
    const { error } = await supabase.auth.signOut()
    if (error) throw error
    setSession(null)
    setProfile(null)
    setProfileError(null)
  }, [])

  const value = useMemo(
    () => ({
      session,
      user: session?.user ?? null,
      profile,
      loading,
      profileError,
      applySession,
      signOut,
      refreshProfile,
    }),
    [session, profile, loading, profileError, applySession, signOut, refreshProfile],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider')
  return context
}
