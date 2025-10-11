import { useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import api from '../services/api'
import ProtectedRoute from '../components/ProtectedRoute'

export default function Dashboard(){
  const { token, user } = useAuth()
  const [contents, setContents] = useState([])

  useEffect(()=>{
    // example: fetch my content
    async function fetchData(){
      if (token) {
        try{
          const res = await api.get('/content')
          setContents(res.data || [])
        }catch(e){ console.error('Failed loading contents', e) }
      }
    }
    fetchData()
  }, [token])

  return (
    <ProtectedRoute>
      <div>
        <h2>Dashboard</h2>
        <p>Welcome {user ? user.email : ''} (role: {user ? user.role : ''})</p>
        <section style={{ marginTop: 20 }}>
          <h3>Your available resources</h3>
          <ul>
            {contents.map(c => (
              <li key={c.id}>
                {c.title || c.link} {c.flagged && <strong style={{ color: 'orange' }}>(flagged)</strong>}
                {c.link && <span> — <a href={`/api/v1/content/${c.id}/view?watermark=${encodeURIComponent(user ? (user.email||user.id) : 'guest')}`} target="_blank">View</a></span>}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </ProtectedRoute>
  )
}
