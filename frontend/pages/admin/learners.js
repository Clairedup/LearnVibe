import ProtectedRoute from '../../components/ProtectedRoute'
export default function LearnersAdmin(){
  return (
    <ProtectedRoute roles={["admin"]}>
      <div className="p-6">
        <h1 className="text-2xl font-semibold">Learners (placeholder)</h1>
        <p>CRUD UI scaffold placeholder. Connect to /api/v1/learners endpoints.</p>
      </div>
    </ProtectedRoute>
  )
}
