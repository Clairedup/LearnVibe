import { useEffect, useState } from 'react'
import ProtectedRoute from '../../components/ProtectedRoute'
import api from '../../services/api'

export default function AdminDashboard(){
  const [overview, setOverview] = useState(null)
  const [flagged, setFlagged] = useState([])
  const [pending, setPending] = useState([])
  const [users, setUsers] = useState([])
  const [schools, setSchools] = useState([])
  const [subjects, setSubjects] = useState([])
  const [logs, setLogs] = useState('')
  const [reports, setReports] = useState(null)
  const [loading, setLoading] = useState(false)

  async function loadAll(){
    setLoading(true)
    try{
      const [ov, f, p, u, s, sub, lg, rp] = await Promise.all([
        api.get('/admin/overview'),
        api.get('/admin/flagged-content'),
        api.get('/admin/pending-content'),
        api.get('/admin/unverified-users'),
        api.get('/admin/unverified-schools'),
        api.get('/subjects'),
        api.get('/admin/logs'),
        api.get('/admin/reports')
      ])
      setOverview(ov.data)
      setFlagged(f.data)
      setPending(p.data)
      setUsers(u.data)
      setSchools(s.data)
      setSubjects(sub.data)
      setLogs(lg.data.logs)
      setReports(rp.data)
    }catch(e){ console.error(e) }
    setLoading(false)
  }

  useEffect(()=>{ loadAll() }, [])

  async function approve(id){
    await api.post(`/admin/approve-content/${id}`)
    loadAll()
  }
  async function reject(id){
    await api.post(`/admin/reject-content/${id}`)
    loadAll()
  }

  return (
    <ProtectedRoute roles={["admin"]}>
      <div style={{ padding: 20 }}>
        <h1>Admin Dashboard</h1>
        {loading && <div>Loading...</div>}

        <section style={{ marginTop: 20 }}>
          <h2>Overview</h2>
          {overview && <div>Users: {overview.userCount} | Schools: {overview.schoolCount} | Subjects: {overview.subjectCount} | Content: {overview.contentCount}</div>}
        </section>

        <section style={{ marginTop: 20 }}>
          <h2>Flagged Content</h2>
          <ul>
            {flagged.map(item => (
              <li key={item.id} style={{ marginBottom: 8 }}>
                <strong>{item.title}</strong> - {item.link}
                <div>
                  <button onClick={()=>approve(item.id)}>Approve</button>
                  <button onClick={()=>reject(item.id)} style={{ marginLeft: 8 }}>Reject</button>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section style={{ marginTop: 20 }}>
          <h2>Pending Content</h2>
          <ul>
            {pending.map(item => (
              <li key={item.id} style={{ marginBottom: 8 }}>
                <strong>{item.title}</strong> - {item.link}
                <div>
                  <button onClick={()=>approve(item.id)}>Approve</button>
                  <button onClick={()=>reject(item.id)} style={{ marginLeft: 8 }}>Reject</button>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section style={{ marginTop: 20 }}>
          <h2>Unverified Users</h2>
          <ul>
            {users.map(u => <li key={u.id}>{u.name} &lt;{u.email}&gt;</li>)}
          </ul>
        </section>

        <section style={{ marginTop: 20 }}>
          <h2>Unverified Schools</h2>
          <ul>
            {schools.map(s => <li key={s.id}>{s.name} - {s.province}</li>)}
          </ul>
        </section>

        <section style={{ marginTop: 20 }}>
          <h2>Subjects</h2>
          <ul>
            {subjects.map(s => <li key={s.id}>{s.name} ({s.category})</li>)}
          </ul>
        </section>

        <section style={{ marginTop: 20 }}>
          <h2>Action Logs</h2>
          <pre style={{ background: '#eee', padding: 10 }}>{logs}</pre>
        </section>

        <section style={{ marginTop: 20 }}>
          <h2>Reports</h2>
          {reports ? (
            <div>
              <h4>Daily uploads (last 14 days)</h4>
              <ul>{reports.uploads.map(r => <li key={r.day}>{r.day}: {r.uploads}</li>)}</ul>
              <h4>Daily new users (last 14 days)</h4>
              <ul>{reports.newUsers.map(r => <li key={r.day}>{r.day}: {r.users}</li>)}</ul>
              <h4>Revenue (last 30 days)</h4>
              <ul>{reports.revenue.map(r => <li key={r.day}>{r.day}: {r.revenue || 0}</li>)}</ul>
            </div>
          ) : <div>Loading reports...</div>}
        </section>

      </div>
    </ProtectedRoute>
  )
}
