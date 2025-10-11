import { useState } from 'react'
import api from '../../services/api'
import { recordClientEvent } from '../../services/api'
import { useRouter } from 'next/router'
import { useAuth } from '../../context/AuthContext'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const { login } = useAuth()
  const router = useRouter()

  async function submit(e) {
    e.preventDefault()
    const res = await api.post('/auth/login', { email, password })
    const token = res.data.token
    login(token)
  try{ await recordClientEvent('login', { email }) }catch(e){ }
    router.push('/dashboard')
  }

  return (
    <div>
      <h2>Login</h2>
      <form onSubmit={submit}>
        <input placeholder="email" value={email} onChange={e=>setEmail(e.target.value)} />
        <input placeholder="password" type="password" value={password} onChange={e=>setPassword(e.target.value)} />
        <button type="submit">Login</button>
      </form>
    </div>
  )
}
