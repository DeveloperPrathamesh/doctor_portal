import ProtectedRoute from '../components/ProtectedRoute';

export default function DoctorDashboardLayout({ children }) {
  return <ProtectedRoute allowedRoles={['DOCTOR']}>{children}</ProtectedRoute>;
}
