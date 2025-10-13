import { useState } from 'react'
import api from '../services/api'

export default function UploadForm(){
  const [file, setFile] = useState(null)
  const [msg, setMsg] = useState('')
  async function submit(e){
    e.preventDefault(); setMsg('')
    if (!file) return setMsg('Select a file')
    const fd = new FormData(); fd.append('file', file); fd.append('title', file.name)
    try{
      const res = await api.post('/uploads', fd, { headers: { 'Content-Type': 'multipart/form-data' }})
      if (res.data && res.data.duplicate) setMsg('Duplicate file detected; linked to existing content')
      else setMsg('Upload complete')
    }catch(e){ setMsg('Upload failed') }
  }

  return (
    <form onSubmit={submit} className="p-4 bg-white rounded shadow">
      <input type="file" onChange={e=>setFile(e.target.files[0])} />
      <div className="mt-2"><button className="px-3 py-1 bg-blue-600 text-white rounded">Upload</button></div>
      {msg && <div className="mt-2 text-sm">{msg}</div>}
    </form>
  )
}
