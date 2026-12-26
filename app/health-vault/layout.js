import ProtectedRoute from '../components/ProtectedRoute';

export default function HealthVaultLayout({ children }) {
  return <ProtectedRoute allowedRoles={['PATIENT']}>{children}</ProtectedRoute>;
}
