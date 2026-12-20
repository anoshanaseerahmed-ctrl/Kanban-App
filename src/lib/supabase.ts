import { createClient } from '@supabase/supabase-js'
import type { SupportedStorage } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY. Add them to your .env file.')
}

const SESSION_ONLY_FLAG = 'zb_session_only'
let rememberSession =
  typeof window !== 'undefined' ? window.sessionStorage.getItem(SESSION_ONLY_FLAG) !== '1' : true

const authStorage: SupportedStorage = {
  getItem(key) {
    const preferred = rememberSession ? localStorage : sessionStorage
    const fallback = rememberSession ? sessionStorage : localStorage
    return preferred.getItem(key) ?? fallback.getItem(key)
  },
  setItem(key, value) {
    const preferred = rememberSession ? localStorage : sessionStorage
    const fallback = rememberSession ? sessionStorage : localStorage
    fallback.removeItem(key)
    preferred.setItem(key, value)
  },
  removeItem(key) {
    localStorage.removeItem(key)
    sessionStorage.removeItem(key)
  },
}

export function setRememberSession(remember: boolean) {
  rememberSession = remember
  if (typeof window !== 'undefined') {
    if (remember) {
      window.sessionStorage.removeItem(SESSION_ONLY_FLAG)
    } else {
      window.sessionStorage.setItem(SESSION_ONLY_FLAG, '1')
    }
  }
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: authStorage,
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
})
