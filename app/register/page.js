'use client';
import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  User,
  Stethoscope,
  Mail,
  Phone,
  Lock,
  KeyRound,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  Loader2,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/apiClient';
import SearchableSelect from '../components/SearchableSelect';

const OTP_RESEND_SECONDS = 60;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const REG_NUM_ALLOWED_REGEX = /^[A-Za-z0-9][A-Za-z0-9\s/.\-]*$/;

const isValidPhoneNumber = (raw) => {
  if (typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  if (!trimmed || !/^[\d+\s\-()]+$/.test(trimmed)) return false;
  if (trimmed.indexOf('+', 1) !== -1) return false;
  const hasPlus = trimmed.startsWith('+');
  const digits = trimmed.replace(/[^\d]/g, '');

  if (!hasPlus && digits.length === 10 && /^[6-9]\d{9}$/.test(digits)) return true;
  if (!hasPlus && digits.length === 11 && /^0[6-9]\d{9}$/.test(digits)) return true;
  if (digits.length === 12 && /^91[6-9]\d{9}$/.test(digits)) return true;
  if (hasPlus && /^[1-9]\d{7,14}$/.test(digits)) {
    return digits.startsWith('91') ? /^91[6-9]\d{9}$/.test(digits) : true;
  }
  return false;
};

const validateEmailField = (raw) => {
  const trimmed = (raw || '').trim();
  if (!trimmed) return null; // Optional
  if (trimmed.length > 254 || !EMAIL_REGEX.test(trimmed)) {
    return 'Please enter a valid email address (e.g. priya@example.com).';
  }
  return null;
};

const validatePhoneField = (raw) => {
  const trimmed = (raw || '').trim();
  if (!trimmed) return 'Mobile number is required.';
  if (!isValidPhoneNumber(trimmed)) {
    return 'Enter a valid 10-digit Indian mobile number or E.164 format (e.g. +919876543210).';
  }
  return null;
};

const validateRegistrationNumberField = (raw) => {
  const trimmed = (raw || '').trim();
  if (!trimmed) return 'Medical registration number is required.';
  if (trimmed.length < 4) return 'Registration number must be at least 4 characters long.';
  if (trimmed.length > 80) return 'Registration number must not exceed 80 characters.';
  if (!REG_NUM_ALLOWED_REGEX.test(trimmed)) {
    return "May only contain letters, numbers, spaces, '/', '-', or '.'.";
  }
  if (!/\d/.test(trimmed)) {
    return 'Registration number must include at least one digit (e.g. KMC-48291).';
  }
  return null;
};

const INITIAL_PATIENT = {
  fullName: '',
  phoneNumber: '',
  email: '',
  password: '',
  dateOfBirth: '',
  gender: '',
  bloodGroup: '',
  emergencyContactName: '',
  emergencyContactPhone: '',
};

const INITIAL_DOCTOR = {
  fullName: '',
  phoneNumber: '',
  email: '',
  password: '',
  medicalRegistrationNumber: '',
  registrationCouncil: '',
  registrationState: '',
  professionalTitle: '',
  yearsOfExperience: '0',
  biography: '',
};

export default function RegisterPage() {
  const { registerPatient, registerDoctor, sendOtp, verifyOtp } = useAuth();

  const [roleTab, setRoleTab] = useState('patient');
  const [patientForm, setPatientForm] = useState(INITIAL_PATIENT);
  const [doctorForm, setDoctorForm] = useState(INITIAL_DOCTOR);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [successData, setSuccessData] = useState(null);

  // OTP state shared for the active form's phone field
  const [otpInput, setOtpInput] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpSending, setOtpSending] = useState(false);
  const [otpVerifying, setOtpVerifying] = useState(false);
  const [otpMessage, setOtpMessage] = useState(null);
  const [otpError, setOtpError] = useState(null);
  const [verifiedPhone, setVerifiedPhone] = useState(null);
  const [resendTimer, setResendTimer] = useState(0);

  const errorAlertRef = useRef(null);
  const [errorTrigger, setErrorTrigger] = useState(0);

  const showErrorAndScroll = (message) => {
    setError(message);
    setErrorTrigger((n) => n + 1);
  };

  useEffect(() => {
    if (!error || errorTrigger === 0) return;
    requestAnimationFrame(() => {
      if (errorAlertRef.current) {
        errorAlertRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
  }, [error, errorTrigger]);

  // Dynamic dropdown options for doctor registration
  const [regOptions, setRegOptions] = useState({ states: [], councils: [] });
  const [optionsLoaded, setOptionsLoaded] = useState(false);

  useEffect(() => {
    if (resendTimer <= 0) return;
    const id = setTimeout(() => setResendTimer((prev) => prev - 1), 1000);
    return () => clearTimeout(id);
  }, [resendTimer]);

  useEffect(() => {
    if (roleTab !== 'doctor' || optionsLoaded) return;
    let active = true;
    apiRequest('/doctors/registration-options')
      .then((res) => {
        if (!active) return;
        setRegOptions({
          states: Array.isArray(res?.data?.states) ? res.data.states : [],
          councils: Array.isArray(res?.data?.councils) ? res.data.councils : [],
        });
        setOptionsLoaded(true);
      })
      .catch(() => {
        if (active) setOptionsLoaded(true);
      });
    return () => {
      active = false;
    };
  }, [roleTab, optionsLoaded]);

  const currentPhone =
    roleTab === 'patient' ? patientForm.phoneNumber : doctorForm.phoneNumber;
  const isPhoneVerified =
    Boolean(verifiedPhone) && currentPhone.trim() === verifiedPhone;

  const resetOtpState = () => {
    setOtpInput('');
    setOtpSent(false);
    setOtpMessage(null);
    setOtpError(null);
    setVerifiedPhone(null);
    setResendTimer(0);
  };

  const switchTab = (next) => {
    setRoleTab(next);
    setError(null);
    setFieldErrors({});
    resetOtpState();
  };

  const updatePatient = (field) => (e) => {
    const val = e.target.value;
    setPatientForm((prev) => ({ ...prev, [field]: val }));
    if (field === 'phoneNumber' && verifiedPhone && val.trim() !== verifiedPhone) {
      setVerifiedPhone(null);
      setOtpSent(false);
      setOtpInput('');
      setOtpMessage(null);
    }
  };

  const updateDoctor = (field) => (e) => {
    const val = e.target.value;
    setDoctorForm((prev) => ({ ...prev, [field]: val }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    if (field === 'phoneNumber') {
      if (otpError) setOtpError(null);
      if (verifiedPhone && val.trim() !== verifiedPhone) {
        setVerifiedPhone(null);
        setOtpSent(false);
        setOtpInput('');
        setOtpMessage(null);
      }
    }
  };

  const handleDoctorFieldBlur = (field) => () => {
    let message = null;
    if (field === 'phoneNumber') message = validatePhoneField(doctorForm.phoneNumber);
    if (field === 'email') message = validateEmailField(doctorForm.email);
    if (field === 'medicalRegistrationNumber') {
      message = validateRegistrationNumberField(doctorForm.medicalRegistrationNumber);
    }
    setFieldErrors((prev) => ({ ...prev, [field]: message || undefined }));
  };

  const handleSendOtp = async () => {
    setOtpError(null);
    setOtpMessage(null);
    setError(null);

    const phoneErr = validatePhoneField(currentPhone);
    if (phoneErr) {
      setOtpError(phoneErr);
      setFieldErrors((prev) => ({ ...prev, phoneNumber: phoneErr }));
      return;
    }

    setOtpSending(true);
    try {
      await sendOtp(currentPhone.trim());
      setOtpSent(true);
      setResendTimer(OTP_RESEND_SECONDS);
      setOtpMessage('OTP sent to your mobile number.');
    } catch (err) {
      setOtpError(err?.message || 'Unable to send OTP. Please check your mobile number.');
    } finally {
      setOtpSending(false);
    }
  };

  const handleVerifyOtp = async () => {
    setOtpError(null);
    setOtpMessage(null);

    if (otpInput.length !== 6) {
      setOtpError('Enter the 6-digit OTP.');
      return;
    }

    setOtpVerifying(true);
    try {
      await verifyOtp({ phoneNumber: currentPhone.trim(), otp: otpInput.trim() });
      setVerifiedPhone(currentPhone.trim());
      setOtpSent(false);
      setOtpInput('');
      setOtpMessage(null);
      setResendTimer(0);
    } catch (err) {
      setOtpError(err?.message || 'Invalid OTP. Please try again.');
    } finally {
      setOtpVerifying(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setFieldErrors({});

    if (roleTab === 'doctor') {
      const nextErrors = {};
      const phoneErr = validatePhoneField(doctorForm.phoneNumber);
      const emailErr = validateEmailField(doctorForm.email);
      const regErr = validateRegistrationNumberField(doctorForm.medicalRegistrationNumber);
      if (phoneErr) nextErrors.phoneNumber = phoneErr;
      if (emailErr) nextErrors.email = emailErr;
      if (regErr) nextErrors.medicalRegistrationNumber = regErr;

      if (Object.keys(nextErrors).length > 0) {
        setFieldErrors(nextErrors);
        showErrorAndScroll('Please fix the highlighted validation errors before creating your account.');
        return;
      }
    }

    if (!isPhoneVerified) {
      showErrorAndScroll('Please verify your mobile number with OTP before creating your account.');
      return;
    }

    setSubmitting(true);

    try {
      let res;
      if (roleTab === 'patient') {
        res = await registerPatient({
          fullName: patientForm.fullName,
          phoneNumber: patientForm.phoneNumber,
          email: patientForm.email || null,
          password: patientForm.password,
          dateOfBirth: patientForm.dateOfBirth || null,
          gender: patientForm.gender || null,
          bloodGroup: patientForm.bloodGroup || null,
          emergencyContactName: patientForm.emergencyContactName || null,
          emergencyContactPhone: patientForm.emergencyContactPhone || null,
        });
      } else {
        res = await registerDoctor({
          fullName: doctorForm.fullName,
          phoneNumber: doctorForm.phoneNumber,
          email: doctorForm.email || null,
          password: doctorForm.password,
          medicalRegistrationNumber: doctorForm.medicalRegistrationNumber,
          registrationCouncil: doctorForm.registrationCouncil,
          registrationState: doctorForm.registrationState,
          professionalTitle: doctorForm.professionalTitle || null,
          yearsOfExperience:
            doctorForm.yearsOfExperience === '' ? 0 : Number(doctorForm.yearsOfExperience),
          biography: doctorForm.biography || null,
        });
      }

      setSuccessData({
        role: roleTab,
        message: res?.message,
        user: res?.data?.user,
        doctorProfile: res?.data?.doctorProfile,
      });
    } catch (err) {
      if (err?.details?.length) {
        const mapped = {};
        for (const issue of err.details) {
          if (!mapped[issue.field]) {
            mapped[issue.field] = issue.message;
          }
        }
        setFieldErrors(mapped);
      }
      showErrorAndScroll(err?.message || 'Unable to complete registration. Please check your details.');
    } finally {
      setSubmitting(false);
    }
  };

  if (successData) {
    return (
      <section className="auth-page">
        <div className="auth-card animate-fade-in-up">
          <div className="auth-success-box">
            <div className="auth-success-icon">
              <CheckCircle2 size={34} />
            </div>
            <h2>Account Created</h2>
            <p>
              {successData.message ||
                'Your account has been created successfully. You can now sign in.'}
            </p>
            <div className="auth-success-meta">
              <div>
                <strong>Name:</strong> {successData.user?.fullName}
              </div>
              <div>
                <strong>Phone:</strong> {successData.user?.phoneNumber}
              </div>
              {successData.user?.email && (
                <div>
                  <strong>Email:</strong> {successData.user.email}
                </div>
              )}
              <div>
                <strong>Role:</strong> {successData.user?.roles?.join(', ')}
              </div>
              {successData.doctorProfile && (
                <div>
                  <strong>Profile Status:</strong> {successData.doctorProfile.profileStatus}
                </div>
              )}
            </div>
            <Link href="/login" className="btn btn-primary btn-lg auth-submit-btn">
              Go to Login
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const renderPhoneAndOtpBlock = (idPrefix, phoneValue, onPhoneChange, onPhoneBlur) => (
    <>
      <div className="auth-field">
        <label htmlFor={`${idPrefix}-phone`}>Phone Number *</label>
        <div className="auth-inline-row">
          <div className="auth-input-wrap">
            <Phone size={16} className="auth-input-icon" />
            <input
              id={`${idPrefix}-phone`}
              type="tel"
              className={`auth-input has-icon ${fieldErrors.phoneNumber || otpError ? 'is-invalid' : ''}`}
              placeholder="+919876543210"
              value={phoneValue}
              onChange={onPhoneChange}
              onBlur={onPhoneBlur}
              disabled={isPhoneVerified}
              required
            />
          </div>
          {!isPhoneVerified && (
            <button
              type="button"
              className="btn btn-secondary auth-inline-btn"
              onClick={handleSendOtp}
              disabled={otpSending || resendTimer > 0}
              id={`${idPrefix}-send-otp`}
            >
              {otpSending ? (
                <>
                  <Loader2 size={14} className="spin" /> Sending...
                </>
              ) : resendTimer > 0 ? (
                `Resend in ${resendTimer}s`
              ) : otpSent ? (
                'Resend OTP'
              ) : (
                'Send OTP'
              )}
            </button>
          )}
        </div>

        {isPhoneVerified && (
          <span className="auth-verified-badge">
            <CheckCircle2 size={14} /> Mobile number verified
          </span>
        )}
        {fieldErrors.phoneNumber && (
          <span className="auth-field-error">{fieldErrors.phoneNumber}</span>
        )}
        {!otpSent && otpError && <span className="auth-field-error">{otpError}</span>}
      </div>

      {otpSent && !isPhoneVerified && (
        <div className="auth-otp-panel">
          <label htmlFor={`${idPrefix}-otp`} style={{ fontSize: 'var(--text-xs)', fontWeight: 600 }}>
            Enter 6-digit OTP
          </label>
          <div className="auth-inline-row">
            <div className="auth-input-wrap">
              <KeyRound size={15} className="auth-input-icon" />
              <input
                id={`${idPrefix}-otp`}
                type="text"
                inputMode="numeric"
                maxLength={6}
                className="auth-input has-icon"
                placeholder="123456"
                value={otpInput}
                onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
              />
            </div>
            <button
              type="button"
              className="btn btn-primary auth-inline-btn"
              onClick={handleVerifyOtp}
              disabled={otpVerifying || otpInput.length !== 6}
              id={`${idPrefix}-verify-otp`}
            >
              {otpVerifying ? (
                <>
                  <Loader2 size={14} className="spin" /> Verifying...
                </>
              ) : (
                'Verify OTP'
              )}
            </button>
          </div>
          {otpMessage && <span className="auth-info-note">{otpMessage}</span>}
          {otpError && <span className="auth-field-error">{otpError}</span>}
        </div>
      )}
    </>
  );

  return (
    <section className="auth-page">
      <div className="auth-card auth-card-wide animate-fade-in-up">
        <div className="auth-header">
          <div className="auth-icon-badge">
            <UserPlus size={26} />
          </div>
          <h1>
            Create Your <span className="text-gradient">HealthBridge</span> Account
          </h1>
          <p>Register as a patient or a verified medical professional</p>
        </div>

        <div className="auth-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={roleTab === 'patient'}
            className={`auth-tab ${roleTab === 'patient' ? 'active' : ''}`}
            onClick={() => switchTab('patient')}
            id="tab-register-patient"
          >
            <User size={16} /> Patient
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={roleTab === 'doctor'}
            className={`auth-tab ${roleTab === 'doctor' ? 'active' : ''}`}
            onClick={() => switchTab('doctor')}
            id="tab-register-doctor"
          >
            <Stethoscope size={16} /> Doctor
          </button>
        </div>

        {error && (
          <div ref={errorAlertRef} className="auth-alert auth-alert-error" role="alert" tabIndex={-1}>
            <AlertCircle size={18} style={{ flexShrink: 0, marginTop: '1px' }} />
            <span>{error}</span>
          </div>
        )}

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          {roleTab === 'patient' ? (
            <>
              <div className="auth-field">
                <label htmlFor="p-fullName">Full Name *</label>
                <div className="auth-input-wrap">
                  <User size={16} className="auth-input-icon" />
                  <input
                    id="p-fullName"
                    type="text"
                    className={`auth-input has-icon ${fieldErrors.fullName ? 'is-invalid' : ''}`}
                    placeholder="Rahul Mehta"
                    value={patientForm.fullName}
                    onChange={updatePatient('fullName')}
                    required
                  />
                </div>
                {fieldErrors.fullName && (
                  <span className="auth-field-error">{fieldErrors.fullName}</span>
                )}
              </div>

              {renderPhoneAndOtpBlock('p', patientForm.phoneNumber, updatePatient('phoneNumber'))}

              <div className="auth-grid-2">
                <div className="auth-field">
                  <label htmlFor="p-email">
                    Email <span className="auth-optional">(optional)</span>
                  </label>
                  <div className="auth-input-wrap">
                    <Mail size={16} className="auth-input-icon" />
                    <input
                      id="p-email"
                      type="email"
                      className={`auth-input has-icon ${fieldErrors.email ? 'is-invalid' : ''}`}
                      placeholder="rahul@example.com"
                      value={patientForm.email}
                      onChange={updatePatient('email')}
                    />
                  </div>
                  {fieldErrors.email && (
                    <span className="auth-field-error">{fieldErrors.email}</span>
                  )}
                </div>

                <div className="auth-field">
                  <label htmlFor="p-password">Password *</label>
                  <div className="auth-input-wrap">
                    <Lock size={16} className="auth-input-icon" />
                    <input
                      id="p-password"
                      type={showPassword ? 'text' : 'password'}
                      className={`auth-input has-icon has-toggle ${fieldErrors.password ? 'is-invalid' : ''}`}
                      placeholder="Min 8 chars, Aa1@"
                      value={patientForm.password}
                      onChange={updatePatient('password')}
                      required
                    />
                    <button
                      type="button"
                      className="auth-eye-btn"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  {fieldErrors.password && (
                    <span className="auth-field-error">{fieldErrors.password}</span>
                  )}
                </div>
              </div>

              <div className="auth-section-divider">Optional Health Details</div>

              <div className="auth-grid-2">
                <div className="auth-field">
                  <label htmlFor="p-dob">Date of Birth</label>
                  <input
                    id="p-dob"
                    type="date"
                    className={`auth-input ${fieldErrors.dateOfBirth ? 'is-invalid' : ''}`}
                    value={patientForm.dateOfBirth}
                    onChange={updatePatient('dateOfBirth')}
                  />
                  {fieldErrors.dateOfBirth && (
                    <span className="auth-field-error">{fieldErrors.dateOfBirth}</span>
                  )}
                </div>

                <div className="auth-field">
                  <label htmlFor="p-gender">Gender</label>
                  <select
                    id="p-gender"
                    className={`auth-input ${fieldErrors.gender ? 'is-invalid' : ''}`}
                    value={patientForm.gender}
                    onChange={updatePatient('gender')}
                  >
                    <option value="">Select gender</option>
                    <option value="MALE">Male</option>
                    <option value="FEMALE">Female</option>
                    <option value="OTHER">Other</option>
                    <option value="PREFER_NOT_TO_SAY">Prefer not to say</option>
                  </select>
                  {fieldErrors.gender && (
                    <span className="auth-field-error">{fieldErrors.gender}</span>
                  )}
                </div>
              </div>

              <div className="auth-grid-2">
                <div className="auth-field">
                  <label htmlFor="p-bloodGroup">Blood Group</label>
                  <select
                    id="p-bloodGroup"
                    className={`auth-input ${fieldErrors.bloodGroup ? 'is-invalid' : ''}`}
                    value={patientForm.bloodGroup}
                    onChange={updatePatient('bloodGroup')}
                  >
                    <option value="">Select blood group</option>
                    <option value="A_POSITIVE">A+</option>
                    <option value="A_NEGATIVE">A-</option>
                    <option value="B_POSITIVE">B+</option>
                    <option value="B_NEGATIVE">B-</option>
                    <option value="AB_POSITIVE">AB+</option>
                    <option value="AB_NEGATIVE">AB-</option>
                    <option value="O_POSITIVE">O+</option>
                    <option value="O_NEGATIVE">O-</option>
                  </select>
                  {fieldErrors.bloodGroup && (
                    <span className="auth-field-error">{fieldErrors.bloodGroup}</span>
                  )}
                </div>

                <div className="auth-field">
                  <label htmlFor="p-ecName">Emergency Contact Name</label>
                  <input
                    id="p-ecName"
                    type="text"
                    className="auth-input"
                    placeholder="Priya Mehta"
                    value={patientForm.emergencyContactName}
                    onChange={updatePatient('emergencyContactName')}
                  />
                </div>
              </div>

              <div className="auth-field">
                <label htmlFor="p-ecPhone">Emergency Contact Phone</label>
                <input
                  id="p-ecPhone"
                  type="tel"
                  className={`auth-input ${fieldErrors.emergencyContactPhone ? 'is-invalid' : ''}`}
                  placeholder="+919876543211"
                  value={patientForm.emergencyContactPhone}
                  onChange={updatePatient('emergencyContactPhone')}
                />
                {fieldErrors.emergencyContactPhone && (
                  <span className="auth-field-error">{fieldErrors.emergencyContactPhone}</span>
                )}
              </div>
            </>
          ) : (
            <>
              <div className="auth-field">
                <label htmlFor="d-fullName">Full Name *</label>
                <div className="auth-input-wrap">
                  <User size={16} className="auth-input-icon" />
                  <input
                    id="d-fullName"
                    type="text"
                    className={`auth-input has-icon ${fieldErrors.fullName ? 'is-invalid' : ''}`}
                    placeholder="Dr. Priya Sharma"
                    value={doctorForm.fullName}
                    onChange={updateDoctor('fullName')}
                    required
                  />
                </div>
                {fieldErrors.fullName && (
                  <span className="auth-field-error">{fieldErrors.fullName}</span>
                )}
              </div>

              {renderPhoneAndOtpBlock(
                'd',
                doctorForm.phoneNumber,
                updateDoctor('phoneNumber'),
                handleDoctorFieldBlur('phoneNumber')
              )}

              <div className="auth-grid-2">
                <div className="auth-field">
                  <label htmlFor="d-email">
                    Email <span className="auth-optional">(optional)</span>
                  </label>
                  <div className="auth-input-wrap">
                    <Mail size={16} className="auth-input-icon" />
                    <input
                      id="d-email"
                      type="email"
                      className={`auth-input has-icon ${fieldErrors.email ? 'is-invalid' : ''}`}
                      placeholder="priya@example.com"
                      value={doctorForm.email}
                      onChange={updateDoctor('email')}
                      onBlur={handleDoctorFieldBlur('email')}
                    />
                  </div>
                  {fieldErrors.email && (
                    <span className="auth-field-error">{fieldErrors.email}</span>
                  )}
                </div>

                <div className="auth-field">
                  <label htmlFor="d-password">Password *</label>
                  <div className="auth-input-wrap">
                    <Lock size={16} className="auth-input-icon" />
                    <input
                      id="d-password"
                      type={showPassword ? 'text' : 'password'}
                      className={`auth-input has-icon has-toggle ${fieldErrors.password ? 'is-invalid' : ''}`}
                      placeholder="Min 8 chars, Aa1@"
                      value={doctorForm.password}
                      onChange={updateDoctor('password')}
                      required
                    />
                    <button
                      type="button"
                      className="auth-eye-btn"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  {fieldErrors.password && (
                    <span className="auth-field-error">{fieldErrors.password}</span>
                  )}
                </div>
              </div>

              <div className="auth-section-divider">Medical Registration Credentials</div>

              <div className="auth-grid-2">
                <div className="auth-field">
                  <label htmlFor="d-regNum">Registration Number *</label>
                  <input
                    id="d-regNum"
                    type="text"
                    className={`auth-input ${fieldErrors.medicalRegistrationNumber ? 'is-invalid' : ''}`}
                    placeholder="KMC-48291"
                    value={doctorForm.medicalRegistrationNumber}
                    onChange={updateDoctor('medicalRegistrationNumber')}
                    onBlur={handleDoctorFieldBlur('medicalRegistrationNumber')}
                    maxLength={80}
                    required
                  />
                  {fieldErrors.medicalRegistrationNumber && (
                    <span className="auth-field-error">
                      {fieldErrors.medicalRegistrationNumber}
                    </span>
                  )}
                </div>

                <div className="auth-field">
                  <label htmlFor="d-state">Registration State *</label>
                  <SearchableSelect
                    id="d-state"
                    options={regOptions.states}
                    value={doctorForm.registrationState}
                    onChange={(val) =>
                      setDoctorForm((prev) => ({ ...prev, registrationState: val }))
                    }
                    placeholder="Search or select state..."
                    addNewLabel="Add state"
                    invalid={Boolean(fieldErrors.registrationState)}
                    required
                  />
                  {fieldErrors.registrationState && (
                    <span className="auth-field-error">{fieldErrors.registrationState}</span>
                  )}
                </div>
              </div>

              <div className="auth-field">
                <label htmlFor="d-council">Registration Council *</label>
                <SearchableSelect
                  id="d-council"
                  options={regOptions.councils}
                  value={doctorForm.registrationCouncil}
                  onChange={(val) =>
                    setDoctorForm((prev) => ({ ...prev, registrationCouncil: val }))
                  }
                  placeholder="Search or select medical council..."
                  addNewLabel="Add council"
                  invalid={Boolean(fieldErrors.registrationCouncil)}
                  required
                />
                {fieldErrors.registrationCouncil && (
                  <span className="auth-field-error">{fieldErrors.registrationCouncil}</span>
                )}
              </div>

              <div className="auth-section-divider">Optional Profile Details</div>

              <div className="auth-grid-2">
                <div className="auth-field">
                  <label htmlFor="d-title">Professional Title</label>
                  <input
                    id="d-title"
                    type="text"
                    className={`auth-input ${fieldErrors.professionalTitle ? 'is-invalid' : ''}`}
                    placeholder="MD Cardiology"
                    value={doctorForm.professionalTitle}
                    onChange={updateDoctor('professionalTitle')}
                  />
                  {fieldErrors.professionalTitle && (
                    <span className="auth-field-error">{fieldErrors.professionalTitle}</span>
                  )}
                </div>

                <div className="auth-field">
                  <label htmlFor="d-exp">Years of Experience (0–80)</label>
                  <input
                    id="d-exp"
                    type="number"
                    min="0"
                    max="80"
                    className={`auth-input ${fieldErrors.yearsOfExperience ? 'is-invalid' : ''}`}
                    value={doctorForm.yearsOfExperience}
                    onChange={updateDoctor('yearsOfExperience')}
                  />
                  {fieldErrors.yearsOfExperience && (
                    <span className="auth-field-error">{fieldErrors.yearsOfExperience}</span>
                  )}
                </div>
              </div>

              <div className="auth-field">
                <label htmlFor="d-bio">Short Biography</label>
                <textarea
                  id="d-bio"
                  rows={3}
                  className="auth-input"
                  placeholder="Briefly describe your specialization and experience..."
                  value={doctorForm.biography}
                  onChange={updateDoctor('biography')}
                />
              </div>
            </>
          )}

          <button
            type="submit"
            className="btn btn-primary btn-lg auth-submit-btn"
            disabled={submitting}
            id="register-submit"
          >
            {submitting ? (
              <>
                <Loader2 size={18} className="spin" /> Creating account...
              </>
            ) : (
              `Create ${roleTab === 'patient' ? 'Patient' : 'Doctor'} Account`
            )}
          </button>
        </form>

        <p className="auth-footer-link">
          Already have an account? <Link href="/login">Sign in</Link>
        </p>
      </div>
    </section>
  );
}
