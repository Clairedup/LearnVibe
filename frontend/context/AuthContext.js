import { createContext, useContext, useState, useEffect } from 'react'
import api from '../services/api'
import jwtDecode from 'jwt-decode'

const AuthContext = createContext()

export function AuthProvider({ children }){
  const [token, setToken] = useState(()=> typeof window !== 'undefined' ? localStorage.getItem('token') : null)
  const [user, setUser] = useState(null)

  useEffect(()=>{
    if (token){
      localStorage.setItem('token', token)
      api.defaults.headers.common['Authorization'] = `Bearer ${token}`
      try{
        const p = jwtDecode(token)
        setUser({ id: p.id, role: p.role, email: p.email })
      }catch(e){
        setUser(null)
      }
    } else {
      localStorage.removeItem('token')
      delete api.defaults.headers.common['Authorization']
    }
  }, [token])

  const login = (t) => setToken(t)
  const logout = () => { setToken(null); setUser(null) }

  const hasRole = (r) => { if (!user) return false; return user.role === r || (Array.isArray(r) && r.includes(user.role)) }

  return <AuthContext.Provider value={{ token, user, setUser, login, logout }}>{children}</AuthContext.Provider>
}

export function useAuth(){ return useContext(AuthContext) }
