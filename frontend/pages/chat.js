import { useState } from 'react'
import ProtectedRoute from '../components/ProtectedRoute'
import api, { sendChatMessage } from '../services/api'
import { useAuth } from '../context/AuthContext'

export default function ChatPage(){
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const { user } = useAuth()

  async function send(){
    if (!input) return
    const userMsg = { id: Math.random().toString(36).slice(2), role: 'user', content: input }
    setMessages(m => [...m, userMsg])
    setInput('')
    try{
      const res = await sendChatMessage(input)
      if (res && res.data && res.data.reply){
        const reply = { id: Math.random().toString(36).slice(2), role: 'assistant', content: res.data.reply }
        setMessages(m => [...m, reply])
      }
    }catch(e){
      const reply = { id: Math.random().toString(36).slice(2), role: 'assistant', content: 'Sorry, the assistant is unavailable.' }
      setMessages(m => [...m, reply])
    }
  }

  return (
    <ProtectedRoute roles={["teacher","student","admin"]}>
      <div style={{ maxWidth: 800, margin: '0 auto', padding: 20 }}>
        <h2>LearnVibe Assistant</h2>
        <div style={{ marginBottom: 10 }}>
          <button onClick={() => { setInput('Explain the Pythagorean theorem at a beginner level'); }}>Explain topic</button>
          <button onClick={() => { setInput('Generate 5 quiz questions about photosynthesis for high school level'); }}>Generate quiz</button>
          <button onClick={() => { setInput('Find a tutor for Mathematics in Cape Town'); }}>Find tutor</button>
          <button onClick={() => { setInput('Help me create a 45-minute lesson plan for algebra, beginner level'); }}>Lesson plan</button>
        </div>

        <div style={{ border: '1px solid #ddd', padding: 12, minHeight: 300, marginBottom: 8 }}>
          {messages.map(m => (
            <div key={m.id} style={{ marginBottom: 8 }}>
              <strong>{m.role === 'user' ? (user && (user.email || user.id)) : 'Assistant'}:</strong>
              <div>{m.content}</div>
            </div>
          ))}
        </div>

        <div>
          <input value={input} onChange={e=>setInput(e.target.value)} style={{ width: '80%', padding: 8 }} />
          <button onClick={send} style={{ padding: '8px 12px', marginLeft: 8 }}>Send</button>
        </div>
      </div>
    </ProtectedRoute>
  )
}
