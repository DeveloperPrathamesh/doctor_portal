'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Heart, Mail, Phone, MapPin, ArrowRight } from 'lucide-react';

export default function Footer() {
  const pathname = usePathname();
  const currentYear = new Date().getFullYear();

  if (pathname?.startsWith('/admin')) {
    return null;
  }

  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          {/* Brand */}
          <div className="footer-brand">
            <Link href="/" className="footer-logo">
              <div className="footer-logo-icon">
                <Heart size={20} strokeWidth={2.5} />
              </div>
              <span>Health<span className="text-gradient">Bridge</span></span>
            </Link>
            <p className="footer-tagline">
              Bridging the gap between patients and quality healthcare. Transparent, trustworthy, and technology-driven.
            </p>
            <div className="footer-socials">
              <a href="#" aria-label="Facebook">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg>
              </a>
              <a href="#" aria-label="Twitter">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 4s-.7 2.1-2 3.4c1.6 10-9.4 17.3-18 11.6 2.2.1 4.4-.6 6-2C3 15.5.5 9.6 3 5c2.2 2.6 5.6 4.1 9 4-.9-4.2 4-6.6 7-3.8 1.1 0 3-1.2 3-1.2z"/></svg>
              </a>
              <a href="#" aria-label="Instagram">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/></svg>
              </a>
              <a href="#" aria-label="LinkedIn">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/><rect width="4" height="12" x="2" y="9"/><circle cx="4" cy="4" r="2"/></svg>
              </a>
            </div>
          </div>

          {/* For Patients */}
          <div className="footer-col">
            <h4>For Patients</h4>
            <Link href="/doctors">Find Doctors</Link>
            <Link href="/ai-navigator">AI Health Navigator</Link>
            <Link href="/pharmacy">Order Medicines</Link>
            <Link href="/health-vault">Health Vault</Link>
            <Link href="/second-opinion">Second Opinion</Link>
            <Link href="/emergency">Emergency SOS</Link>
          </div>

          {/* For Doctors */}
          <div className="footer-col">
            <h4>For Doctors</h4>
            <a href="#">Join HealthBridge</a>
            <a href="#">Doctor Dashboard</a>
            <a href="#">Practice Management</a>
            <a href="#">Telemedicine Setup</a>
            <a href="#">Profile Verification</a>
          </div>

          {/* Contact */}
          <div className="footer-col">
            <h4>Contact Us</h4>
            <div className="footer-contact-item">
              <Phone size={14} />
              <span>1800-XXX-XXXX (Toll Free)</span>
            </div>
            <div className="footer-contact-item">
              <Mail size={14} />
              <span>support@healthbridge.in</span>
            </div>
            <div className="footer-contact-item">
              <MapPin size={14} />
              <span>Bangalore, India</span>
            </div>
            <div className="footer-newsletter">
              <p>Get health tips & updates</p>
              <div className="footer-newsletter-input">
                <input type="email" placeholder="Your email" />
                <button aria-label="Subscribe"><ArrowRight size={16} /></button>
              </div>
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <p>© {currentYear} HealthBridge. All rights reserved. Made with ❤️ for better healthcare.</p>
          <div className="footer-bottom-links">
            <a href="#">Privacy Policy</a>
            <a href="#">Terms of Service</a>
            <a href="#">Refund Policy</a>
          </div>
        </div>
      </div>

    </footer>
  );
}
