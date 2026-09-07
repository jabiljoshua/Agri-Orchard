import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import {
  getMe,
  login as apiLogin,
  register as apiRegister,
  updatePreferences as apiUpdatePreferences,
  setAuthToken,
} from '../services/api'

const AuthContext = createContext(null)
const TOKEN_KEY = 'agri_token'
const USER_KEY = 'agri_user'

function readStoredUser() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY)) || null
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser)
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY))
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const storedToken = localStorage.getItem(TOKEN_KEY)
    if (!storedToken) {
      setLoading(false)
      return
    }
    setAuthToken(storedToken)
    let cancelled = false
    getMe()
      .then((me) => {
        if (cancelled) return
        setUser(me)
        setToken(storedToken)
        localStorage.setItem(USER_KEY, JSON.stringify(me))
      })
      .catch(() => {
        if (cancelled) return
        setAuthToken(null)
        setUser(null)
        setToken(null)
        localStorage.removeItem(USER_KEY)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    const handleUnauthorized = () => {
      setAuthToken(null)
      setUser(null)
      setToken(null)
      localStorage.removeItem(USER_KEY)
    }
    window.addEventListener('auth:unauthorized', handleUnauthorized)
    return () => window.removeEventListener('auth:unauthorized', handleUnauthorized)
  }, [])

  const login = useCallback(async (email, password) => {
    const res = await apiLogin({ email, password })
    localStorage.setItem(TOKEN_KEY, res.access_token)
    localStorage.setItem(USER_KEY, JSON.stringify(res.user))
    setAuthToken(res.access_token)
    setUser(res.user)
    setToken(res.access_token)
    return res.user
  }, [])

  const register = useCallback(async (data) => {
    const res = await apiRegister(data)
    localStorage.setItem(TOKEN_KEY, res.access_token)
    localStorage.setItem(USER_KEY, JSON.stringify(res.user))
    setAuthToken(res.access_token)
    setUser(res.user)
    setToken(res.access_token)
    return res.user
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
    setAuthToken(null)
    setUser(null)
    setToken(null)
  }, [])

  const updateUserLanguage = useCallback(async (language) => {
    const updated = await apiUpdatePreferences({ language })
    localStorage.setItem(USER_KEY, JSON.stringify(updated))
    setUser(updated)
    return updated
  }, [])

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: !!token && !!user,
        login,
        register,
        logout,
        updateUserLanguage,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider')
  return ctx
}
