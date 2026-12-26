'use client';
import { useState, useEffect, useCallback } from 'react';
import {
  User,
  Mail,
  Phone,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Save,
  RefreshCw,
} from 'lucide-react';
import { apiRequest } from '../lib/apiClient';
import { useAuth } from '../context/AuthContext';

const toFormState = (profile) => ({
  fullName: profile?.fullName || '',
  email: profile?.email || '',
  dateOfBirth: profile?.dateOfBirth || '',
  gender: profile?.gender || '',
  bloodGroup: profile?.bloodGroup || '',
  emergencyContactName: profile?.emergencyContactName || '',
  emergencyContactPhone: profile?.emergencyContactPhone || '',
});

export default function PatientProfilePage() {
  const { refreshUser } = useAuth();

  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState(toFormState(null));
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const [saveSuccess, setSaveSuccess] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});

  const fetchProfile = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await apiRequest('/patients/me');
      const data = res?.data?.profile || null;
      setProfile(data);
      setForm(toFormState(data));
    } catch (err) {
      setLoadError(err?.message || 'Unable to load your profile.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  const updateField = (field) => (e) => {
    const value = e.target.value;
    setForm((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    if (saveSuccess) setSaveSuccess(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;

    setSaveError(null);
    setSaveSuccess(null);
    setFieldErrors({});
    setSaving(true);

    try {
      const res = await apiRequest('/patients/me', {
        method: 'PUT',
        body: {
          fullName: form.fullName,
          email: form.email.trim() === '' ? null : form.email.trim(),
          dateOfBirth: form.dateOfBirth === '' ? null : form.dateOfBirth,
          gender: form.gender === '' ? null : form.gender,
          bloodGroup: form.bloodGroup === '' ? null : form.bloodGroup,
          emergencyContactName:
            form.emergencyContactName.trim() === ''
              ? null
              : form.emergencyContactName.trim(),
          emergencyContactPhone:
            form.emergencyContactPhone.trim() === ''
              ? null
              : form.emergencyContactPhone.trim(),
        },
      });

      const updated = res?.data?.profile || null;
      setProfile(updated);
      setForm(toFormState(updated));
      setSaveSuccess(res?.message || 'Profile updated successfully.');

      // Sync navbar user display name without reloading
      refreshUser();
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
      setSaveError(err?.message || 'Unable to update your profile.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <section className="auth-page" aria-busy="true">
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '12px',
            color: 'var(--text-secondary)',
          }}
        >
          <Loader2 size={28} className="spin" style={{ color: 'var(--primary)' }} />
          <span style={{ fontSize: 'var(--text-sm)' }}>Loading your profile...</span>
        </div>
      </section>
    );
  }

  if (loadError) {
    return (
      <section className="auth-page">
        <div className="auth-card animate-fade-in-up" style={{ textAlign: 'center' }}>
          <div className="auth-alert auth-alert-error" role="alert">
            <AlertCircle size={18} style={{ flexShrink: 0 }} />
            <span>{loadError}</span>
          </div>
          <button
            type="button"
            className="btn btn-primary auth-submit-btn"
            onClick={fetchProfile}
          >
            <RefreshCw size={16} /> Retry
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="auth-page">
      <div className="auth-card auth-card-wide animate-fade-in-up">
        <div className="auth-header">
          <div className="auth-icon-badge">
            <User size={26} />
          </div>
          <h1>
            My <span className="text-gradient">Profile</span>
          </h1>
          <p>Manage your personal information and emergency contact details</p>
        </div>

        {/* Read-only Account Summary */}
        <div className="auth-success-meta" style={{ marginBottom: 'var(--space-lg)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Phone size={15} />
            <strong>Phone Number:</strong> {profile?.phoneNumber}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ShieldCheck size={15} />
            <strong>Account Status:</strong> {profile?.accountStatus}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <CheckCircle2 size={15} />
            <strong>Phone Verified:</strong>{' '}
            {profile?.phoneVerifiedAt
              ? new Date(profile.phoneVerifiedAt).toLocaleString()
              : 'Not verified'}
          </div>
        </div>

        {saveError && (
          <div className="auth-alert auth-alert-error" role="alert">
            <AlertCircle size={18} style={{ flexShrink: 0, marginTop: '1px' }} />
            <span>{saveError}</span>
          </div>
        )}

        {saveSuccess && (
          <div
            className="auth-alert"
            role="status"
            style={{
              background: 'var(--accent-light)',
              color: '#065f46',
              border: '1px solid rgba(16, 185, 129, 0.3)',
            }}
          >
            <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: '1px' }} />
            <span>{saveSuccess}</span>
          </div>
        )}

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <div className="auth-grid-2">
            <div className="auth-field">
              <label htmlFor="profile-fullName">Full Name *</label>
              <div className="auth-input-wrap">
                <User size={16} className="auth-input-icon" />
                <input
                  id="profile-fullName"
                  type="text"
                  className={`auth-input has-icon ${fieldErrors.fullName ? 'is-invalid' : ''}`}
                  value={form.fullName}
                  onChange={updateField('fullName')}
                  required
                />
              </div>
              {fieldErrors.fullName && (
                <span className="auth-field-error">{fieldErrors.fullName}</span>
              )}
            </div>

            <div className="auth-field">
              <label htmlFor="profile-email">
                Email <span className="auth-optional">(optional)</span>
              </label>
              <div className="auth-input-wrap">
                <Mail size={16} className="auth-input-icon" />
                <input
                  id="profile-email"
                  type="email"
                  className={`auth-input has-icon ${fieldErrors.email ? 'is-invalid' : ''}`}
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={updateField('email')}
                />
              </div>
              {fieldErrors.email && (
                <span className="auth-field-error">{fieldErrors.email}</span>
              )}
            </div>
          </div>

          <div className="auth-grid-2">
            <div className="auth-field">
              <label htmlFor="profile-dob">Date of Birth</label>
              <input
                id="profile-dob"
                type="date"
                className={`auth-input ${fieldErrors.dateOfBirth ? 'is-invalid' : ''}`}
                value={form.dateOfBirth}
                onChange={updateField('dateOfBirth')}
              />
              {fieldErrors.dateOfBirth && (
                <span className="auth-field-error">{fieldErrors.dateOfBirth}</span>
              )}
            </div>

            <div className="auth-field">
              <label htmlFor="profile-gender">Gender</label>
              <select
                id="profile-gender"
                className={`auth-input ${fieldErrors.gender ? 'is-invalid' : ''}`}
                value={form.gender}
                onChange={updateField('gender')}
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

          <div className="auth-field">
            <label htmlFor="profile-bloodGroup">Blood Group</label>
            <select
              id="profile-bloodGroup"
              className={`auth-input ${fieldErrors.bloodGroup ? 'is-invalid' : ''}`}
              value={form.bloodGroup}
              onChange={updateField('bloodGroup')}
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

          <div className="auth-section-divider">Emergency Contact</div>

          <div className="auth-grid-2">
            <div className="auth-field">
              <label htmlFor="profile-ecName">Emergency Contact Name</label>
              <input
                id="profile-ecName"
                type="text"
                className={`auth-input ${fieldErrors.emergencyContactName ? 'is-invalid' : ''}`}
                placeholder="Contact name"
                value={form.emergencyContactName}
                onChange={updateField('emergencyContactName')}
              />
              {fieldErrors.emergencyContactName && (
                <span className="auth-field-error">
                  {fieldErrors.emergencyContactName}
                </span>
              )}
            </div>

            <div className="auth-field">
              <label htmlFor="profile-ecPhone">Emergency Contact Phone</label>
              <input
                id="profile-ecPhone"
                type="tel"
                className={`auth-input ${fieldErrors.emergencyContactPhone ? 'is-invalid' : ''}`}
                placeholder="+919876543211"
                value={form.emergencyContactPhone}
                onChange={updateField('emergencyContactPhone')}
              />
              {fieldErrors.emergencyContactPhone && (
                <span className="auth-field-error">
                  {fieldErrors.emergencyContactPhone}
                </span>
              )}
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-lg auth-submit-btn"
            disabled={saving}
            id="save-profile-btn"
          >
            {saving ? (
              <>
                <Loader2 size={18} className="spin" /> Saving changes...
              </>
            ) : (
              <>
                <Save size={18} /> Save Changes
              </>
            )}
          </button>
        </form>
      </div>
    </section>
  );
}
