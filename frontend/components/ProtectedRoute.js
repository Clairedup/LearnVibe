import { useAuth } from '../context/AuthContext'
import { useRouter } from 'next/router'
import { useEffect } from 'react'

export default function ProtectedRoute({ children, roles }){
  const { token, user } = useAuth()
  const router = useRouter()

  useEffect(()=>{
    if (!token) router.push('/auth/login')
    if (roles && user && !roles.includes(user.role)) router.push('/')
  }, [token, user])

  if (!token) return null
  if (roles && user && !roles.includes(user.role)) return null
  return children
}
