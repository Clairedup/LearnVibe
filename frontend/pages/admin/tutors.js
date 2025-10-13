import ProtectedRoute from '../../components/ProtectedRoute'
import api from '../../services/api'
export default function TutorsAdmin(){
  return (
    <ProtectedRoute roles={["admin"]}>
      <div className="p-6">
        <h1 className="text-2xl font-semibold">Tutors (placeholder)</h1>
        <p>CRUD UI scaffold placeholder. Connect to /api/v1/tutors endpoints.</p>
      </div>
    </ProtectedRoute>
  )
}
