import ProtectedRoute from '../components/ProtectedRoute';

export default function PatientDashboardLayout({ children }) {
  return <ProtectedRoute allowedRoles={['PATIENT']}>{children}</ProtectedRoute>;
}
