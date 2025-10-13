import { useState, useEffect } from 'react'
import ProtectedRoute from '../../components/ProtectedRoute'
import api, { uploadFile } from '../../services/api'
import { recordClientEvent } from '../../services/api'
import { useRouter } from 'next/router'

export default function Upload(){
  const [file, setFile] = useState(null)
  const [title, setTitle] = useState('')
  const [subjectId, setSubjectId] = useState('')
  const [progress, setProgress] = useState(0)
  const [message, setMessage] = useState('')
  const [existingFiles, setExistingFiles] = useState([])
  const [tosAccepted, setTosAccepted] = useState(false)
  const router = useRouter()

  useEffect(()=>{
    async function load(){
      try{
        const res = await api.get('/content')
        setExistingFiles(res.data)
      }catch(e){
        // ignore
      }
    }
    load()
  }, [])

  function checkDuplicate(f){
    if (!f) return false
    const lower = f.name.toLowerCase()
    const dup = existingFiles.find(c => c.title && c.title.toLowerCase() === f.name.toLowerCase())
    return dup
  }

  async function submit(e){
    e.preventDefault()
    setMessage('')
    if (!file) { setMessage('Please choose a file'); return }
    if (!tosAccepted){ setMessage('Please accept the Terms of Service before uploading.'); return }
    // ensure server records TOS acceptance if not already recorded
    try{
      await api.post('/users/accept-tos')
    }catch(e){ /* ignore errors: server will still enforce */ }

    const dup = checkDuplicate(file)
    if (dup){
      if (!confirm('A file with the same name exists. Upload anyway?')) return
    }

    try{
      const res = await uploadFile('/content/upload', file, setProgress, { title, subjectId })
  try{ await recordClientEvent('content_upload', { title, subjectId }) }catch(e){}
      setMessage('Upload successful')
      setTimeout(()=> router.push('/dashboard'), 1000)
    }catch(err){
      // If server reports duplicate with existing content info, surface it
      if (err && err.response && err.response.status === 409 && err.response.data && err.response.data.existing) {
        const existing = err.response.data.existing
        const show = confirm(`Duplicate detected: \nTitle: ${existing.title}\nLink: ${existing.link || 'n/a'}\n\nOpen existing file instead? (Cancel to keep your upload attempt)`)
        if (show) {
          // open the existing link in a new tab
          const url = existing.link && existing.link.startsWith('/uploads/') ? `${window.location.origin}${existing.link}` : existing.link
          window.open(url, '_blank')
          return
        }

        // If user wants to continue anyway, try again with force=true
        if (confirm('Upload anyway and keep duplicate?')){
          try{
            const res2 = await uploadFile('/content/upload?force=true', file, setProgress, { title, subjectId })
            setMessage('Upload successful (forced)')
            setTimeout(()=> router.push('/dashboard'), 1000)
            return
          }catch(e2){
            setMessage('Upload failed on retry')
            return
          }
        }
        return
      }

      setMessage('Upload failed')
    }
  }

  return (
    <ProtectedRoute roles={["teacher","student"]}>
      <div>
        <h2>Upload Content</h2>
        <form onSubmit={submit}>
          <input type="text" placeholder="Title" value={title} onChange={e=>setTitle(e.target.value)} />
          <input type="text" placeholder="Subject ID (optional)" value={subjectId} onChange={e=>setSubjectId(e.target.value)} />
          <div style={{ marginTop: 10 }}>
            <label>
              <input type="checkbox" checked={tosAccepted} onChange={e=>setTosAccepted(e.target.checked)} /> I accept the <strong>Terms of Service</strong>
            </label>
            <div style={{ fontSize: 12, color: '#666', marginTop: 6 }}>
              <em>Terms of Service placeholder: By uploading content you agree to our terms. (Full TOS to be provided.)</em>
            </div>
          </div>
          <input type="file" onChange={e=>setFile(e.target.files[0])} />
          <button type="submit" disabled={!tosAccepted}>Upload</button>
        </form>
        <div style={{ marginTop: 10 }}>
          <div>Progress: {progress}%</div>
          <div>{message}</div>
        </div>
        <div style={{ marginTop: 20 }}>
          <h4>Existing files (quick check)</h4>
          <ul>
            {existingFiles.map(f => <li key={f.id}>{f.title || f.link}</li>)}
          </ul>
        </div>
      </div>
    </ProtectedRoute>
  )
}
