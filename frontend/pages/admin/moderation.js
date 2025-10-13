import React from 'react'
import ProtectedRoute from '../../components/ProtectedRoute'

export default function Moderation(){
  return (
    <ProtectedRoute roles={["admin"]}>
      <div>
        <h2>Moderation Queue</h2>
        <div>Placeholder for moderation UI</div>
      </div>
    </ProtectedRoute>
  )
}
