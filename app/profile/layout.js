import ProtectedRoute from '../components/ProtectedRoute';

export default function PatientProfileLayout({ children }) {
  return <ProtectedRoute allowedRoles={['PATIENT']}>{children}</ProtectedRoute>;
}
