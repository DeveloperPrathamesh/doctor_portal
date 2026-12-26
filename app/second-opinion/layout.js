import ProtectedRoute from '../components/ProtectedRoute';

export default function SecondOpinionLayout({ children }) {
  return <ProtectedRoute allowedRoles={['PATIENT']}>{children}</ProtectedRoute>;
}
