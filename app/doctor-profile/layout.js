import ProtectedRoute from '../components/ProtectedRoute';
import './doctor-profile.css';

export default function DoctorProfileLayout({ children }) {
  return <ProtectedRoute allowedRoles={['DOCTOR']}>{children}</ProtectedRoute>;
}
