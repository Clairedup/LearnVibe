import { useState } from 'react'
import ProtectedRoute from '../components/ProtectedRoute'
import api from '../services/api'

export default function Billing(){
  const [amount, setAmount] = useState(100)
  const [msg, setMsg] = useState('')

  async function create(){
    setMsg('Creating...')
    try{
      const res = await api.post('/payments/create-intent', { amount, currency: 'ZAR' })
      setMsg('Client secret: ' + (res.data.clientSecret || 'none (stub)'))
    }catch(e){ setMsg('Failed') }
  }

  return (
    <ProtectedRoute roles={["teacher","student","admin"]}>
      <div style={{ padding: 20 }}>
        <h2>Billing</h2>
        <div>
          <label>Amount (cents): <input type="number" value={amount} onChange={e=>setAmount(e.target.value)} /></label>
        </div>
        <div style={{ marginTop: 10 }}>
          <button onClick={create}>Create Payment Intent</button>
        </div>
        <div style={{ marginTop: 10 }}>{msg}</div>
      </div>
    </ProtectedRoute>
  )
}
