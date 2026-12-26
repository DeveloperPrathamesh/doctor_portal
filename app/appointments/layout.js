import ProtectedRoute from '../components/ProtectedRoute';

export default function AppointmentsLayout({ children }) {
  return <ProtectedRoute allowedRoles={['PATIENT']}>{children}</ProtectedRoute>;
}
