import { useState } from 'react'
import api from '../services/api'
import ProtectedRoute from '../components/ProtectedRoute'

export default function Support(){
  const [email, setEmail] = useState('')
  const [subject, setSubject] = useState('')
  const [message, setMessage] = useState('')
  const [status, setStatus] = useState('')

  async function submit(e){
    e.preventDefault()
    try{
      await api.post('/support', { email, subject, message })
      setStatus('Ticket submitted. We will contact you via email.')
    }catch(e){ setStatus('Submission failed') }
  }

  return (
    <div style={{ padding: 20 }}>
      <h2>Contact Support</h2>
      <form onSubmit={submit}>
        <input placeholder="Your email" value={email} onChange={e=>setEmail(e.target.value)} />
        <input placeholder="Subject" value={subject} onChange={e=>setSubject(e.target.value)} />
        <textarea placeholder="Message" value={message} onChange={e=>setMessage(e.target.value)} />
        <button type="submit">Send</button>
      </form>
      <div style={{ marginTop: 12 }}>{status}</div>
    </div>
  )
}
