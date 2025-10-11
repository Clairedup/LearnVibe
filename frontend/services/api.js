import axios from 'axios'

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_BASE || 'http://localhost:3000/api/v1'
})

export default api

export async function recordClientEvent(name, data = {}){
  try{ await api.post('/analytics', { eventType: name, metadata: data }); }catch(e){ /* ignore */ }
}

export async function uploadFile(url, file, onProgress, extraFields = {}){
  const form = new FormData()
  form.append('file', file)
  Object.keys(extraFields).forEach(k=> form.append(k, extraFields[k]))

  return api.post(url, form, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: (e) => {
      if (onProgress) onProgress(Math.round((e.loaded * 100) / e.total))
    }
  })
}

export async function sendChatMessage(text){
  return api.post('/chat/message', { text });
}

