import './globals.css';
import './components.css';
import './pages.css';
import './auth.css';
import './dashboard.css';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import { AuthProvider } from './context/AuthContext';

export const metadata = {
  title: 'HealthBridge — Your Trusted Healthcare Partner',
  description: 'Find verified doctors, book appointments, order medicines with price transparency, AI symptom checker, and more. HealthBridge bridges the gap between patients and quality healthcare.',
  keywords: 'doctor appointment, online consultation, medicine delivery, health records, AI symptom checker, verified doctors',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          <Navbar />
          <main className="page-wrapper">
            {children}
          </main>
          <Footer />
        </AuthProvider>
      </body>
    </html>
  );
}
