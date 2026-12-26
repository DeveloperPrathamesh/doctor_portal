'use client';
import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  ShieldCheck,
  Phone,
  KeyRound,
  AlertCircle,
  CheckCircle2,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

function VerifyPhoneContent() {
  const searchParams = useSearchParams();
  const initialPhone = searchParams.get('phone') || '';
  const { sendOtp, verifyOtp } = useAuth();

  const [phoneNumber, setPhoneNumber] = useState(initialPhone);
  const [otp, setOtp] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState(null);
  const [info, setInfo] = useState(null);
  const [verified, setVerified] = useState(false);

  const handleVerify = async (e) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setVerifying(true);

    try {
      await verifyOtp({ phoneNumber: phoneNumber.trim(), otp: otp.trim() });
      setVerified(true);
    } catch (err) {
      setError(err?.message || 'Unable to verify OTP. Please try again.');
    } finally {
      setVerifying(false);
    }
  };

  const handleResend = async () => {
    setError(null);
    setInfo(null);
    if (!phoneNumber.trim()) {
      setError('Enter your registered phone number first.');
      return;
    }
    setResending(true);
    try {
      const res = await sendOtp(phoneNumber.trim());
      setInfo(res?.message || 'A new 6-digit OTP has been sent to your mobile number.');
    } catch (err) {
      setError(err?.message || 'Unable to generate a new OTP.');
    } finally {
      setResending(false);
    }
  };

  if (verified) {
    return (
      <section className="auth-page">
        <div className="auth-card animate-fade-in-up">
          <div className="auth-success-box">
            <div className="auth-success-icon">
              <CheckCircle2 size={34} />
            </div>
            <h2>Phone Verified!</h2>
            <p>
              Your account is now <strong>ACTIVE</strong>. You can sign in to
              HealthBridge using your email or phone number.
            </p>
            <Link href="/login" className="btn btn-primary btn-lg auth-submit-btn">
              Proceed to Login
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="auth-page">
      <div className="auth-card animate-fade-in-up">
        <div className="auth-header">
          <div className="auth-icon-badge">
            <ShieldCheck size={26} />
          </div>
          <h1>
            Verify <span className="text-gradient">Phone</span>
          </h1>
          <p>Enter the 6-digit OTP sent to your mobile number</p>
        </div>

        {error && (
          <div className="auth-alert auth-alert-error" role="alert">
            <AlertCircle size={18} style={{ flexShrink: 0, marginTop: '1px' }} />
            <span>{error}</span>
          </div>
        )}

        {info && (
          <div className="auth-alert auth-alert-warning" role="status">
            <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: '1px' }} />
            <span>{info}</span>
          </div>
        )}

        <form className="auth-form" onSubmit={handleVerify} noValidate>
          <div className="auth-field">
            <label htmlFor="otp-phone">Registered Phone Number</label>
            <div className="auth-input-wrap">
              <Phone size={16} className="auth-input-icon" />
              <input
                id="otp-phone"
                type="tel"
                className="auth-input has-icon"
                placeholder="+919876543210"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="auth-field">
            <label htmlFor="otp-code">6-Digit OTP</label>
            <div className="auth-input-wrap">
              <KeyRound size={16} className="auth-input-icon" />
              <input
                id="otp-code"
                type="text"
                inputMode="numeric"
                maxLength={6}
                className="auth-input has-icon"
                placeholder="123456"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                required
              />
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-lg auth-submit-btn"
            disabled={verifying || otp.length !== 6}
            id="verify-otp-submit"
          >
            {verifying ? (
              <>
                <Loader2 size={18} className="spin" /> Verifying...
              </>
            ) : (
              'Verify & Activate Account'
            )}
          </button>

          <button
            type="button"
            className="btn btn-secondary auth-submit-btn"
            onClick={handleResend}
            disabled={resending}
            id="resend-otp-btn"
          >
            {resending ? (
              <>
                <Loader2 size={16} className="spin" /> Generating OTP...
              </>
            ) : (
              <>
                <RefreshCw size={15} /> Send / Resend OTP
              </>
            )}
          </button>
        </form>

        <p className="auth-footer-link">
          Already verified? <Link href="/login">Back to Login</Link>
        </p>
      </div>
    </section>
  );
}

export default function VerifyPhonePage() {
  return (
    <Suspense fallback={<section className="auth-page" />}>
      <VerifyPhoneContent />
    </Suspense>
  );
}
