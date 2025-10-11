import { useState } from 'react'
import api from '../../services/api'
import { useRouter } from 'next/router'
import { recordClientEvent } from '../../services/api'

export default function Register(){
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState('student')
  const router = useRouter()

  async function submit(e){
    e.preventDefault()
    await api.post('/auth/signup', { name, email, password, role })
  try{ await recordClientEvent('sign_up', { email, role }) }catch(e){}
    // after signup, go to login
    router.push('/auth/login')
  }

  return (
    <div>
      <h2>Register</h2>
      <form onSubmit={submit}>
        <input placeholder="name" value={name} onChange={e=>setName(e.target.value)} />
        <input placeholder="email" value={email} onChange={e=>setEmail(e.target.value)} />
        <input placeholder="password" type="password" value={password} onChange={e=>setPassword(e.target.value)} />
        <select value={role} onChange={e=>setRole(e.target.value)}>
          <option value="student">Learner</option>
          <option value="teacher">Tutor</option>
        </select>
        <button type="submit">Register</button>
      </form>
    </div>
  )
}
