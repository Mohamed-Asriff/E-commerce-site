import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient'

const AuthContext = createContext(null)

async function checkIsAdmin(sessionUser) {
  if (!supabase || !sessionUser) return false
  try {
    const { data, error } = await supabase.rpc('is_admin')
    if (error) {
      return false
    }
    return Boolean(data)
  } catch {
    return false
  }
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const [loading, setLoading] = useState(isSupabaseConfigured)

  useEffect(() => {
    if (!supabase) {
      return undefined
    }

    let mounted = true

    const syncSession = async (nextSession) => {
      if (!mounted) return
      setSession(nextSession)
      if (nextSession?.user) {
        const adminStatus = await checkIsAdmin(nextSession.user)
        if (mounted) {
          setIsAdmin(adminStatus)
          setLoading(false)
        }
      } else {
        setIsAdmin(false)
        setLoading(false)
      }
    }

    supabase.auth.getSession().then(({ data }) => {
      syncSession(data?.session ?? null)
    })

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      syncSession(nextSession)
    })

    return () => {
      mounted = false
      listener?.subscription?.unsubscribe()
    }
  }, [])

  const signIn = useCallback(async (email, password) => {
    if (!supabase) {
      throw new Error(
        'Database & auth are not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY first.'
      )
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password
    })

    if (error) {
      throw new Error(error.message || 'Invalid email or password.')
    }

    const adminStatus = await checkIsAdmin(data.user)
    setSession(data.session)
    setIsAdmin(adminStatus)
    return { user: data.user, isAdmin: adminStatus }
  }, [])

  const signInAdmin = useCallback(async (email, password) => {
    if (!supabase) {
      throw new Error(
        'Database & auth are not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY first.'
      )
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password
    })

    if (error) {
      throw new Error(error.message || 'Invalid email or password.')
    }

    const adminStatus = await checkIsAdmin(data.user)
    if (!adminStatus) {
      await supabase.auth.signOut()
      throw new Error(
        'This account does not have admin permissions. Add this user to public.admin_users in Supabase.'
      )
    }

    setSession(data.session)
    setIsAdmin(true)
    return data.user
  }, [])

  const signUpCustomer = useCallback(async ({ email, password, fullName, phone = '', city = '', address = '' }) => {
    if (!supabase) {
      throw new Error(
        'Database & auth are not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY first.'
      )
    }

    const redirectUrl =
      typeof window !== 'undefined' ? `${window.location.origin}/signin` : undefined

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        emailRedirectTo: redirectUrl,
        data: {
          full_name: fullName.trim(),
          phone: phone.trim(),
          city: city.trim(),
          address: address.trim()
        }
      }
    })

    if (error) {
      throw new Error(error.message || 'Unable to create account.')
    }

    // If Supabase auto-signed-in (when email confirmation is disabled), sign out
    // so the user is redirected to the Sign In form to log in with their new credentials.
    if (data?.session) {
      await supabase.auth.signOut()
      setSession(null)
      setIsAdmin(false)
    }

    return data
  }, [])

  const signOut = useCallback(async () => {
    if (supabase) {
      await supabase.auth.signOut()
    }
    setSession(null)
    setIsAdmin(false)
  }, [])

  const value = {
    session,
    user: session?.user ?? null,
    isAuthenticated: Boolean(session?.user),
    isAdmin,
    loading,
    isConfigured: isSupabaseConfigured,
    signIn,
    signInAdmin,
    signUpCustomer,
    signOut
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used inside <AuthProvider>.')
  }
  return ctx
}
