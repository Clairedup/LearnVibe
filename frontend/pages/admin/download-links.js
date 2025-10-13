import { useState, useEffect } from 'react'
import ProtectedRoute from '../../components/ProtectedRoute'
import api from '../../services/api'

function Badge({ children, className = '' }){
  return <span className={`inline-block text-xs px-2 py-1 rounded-full ${className}`}>{children}</span>
}

export default function DownloadLinksAdmin(){
  const [links, setLinks] = useState([])
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({ contentId: '', watermarkText: '', hours: 24 })
  const [suggestions, setSuggestions] = useState([])
  const [processedItems, setProcessedItems] = useState([])
  const [error, setError] = useState('')

  useEffect(()=>{ fetchLinks() }, [])

  async function fetchLinks(){
    setLoading(true)
    try{
      const res = await api.get('/admin/download-links')
      setLinks(res.data || [])
    }catch(e){ console.error(e); setError('Failed to load links') }
    setLoading(false)
  }

  function formatDate(dt){
    if (!dt) return ''
    const d = new Date(dt)
    return d.toLocaleString()
  }

  function isExpired(expiresAt){
    if (!expiresAt) return false
    return new Date(expiresAt) < new Date()
  }

  async function handleCreate(e){
    e.preventDefault(); setError('')
    try{
      const payload = { contentId: form.contentId, watermarkText: form.watermarkText || null, hours: form.hours }
      const res = await api.post('/admin/download-links', payload)
      // append new item or refresh list
      await fetchLinks()
      setForm({ contentId: '', watermarkText: '', hours: 24 })
    }catch(e){ console.error(e); setError('Failed to create link') }
  }

  async function handleRevoke(id){
    try{
      await api.post(`/admin/download-links/${id}/revoke`)
      setLinks(links.map(l => l.id === id ? { ...l, revoked: true } : l))
    }catch(e){ console.error(e); setError('Failed to revoke') }
  }

  // Trigger video watermark worker (admin)
  const [workerRunning, setWorkerRunning] = useState(false)
  const [workerResult, setWorkerResult] = useState(null)

  async function handleRunWorker(){
    setWorkerRunning(true); setWorkerResult(null)
    try{
      const res = await api.post('/admin/run-video-worker')
      setWorkerResult(res.data || { ok: true })
      // if processed items present, store them for detail view
      if (res.data && Array.isArray(res.data.processed)) setProcessedItems(res.data.processed)
    }catch(e){ console.error(e); setWorkerResult({ error: 'failed' }) }
    setWorkerRunning(false)
  }

  function handleCopy(token){
    const url = `${window.location.origin}/content/download-signed/${token}`
    if (navigator && navigator.clipboard && navigator.clipboard.writeText){
      navigator.clipboard.writeText(url)
    } else {
      // fallback
      const ta = document.createElement('textarea'); ta.value = url; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
    }
  }

  return (
    <ProtectedRoute roles={["admin"]}>
      <div className="p-6">
        <h1 className="text-2xl font-semibold mb-4">Manage Signed Download Links</h1>

        <form onSubmit={handleCreate} className="mb-6 bg-white shadow p-4 rounded">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div className="relative">
                  <input className="border px-3 py-2 rounded w-full" placeholder="Content ID or title" value={form.contentId} onChange={async e=>{ const v = e.target.value; setForm({...form, contentId: v}); if (v && v.length > 2){ try{ const res = await api.get(`/admin/content-search?q=${encodeURIComponent(v)}`); setSuggestions(res.data || []) }catch(e){ setSuggestions([]) } } else setSuggestions([]) }} />
                  {suggestions && suggestions.length > 0 && (
                    <div className="absolute left-0 right-0 bg-white border mt-1 z-20 max-h-48 overflow-auto">
                      {suggestions.map(s => (
                        <div key={s.id} className="px-3 py-2 hover:bg-gray-100 cursor-pointer" onClick={()=>{ setForm({...form, contentId: String(s.id)}); setSuggestions([]) }}>{s.title} <span className="text-xs text-gray-400">#{s.id}</span></div>
                      ))}
                    </div>
                  )}
                </div>
            <input className="border px-3 py-2 rounded" placeholder="Watermark text (optional)" value={form.watermarkText} onChange={e=>setForm({...form, watermarkText: e.target.value})} />
            <input type="number" min={1} className="border px-3 py-2 rounded" placeholder="Hours" value={form.hours} onChange={e=>setForm({...form, hours: Number(e.target.value)})} />
            <div className="flex items-center">
              <button className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700" type="submit">Create Link</button>
            </div>
          </div>
          {error && <div className="text-red-600 mt-2">{error}</div>}
        </form>

        <div className="overflow-x-auto bg-white shadow rounded">
          <div className="p-4 border-b">
            <button className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700" onClick={handleRunWorker} disabled={workerRunning}>{workerRunning ? 'Running...' : 'Run Video Worker'}</button>
            {workerResult && workerResult.ok && <span className="ml-3 text-sm text-green-700">Worker completed: processed {Array.isArray(workerResult.processed) ? workerResult.processed.length : 'unknown'} items</span>}
            {workerResult && workerResult.error && <span className="ml-3 text-sm text-red-700">Worker failed</span>}
          </div>
          {processedItems && processedItems.length > 0 && (
            <div className="p-4">
              <h3 className="font-medium mb-2">Processed items</h3>
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-gray-500">
                    <th className="px-2 py-1">ID</th>
                    <th className="px-2 py-1">Content ID</th>
                    <th className="px-2 py-1">Generated Path</th>
                    <th className="px-2 py-1">Watermark</th>
                  </tr>
                </thead>
                <tbody>
                  {processedItems.map(it => (
                    <tr key={it.id} className="border-t">
                      <td className="px-2 py-1">{it.id}</td>
                      <td className="px-2 py-1">{it.contentId || (it.content && it.content.id) || '—'}</td>
                      <td className="px-2 py-1">
                        {it.generatedPath ? (<a className="text-blue-600" href={it.generatedPath} target="_blank" rel="noreferrer">{it.generatedPath}</a>) : '—'}
                      </td>
                      <td className="px-2 py-1">{it.watermarkText || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Content Title</th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Watermark</th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Created By</th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Expires At</th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Revoked</th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-100">
              {loading && <tr><td colSpan={6} className="p-4">Loading...</td></tr>}
              {!loading && links.length === 0 && <tr><td colSpan={6} className="p-4">No links found</td></tr>}
              {links.map(link => {
                const expired = isExpired(link.expiresAt)
                return (
                  <tr key={link.id} className={`${link.revoked ? 'bg-gray-50 text-gray-400' : ''} ${expired && !link.revoked ? 'bg-red-50' : ''}`}>
                    <td className="px-4 py-3 text-sm">
                      {link.content ? link.content.title : (link.contentId || '—')}
                    </td>
                    <td className="px-4 py-3 text-sm">{link.watermarkText || '—'}</td>
                    <td className="px-4 py-3 text-sm">{link.createdBy || 'system'}</td>
                    <td className="px-4 py-3 text-sm">
                      {formatDate(link.expiresAt)} {expired && <Badge className="bg-red-100 text-red-700 ml-2">Expired</Badge>}
                    </td>
                    <td className="px-4 py-3 text-sm">{link.revoked ? <Badge className="bg-gray-200 text-gray-700">Revoked</Badge> : '—'}</td>
                    <td className="px-4 py-3 text-sm">
                      <div className="flex gap-2">
                        <button className="px-3 py-1 bg-gray-100 rounded text-sm" onClick={()=>handleCopy(link.token)}>Copy URL</button>
                        {!link.revoked && <button className="px-3 py-1 bg-red-600 text-white rounded text-sm" onClick={()=>handleRevoke(link.id)}>Revoke</button>}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </ProtectedRoute>
  )
}
