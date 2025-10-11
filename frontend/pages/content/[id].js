import { useRouter } from 'next/router'
import { useEffect, useState } from 'react'
import ProtectedRoute from '../../components/ProtectedRoute'
import api from '../../services/api'
import { useAuth } from '../../context/AuthContext'

export default function ContentView(){
  const router = useRouter()
  const { id } = router.query
  const [content, setContent] = useState(null)
  const { user } = useAuth()

  useEffect(()=>{
    if (!id) return
    async function load(){
      try{
        const res = await api.get(`/content/my`) // simplification: list assigned items and find id
        const found = res.data.find(x => x.content && x.content.id === id)
        if (found) setContent(found.content)
        else {
          // fallback: try to GET content by id endpoint if available
          const raw = await api.get(`/content/${id}/meta`).catch(()=>null)
          if (raw && raw.data) setContent(raw.data)
        }
      }catch(e){ console.error(e) }
    }
    load()
  }, [id])

  if (!content) return <ProtectedRoute roles={["teacher","student","admin"]}><div>Loading...</div></ProtectedRoute>

  const viewUrl = `/api/v1/content/${content.id}/view?watermark=${encodeURIComponent(user ? (user.email || user.id) : 'guest')}`

  // PDFs: show inline in iframe
  if (content.link && content.link.toLowerCase().endsWith('.pdf')){
    return (
      <ProtectedRoute roles={["teacher","student","admin"]}>
        <div style={{ height: '100vh' }}>
          <div style={{ height: '90%' }}>
            <iframe src={viewUrl} style={{ width: '100%', height: '100%' }} />
          </div>
          <div style={{ marginTop: 8 }}>
            <a href={`/api/v1/content/${content.id}/download?watermark=${encodeURIComponent(user ? (user.email || user.id) : 'guest')}`}>Download (watermarked)</a>
          </div>
        </div>
      </ProtectedRoute>
    )
  }

  // Videos: use video player and overlay watermark
  if (content.link && (content.link.toLowerCase().endsWith('.mp4') || content.link.toLowerCase().endsWith('.webm'))){
    const videoUrl = `/api/v1/content/${content.id}/view?watermark=${encodeURIComponent(user ? (user.email || user.id) : 'guest')}`
    return (
      <ProtectedRoute roles={["teacher","student","admin"]}>
        <div style={{ position: 'relative', width: '100%', maxWidth: 960 }}>
          <video src={videoUrl} controls style={{ width: '100%' }} />
          <div style={{ position: 'absolute', left: 10, bottom: 10, color: 'rgba(255,255,255,0.9)', background: 'rgba(0,0,0,0.3)', padding: '4px 8px', borderRadius: 4 }}>
            {user ? (user.email || user.id) : 'guest'}
          </div>
        </div>
      </ProtectedRoute>
    )
  }

  // Other resources: direct link
  return (
    <ProtectedRoute roles={["teacher","student","admin"]}>
      <div>
        <h2>{content.title}</h2>
        <a href={`/api/v1/content/${content.id}/download?watermark=${encodeURIComponent(user ? (user.email || user.id) : 'guest')}`}>Download (watermarked)</a>
      </div>
    </ProtectedRoute>
  )
}
