'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import {
  User,
  Award,
  GraduationCap,
  FileText,
  UploadCloud,
  Download,
  Eye,
  CheckCircle2,
  Circle,
  AlertCircle,
  Clock,
  ShieldCheck,
  XCircle,
  Ban,
  Send,
  Save,
  RefreshCw,
  Plus,
  Trash2,
  Star,
  Loader2,
  Lock,
  History,
  ArrowLeft,
} from 'lucide-react';
import { apiRequest, apiUpload, apiDownload } from '../lib/apiClient';
import { useAuth } from '../context/AuthContext';

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set(['application/pdf', 'image/jpeg', 'image/png']);

const DOCUMENT_TYPES = [
  {
    value: 'MEDICAL_REGISTRATION_CERTIFICATE',
    label: 'Medical Registration Certificate',
    required: true,
  },
  {
    value: 'DEGREE_CERTIFICATE',
    label: 'Degree Certificate',
    required: true,
  },
  {
    value: 'ADDITIONAL_QUALIFICATION',
    label: 'Additional Qualification',
    required: false,
  },
  {
    value: 'IDENTITY_VERIFICATION',
    label: 'Identity Verification',
    required: false,
  },
];

const DOC_TYPE_LABELS = Object.fromEntries(DOCUMENT_TYPES.map((d) => [d.value, d.label]));

const STATUS_META = {
  DRAFT: {
    label: 'Draft',
    badgeClass: 'dp-badge-draft',
    bannerClass: 'dp-banner-info',
    icon: FileText,
    title: 'Profile in Draft Mode',
    desc: 'Complete your professional details, specialties, qualifications, and required verification documents, then submit your application for Super Admin review.',
  },
  PENDING_REVIEW: {
    label: 'Pending Review',
    badgeClass: 'dp-badge-pending',
    bannerClass: 'dp-banner-warning',
    icon: Clock,
    title: 'Application Under Review — Editing Locked',
    desc: 'Your credentials have been submitted and are currently being reviewed by the HealthBridge verification team. Profile editing and document uploads are locked until the review is complete.',
  },
  APPROVED: {
    label: 'Verified',
    badgeClass: 'dp-badge-approved',
    bannerClass: 'dp-banner-success',
    icon: ShieldCheck,
    title: 'Verified Doctor Profile',
    desc: 'Your medical credentials have been verified and approved by HealthBridge. Verified credentials are read-only and cannot be modified directly.',
  },
  REJECTED: {
    label: 'Rejected',
    badgeClass: 'dp-badge-rejected',
    bannerClass: 'dp-banner-danger',
    icon: XCircle,
    title: 'Application Rejected',
    desc: 'Please review the feedback notes below. Controlled resubmission is not available yet, so this profile is currently read-only.',
  },
  NEEDS_INFORMATION: {
    label: 'Needs Information',
    badgeClass: 'dp-badge-pending',
    bannerClass: 'dp-banner-warning',
    icon: AlertCircle,
    title: 'Additional Information Requested',
    desc: 'Please review the notes below. Controlled resubmission is not available yet, so this profile is currently read-only.',
  },
  SUSPENDED: {
    label: 'Suspended',
    badgeClass: 'dp-badge-suspended',
    bannerClass: 'dp-banner-danger',
    icon: Ban,
    title: 'Profile Suspended',
    desc: 'Your doctor profile is currently suspended and read-only. Please contact platform support for assistance.',
  },
};

const formatDateTime = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const formatBytes = (bytes) => {
  const num = Number(bytes);
  if (!Number.isFinite(num) || num <= 0) return '—';
  if (num < 1024) return `${num} B`;
  if (num < 1024 * 1024) return `${(num / 1024).toFixed(1)} KB`;
  return `${(num / (1024 * 1024)).toFixed(2)} MB`;
};

const emptyQualDraft = () => ({
  qualificationName: '',
  institutionName: '',
  universityName: '',
  graduationYear: '',
  country: 'India',
});

const buildFormFromProfile = (profile) => ({
  fullName: profile?.fullName || '',
  email: profile?.email || '',
  professionalTitle: profile?.professionalTitle || '',
  yearsOfExperience:
    profile?.yearsOfExperience !== undefined && profile?.yearsOfExperience !== null
      ? String(profile.yearsOfExperience)
      : '0',
  biography: profile?.biography || '',
});

const mapSpecialtiesPayload = (items) =>
  items.map((s) => ({
    specialtyId: Number(s.id ?? s.specialtyId),
    isPrimary: Boolean(s.isPrimary),
  }));

const mapQualificationsPayload = (items) =>
  items.map((q, index) => ({
    qualificationName: q.qualificationName.trim(),
    institutionName: q.institutionName.trim(),
    universityName: q.universityName?.trim() || null,
    graduationYear:
      q.graduationYear !== '' && q.graduationYear !== null && q.graduationYear !== undefined
        ? Number(q.graduationYear)
        : null,
    country: q.country?.trim() || null,
    displayOrder: index,
  }));

export default function DoctorProfilePage() {
  const { refreshUser } = useAuth();
  const fileInputRef = useRef(null);

  const [profile, setProfile] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  // Editable form state
  const [form, setForm] = useState(buildFormFromProfile(null));
  const [specialties, setSpecialties] = useState([]);
  const [qualifications, setQualifications] = useState([]);

  // Save state
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const [saveSuccess, setSaveSuccess] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});

  // Specialty add state
  const [availableSpecialties, setAvailableSpecialties] = useState([]);
  const [specialtySearch, setSpecialtySearch] = useState('');
  const [selectedSpecialtyId, setSelectedSpecialtyId] = useState('');
  const [specialtyMsg, setSpecialtyMsg] = useState(null);

  // Qualification add state
  const [showQualForm, setShowQualForm] = useState(false);
  const [qualDraft, setQualDraft] = useState(emptyQualDraft());
  const [qualMsg, setQualMsg] = useState(null);

  // Document upload state
  const [docType, setDocType] = useState('MEDICAL_REGISTRATION_CERTIFICATE');
  const [docLabel, setDocLabel] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState(null);
  const [uploadSuccess, setUploadSuccess] = useState(null);
  const [activeDocId, setActiveDocId] = useState(null);

  // Submission state
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [submitMissing, setSubmitMissing] = useState([]);
  const [submitSuccess, setSubmitSuccess] = useState(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [profileRes, docsRes, statusRes, specsRes] = await Promise.all([
        apiRequest('/doctors/me'),
        apiRequest('/doctors/me/documents'),
        apiRequest('/doctors/me/application-status'),
        apiRequest('/doctors/specialties').catch(() => ({ data: { specialties: [] } })),
      ]);

      const prof = profileRes?.data?.profile || null;
      setProfile(prof);
      setForm(buildFormFromProfile(prof));
      setSpecialties(prof?.specialties || []);
      setQualifications(prof?.qualifications || []);
      setDocuments(docsRes?.data?.documents || []);
      setApplication(statusRes?.data?.application || null);
      setAvailableSpecialties(specsRes?.data?.specialties || []);
    } catch (err) {
      setLoadError(err?.message || 'Unable to load your doctor profile.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const status = profile?.profileStatus || application?.profileStatus || 'DRAFT';
  const statusMeta = STATUS_META[status] || STATUS_META.DRAFT;
  const StatusIcon = statusMeta.icon;
  const isEditable = status === 'DRAFT';

  const updateFormField = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    if (saveSuccess) setSaveSuccess(null);
  };

  const applySavedProfile = (updatedProfile) => {
    if (!updatedProfile) return;
    setProfile(updatedProfile);
    setForm(buildFormFromProfile(updatedProfile));
    setSpecialties(updatedProfile.specialties || []);
    setQualifications(updatedProfile.qualifications || []);
  };

  const handleSaveProfile = async (e) => {
    if (e) e.preventDefault();
    if (!isEditable || saving) return;

    setSaveError(null);
    setSaveSuccess(null);
    setFieldErrors({});
    setSaving(true);

    try {
      const payload = {
        fullName: form.fullName.trim(),
        email: form.email.trim() === '' ? null : form.email.trim(),
        professionalTitle:
          form.professionalTitle.trim() === '' ? null : form.professionalTitle.trim(),
        yearsOfExperience: Number(form.yearsOfExperience),
        biography: form.biography.trim() === '' ? null : form.biography.trim(),
        specialties: mapSpecialtiesPayload(specialties),
        qualifications: mapQualificationsPayload(qualifications),
      };

      const res = await apiRequest('/doctors/me', {
        method: 'PUT',
        body: payload,
      });

      const updated = res?.data?.profile || null;
      applySavedProfile(updated);
      setSaveSuccess(res?.message || 'Doctor profile updated successfully.');
      setSubmitMissing([]);
      refreshUser();
    } catch (err) {
      if (err?.details?.length) {
        const mapped = {};
        for (const issue of err.details) {
          if (!mapped[issue.field]) mapped[issue.field] = issue.message;
        }
        setFieldErrors(mapped);
      }
      setSaveError(err?.message || 'Unable to save profile changes.');
    } finally {
      setSaving(false);
    }
  };

  // --- Specialty management (persisted via PUT /api/v1/doctors/me) ---
  const saveSpecialtiesList = async (nextList) => {
    setSpecialtyMsg(null);
    setSaving(true);
    try {
      const res = await apiRequest('/doctors/me', {
        method: 'PUT',
        body: {
          fullName: form.fullName.trim(),
          email: form.email.trim() === '' ? null : form.email.trim(),
          professionalTitle:
            form.professionalTitle.trim() === '' ? null : form.professionalTitle.trim(),
          yearsOfExperience: Number(form.yearsOfExperience),
          biography: form.biography.trim() === '' ? null : form.biography.trim(),
          specialties: mapSpecialtiesPayload(nextList),
          qualifications: mapQualificationsPayload(qualifications),
        },
      });
      applySavedProfile(res?.data?.profile);
      setSpecialtyMsg({ type: 'success', text: 'Specialties saved.' });
    } catch (err) {
      setSpecialtyMsg({
        type: 'error',
        text: err?.message || 'Unable to update specialties.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleAddSpecialty = async () => {
    if (!isEditable || saving) return;
    setSpecialtyMsg(null);
    const parsedId = Number(selectedSpecialtyId);
    if (!Number.isInteger(parsedId) || parsedId <= 0) {
      setSpecialtyMsg({ type: 'error', text: 'Please select a specialty from the list.' });
      return;
    }
    if (specialties.some((s) => Number(s.id) === parsedId)) {
      setSpecialtyMsg({ type: 'error', text: 'That specialty is already added.' });
      return;
    }
    const nextList = [
      ...specialties,
      { id: parsedId, isPrimary: specialties.length === 0 },
    ];
    await saveSpecialtiesList(nextList);
    setSelectedSpecialtyId('');
    setSpecialtySearch('');
  };

  const handleSetPrimarySpecialty = async (targetId) => {
    if (!isEditable || saving) return;
    const nextList = specialties.map((s) => ({
      ...s,
      isPrimary: Number(s.id) === Number(targetId),
    }));
    await saveSpecialtiesList(nextList);
  };

  const handleRemoveSpecialty = async (targetId) => {
    if (!isEditable || saving) return;
    const nextList = specialties.filter((s) => Number(s.id) !== Number(targetId));
    await saveSpecialtiesList(nextList);
  };

  // --- Qualification management (persisted via PUT /api/v1/doctors/me) ---
  const saveQualificationsList = async (nextList, successText) => {
    setQualMsg(null);
    setSaving(true);
    try {
      const res = await apiRequest('/doctors/me', {
        method: 'PUT',
        body: {
          fullName: form.fullName.trim(),
          email: form.email.trim() === '' ? null : form.email.trim(),
          professionalTitle:
            form.professionalTitle.trim() === '' ? null : form.professionalTitle.trim(),
          yearsOfExperience: Number(form.yearsOfExperience),
          biography: form.biography.trim() === '' ? null : form.biography.trim(),
          specialties: mapSpecialtiesPayload(specialties),
          qualifications: mapQualificationsPayload(nextList),
        },
      });
      applySavedProfile(res?.data?.profile);
      setQualMsg({ type: 'success', text: successText });
      return true;
    } catch (err) {
      setQualMsg({
        type: 'error',
        text:
          err?.details?.[0]?.message ||
          err?.message ||
          'Unable to update qualifications.',
      });
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleAddQualification = async (e) => {
    e.preventDefault();
    if (!isEditable || saving) return;
    if (!qualDraft.qualificationName.trim() || !qualDraft.institutionName.trim()) {
      setQualMsg({
        type: 'error',
        text: 'Qualification name and institution name are required.',
      });
      return;
    }
    const nextList = [...qualifications, qualDraft];
    const ok = await saveQualificationsList(nextList, 'Qualification added.');
    if (ok) {
      setQualDraft(emptyQualDraft());
      setShowQualForm(false);
    }
  };

  const handleRemoveQualification = async (index) => {
    if (!isEditable || saving) return;
    const nextList = qualifications.filter((_, i) => i !== index);
    await saveQualificationsList(nextList, 'Qualification removed.');
  };

  // --- Document upload & secure viewing ---
  const handleFileChange = (e) => {
    setUploadError(null);
    setUploadSuccess(null);
    const file = e.target.files?.[0] || null;
    if (!file) {
      setSelectedFile(null);
      return;
    }
    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      setSelectedFile(null);
      setUploadError('Only PDF, JPEG, and PNG files are supported.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setSelectedFile(null);
      setUploadError('File size exceeds the 5 MB maximum limit.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }
    setSelectedFile(file);
  };

  const handleUploadDocument = async (e) => {
    e.preventDefault();
    if (!isEditable || uploading) return;
    if (!selectedFile) {
      setUploadError('Please choose a PDF, JPEG, or PNG file to upload.');
      return;
    }

    setUploadError(null);
    setUploadSuccess(null);
    setUploadProgress(0);
    setUploading(true);

    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('documentType', docType);
      if (docLabel.trim()) {
        formData.append('documentLabel', docLabel.trim());
      }

      const res = await apiUpload('/doctors/me/documents', formData, {
        onProgress: (pct) => setUploadProgress(pct),
      });

      setUploadSuccess(res?.message || 'Document uploaded successfully.');
      setSelectedFile(null);
      setDocLabel('');
      setUploadProgress(100);
      if (fileInputRef.current) fileInputRef.current.value = '';

      const docsRes = await apiRequest('/doctors/me/documents');
      setDocuments(docsRes?.data?.documents || []);
    } catch (err) {
      setUploadError(err?.message || 'Unable to upload document.');
      setUploadProgress(0);
    } finally {
      setUploading(false);
    }
  };

  const handleOpenDocument = async (doc, mode) => {
    if (activeDocId) return;
    setActiveDocId(doc.id);
    setUploadError(null);
    try {
      const { blob, filename } = await apiDownload(`/doctors/me/documents/${doc.id}`);
      const objectUrl = URL.createObjectURL(blob);

      if (mode === 'view') {
        window.open(objectUrl, '_blank', 'noopener,noreferrer');
        setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
      } else {
        const a = document.createElement('a');
        a.href = objectUrl;
        a.download = doc.originalFileName || filename || `document-${doc.id}`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(objectUrl), 5_000);
      }
    } catch (err) {
      setUploadError(err?.message || 'Unable to open document.');
    } finally {
      setActiveDocId(null);
    }
  };

  // --- Application submission ---
  const handleConfirmSubmit = async () => {
    if (!isEditable || submitting) return;
    setSubmitError(null);
    setSubmitMissing([]);
    setSubmitSuccess(null);
    setSubmitting(true);

    try {
      const res = await apiRequest('/doctors/me/submit', { method: 'POST' });
      setShowSubmitModal(false);
      setSubmitSuccess(res?.message || 'Application submitted for review successfully.');
      await loadAll();
    } catch (err) {
      setShowSubmitModal(false);
      if (err?.code === 'SUBMISSION_INCOMPLETE' && Array.isArray(err.details)) {
        setSubmitMissing(err.details);
      }
      setSubmitError(err?.message || 'Unable to submit application.');
    } finally {
      setSubmitting(false);
    }
  };

  // --- Checklist calculation (mirrors backend submission validation; backend remains final authority) ---
  const uploadedDocTypes = new Set(documents.map((d) => d.documentType));
  const checklist = [
    {
      key: 'account',
      label: 'Full name & phone number',
      done: Boolean(profile?.fullName?.trim() && profile?.phoneNumber?.trim()),
    },
    {
      key: 'regNumber',
      label: 'Medical registration number',
      done: Boolean(profile?.medicalRegistrationNumber?.trim()),
    },
    {
      key: 'councilState',
      label: 'Registration council & state',
      done: Boolean(profile?.registrationCouncil?.trim() && profile?.registrationState?.trim()),
    },
    {
      key: 'specialties',
      label: 'At least one active specialty',
      done: specialties.length > 0,
    },
    {
      key: 'qualifications',
      label: 'At least one qualification',
      done: qualifications.length > 0,
    },
    {
      key: 'regCert',
      label: 'Medical registration certificate',
      done: uploadedDocTypes.has('MEDICAL_REGISTRATION_CERTIFICATE'),
    },
    {
      key: 'degreeCert',
      label: 'Degree certificate',
      done: uploadedDocTypes.has('DEGREE_CERTIFICATE'),
    },
  ];
  const completedChecks = checklist.filter((c) => c.done).length;
  const completionPct = Math.round((completedChecks / checklist.length) * 100);

  if (loading) {
    return (
      <main className="dp-page">
        <div className="dp-container">
          <div className="dp-state-card">
            <Loader2 size={32} className="dp-spin" style={{ color: 'var(--primary)' }} />
            <h2>Loading Doctor Profile</h2>
            <p className="dp-subtitle">Fetching your professional credentials and application status...</p>
          </div>
        </div>
      </main>
    );
  }

  if (loadError) {
    return (
      <main className="dp-page">
        <div className="dp-container">
          <div className="dp-state-card">
            <AlertCircle size={32} style={{ color: 'var(--emergency)' }} />
            <h2>Unable to Load Profile</h2>
            <p className="dp-subtitle">{loadError}</p>
            <button type="button" className="btn btn-primary" onClick={loadAll}>
              <RefreshCw size={16} /> Retry
            </button>
          </div>
        </div>
      </main>
    );
  }

  const history = application?.history || [];
  const reviewNotes = application?.reviewNotes || profile?.reviewNotes || null;

  return (
    <main className="dp-page">
      <div className="dp-container">
        {/* Header */}
        <header className="dp-header">
          <div className="dp-header-left">
            <Link
              href="/doctor-dashboard"
              className="dp-subtitle"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginBottom: 4 }}
            >
              <ArrowLeft size={14} /> Back to Doctor Dashboard
            </Link>
            <div className="dp-title-row">
              <h1 className="dp-title">{profile?.fullName || 'My Doctor Profile'}</h1>
              <span className={`dp-badge ${statusMeta.badgeClass}`}>
                <StatusIcon size={12} /> {statusMeta.label}
              </span>
            </div>
            <p className="dp-subtitle">
              Manage your professional credentials, verification documents, and onboarding application.
            </p>
            <div className="dp-header-meta">
              <span>Profile ID: #{profile?.doctorProfileId}</span>
              {profile?.submissionVersion > 0 && (
                <span>Submission v{profile.submissionVersion}</span>
              )}
              {(application?.submittedAt || profile?.submittedAt) && (
                <span>Submitted: {formatDateTime(application?.submittedAt || profile?.submittedAt)}</span>
              )}
              {(application?.reviewedAt || profile?.reviewedAt) && (
                <span>Reviewed: {formatDateTime(application?.reviewedAt || profile?.reviewedAt)}</span>
              )}
            </div>
          </div>

          <div className="dp-header-actions">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={loadAll}
              disabled={saving || uploading || submitting}
            >
              <RefreshCw size={14} /> Refresh
            </button>
            {isEditable && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  setSubmitError(null);
                  setSubmitMissing([]);
                  setShowSubmitModal(true);
                }}
                disabled={submitting || saving || uploading}
              >
                <Send size={14} /> Submit Application
              </button>
            )}
          </div>
        </header>

        {/* Status Banner */}
        <div className={`dp-banner ${statusMeta.bannerClass}`}>
          <StatusIcon size={20} className="dp-banner-icon" />
          <div>
            <strong>{statusMeta.title}</strong>
            <span>{statusMeta.desc}</span>
            {reviewNotes && (
              <div style={{ marginTop: 8, fontWeight: 600 }}>
                Review Notes: <span style={{ fontWeight: 400 }}>{reviewNotes}</span>
              </div>
            )}
          </div>
        </div>

        {/* Submission feedback banners */}
        {submitSuccess && (
          <div className="dp-alert dp-alert-success">
            <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>{submitSuccess}</span>
          </div>
        )}
        {submitError && (
          <div className="dp-alert dp-alert-error">
            <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
            <div>
              <div style={{ fontWeight: 600 }}>{submitError}</div>
              {submitMissing.length > 0 && (
                <ul style={{ marginTop: 6, paddingLeft: 18 }}>
                  {submitMissing.map((item, idx) => (
                    <li key={`${item.field}-${idx}`}>{item.message}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        <div className="dp-grid">
          {/* Left main column */}
          <div className="dp-main">
            {/* Profile Information */}
            <section className="dp-card">
              <div className="dp-card-header">
                <div>
                  <h2 className="dp-card-title">
                    <User size={18} /> Profile Information
                  </h2>
                  <p className="dp-card-desc">
                    {isEditable
                      ? 'Update your personal and professional details. Medical registration identifiers are locked after signup.'
                      : 'Profile information is read-only in the current status.'}
                  </p>
                </div>
                {!isEditable && (
                  <span className="dp-readonly-tag">
                    <Lock size={10} style={{ display: 'inline', marginRight: 3 }} /> Locked
                  </span>
                )}
              </div>

              {saveSuccess && (
                <div className="dp-alert dp-alert-success">
                  <CheckCircle2 size={16} />
                  <span>{saveSuccess}</span>
                </div>
              )}
              {saveError && (
                <div className="dp-alert dp-alert-error">
                  <AlertCircle size={16} />
                  <span>{saveError}</span>
                </div>
              )}

              <form onSubmit={handleSaveProfile}>
                <div className="dp-form-grid">
                  <div className="dp-field">
                    <label className="dp-label" htmlFor="dp-fullName">
                      Full Name *
                    </label>
                    <input
                      id="dp-fullName"
                      type="text"
                      className="dp-input"
                      value={form.fullName}
                      onChange={updateFormField('fullName')}
                      disabled={!isEditable || saving}
                      maxLength={150}
                      required
                    />
                    {fieldErrors.fullName && (
                      <span className="dp-field-error">{fieldErrors.fullName}</span>
                    )}
                  </div>

                  <div className="dp-field">
                    <label className="dp-label" htmlFor="dp-email">
                      Email Address
                    </label>
                    <input
                      id="dp-email"
                      type="email"
                      className="dp-input"
                      value={form.email}
                      onChange={updateFormField('email')}
                      disabled={!isEditable || saving}
                      placeholder="doctor@example.com"
                      maxLength={254}
                    />
                    {fieldErrors.email && (
                      <span className="dp-field-error">{fieldErrors.email}</span>
                    )}
                  </div>

                  <div className="dp-field">
                    <label className="dp-label" htmlFor="dp-phone">
                      Phone Number <span className="dp-readonly-tag">Read-only</span>
                    </label>
                    <input
                      id="dp-phone"
                      type="text"
                      className="dp-input"
                      value={profile?.phoneNumber || ''}
                      readOnly
                      disabled
                    />
                  </div>

                  <div className="dp-field">
                    <label className="dp-label" htmlFor="dp-title">
                      Professional Title
                    </label>
                    <input
                      id="dp-title"
                      type="text"
                      className="dp-input"
                      value={form.professionalTitle}
                      onChange={updateFormField('professionalTitle')}
                      disabled={!isEditable || saving}
                      placeholder="e.g., Consultant Cardiologist"
                      maxLength={80}
                    />
                    {fieldErrors.professionalTitle && (
                      <span className="dp-field-error">{fieldErrors.professionalTitle}</span>
                    )}
                  </div>

                  <div className="dp-field">
                    <label className="dp-label" htmlFor="dp-exp">
                      Years of Experience *
                    </label>
                    <input
                      id="dp-exp"
                      type="number"
                      min={0}
                      max={80}
                      step={1}
                      className="dp-input"
                      value={form.yearsOfExperience}
                      onChange={updateFormField('yearsOfExperience')}
                      disabled={!isEditable || saving}
                      required
                    />
                    {fieldErrors.yearsOfExperience && (
                      <span className="dp-field-error">{fieldErrors.yearsOfExperience}</span>
                    )}
                  </div>

                  <div className="dp-field dp-field-full">
                    <label className="dp-label" htmlFor="dp-bio">
                      Biography
                    </label>
                    <textarea
                      id="dp-bio"
                      className="dp-textarea"
                      value={form.biography}
                      onChange={updateFormField('biography')}
                      disabled={!isEditable || saving}
                      placeholder="Share your clinical background, areas of focus, and patient care philosophy..."
                      maxLength={5000}
                    />
                    <span className="dp-field-hint">
                      {form.biography.length} / 5000 characters
                    </span>
                    {fieldErrors.biography && (
                      <span className="dp-field-error">{fieldErrors.biography}</span>
                    )}
                  </div>
                </div>

                <div className="dp-section-divider">
                  Medical Registration Details (Verified Identity)
                </div>

                <div className="dp-form-grid">
                  <div className="dp-field">
                    <label className="dp-label" htmlFor="dp-reg-num">
                      Registration Number <span className="dp-readonly-tag">Read-only</span>
                    </label>
                    <input
                      id="dp-reg-num"
                      type="text"
                      className="dp-input"
                      value={profile?.medicalRegistrationNumber || ''}
                      readOnly
                      disabled
                    />
                  </div>

                  <div className="dp-field">
                    <label className="dp-label" htmlFor="dp-reg-state">
                      Registration State <span className="dp-readonly-tag">Read-only</span>
                    </label>
                    <input
                      id="dp-reg-state"
                      type="text"
                      className="dp-input"
                      value={profile?.registrationState || ''}
                      readOnly
                      disabled
                    />
                  </div>

                  <div className="dp-field dp-field-full">
                    <label className="dp-label" htmlFor="dp-reg-council">
                      Registration Council <span className="dp-readonly-tag">Read-only</span>
                    </label>
                    <input
                      id="dp-reg-council"
                      type="text"
                      className="dp-input"
                      value={profile?.registrationCouncil || ''}
                      readOnly
                      disabled
                    />
                  </div>
                </div>

                {isEditable && (
                  <div className="dp-form-actions">
                    <button type="submit" className="btn btn-primary" disabled={saving}>
                      {saving ? <Loader2 size={16} className="dp-spin" /> : <Save size={16} />}
                      {saving ? 'Saving...' : 'Save Changes'}
                    </button>
                  </div>
                )}
              </form>
            </section>

            {/* Specialties */}
            <section className="dp-card">
              <div className="dp-card-header">
                <div>
                  <h2 className="dp-card-title">
                    <Award size={18} /> Specialties
                  </h2>
                  <p className="dp-card-desc">
                    At least one active specialty is required before submitting your application.
                  </p>
                </div>
              </div>

              {specialtyMsg && (
                <div
                  className={`dp-alert ${
                    specialtyMsg.type === 'success' ? 'dp-alert-success' : 'dp-alert-error'
                  }`}
                >
                  {specialtyMsg.type === 'success' ? (
                    <CheckCircle2 size={16} />
                  ) : (
                    <AlertCircle size={16} />
                  )}
                  <span>{specialtyMsg.text}</span>
                </div>
              )}

              {specialties.length === 0 ? (
                <div className="dp-empty">No specialties added yet.</div>
              ) : (
                <div className="dp-list">
                  {specialties.map((spec) => (
                    <div key={spec.id} className="dp-item-row">
                      <div className="dp-item-main">
                        <div className="dp-item-title">
                          <span>{spec.specialtyName || `Specialty #${spec.id}`}</span>
                          {spec.isPrimary && (
                            <span className="dp-badge dp-badge-primary">Primary</span>
                          )}
                        </div>
                        <div className="dp-item-meta">
                          <span>ID: #{spec.id}</span>
                          {spec.specialtyCode && <span>Code: {spec.specialtyCode}</span>}
                        </div>
                      </div>
                      {isEditable && (
                        <div className="dp-item-actions">
                          {!spec.isPrimary && (
                            <button
                              type="button"
                              className="dp-btn-icon"
                              onClick={() => handleSetPrimarySpecialty(spec.id)}
                              disabled={saving}
                              title="Mark as primary specialty"
                            >
                              <Star size={13} /> Set Primary
                            </button>
                          )}
                          <button
                            type="button"
                            className="dp-btn-icon danger"
                            onClick={() => handleRemoveSpecialty(spec.id)}
                            disabled={saving}
                            title="Remove specialty"
                          >
                            <Trash2 size={13} /> Remove
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {isEditable && (() => {
                const selectedIds = new Set(specialties.map((s) => Number(s.id)));
                const query = specialtySearch.trim().toLowerCase();
                const filteredOptions = availableSpecialties.filter(
                  (opt) =>
                    !selectedIds.has(Number(opt.id)) &&
                    (!query ||
                      opt.specialtyName.toLowerCase().includes(query) ||
                      opt.specialtyCode?.toLowerCase().includes(query))
                );

                return (
                  <div className="dp-inline-add">
                    <div className="dp-field" style={{ flex: '1 1 200px' }}>
                      <label className="dp-label" htmlFor="dp-spec-search">
                        Filter Specialties
                      </label>
                      <input
                        id="dp-spec-search"
                        type="text"
                        className="dp-input"
                        placeholder="Search (e.g., Cardiology)..."
                        value={specialtySearch}
                        onChange={(e) => {
                          setSpecialtySearch(e.target.value);
                          setSelectedSpecialtyId('');
                        }}
                        disabled={saving}
                      />
                    </div>
                    <div className="dp-field" style={{ flex: '1 1 220px' }}>
                      <label className="dp-label" htmlFor="dp-spec-select">
                        Select Specialty
                      </label>
                      <select
                        id="dp-spec-select"
                        className="dp-select"
                        value={selectedSpecialtyId}
                        onChange={(e) => setSelectedSpecialtyId(e.target.value)}
                        disabled={saving || filteredOptions.length === 0}
                      >
                        <option value="">
                          {filteredOptions.length === 0
                            ? availableSpecialties.length === 0
                              ? 'No specialties available'
                              : 'No matching specialties'
                            : 'Choose a specialty...'}
                        </option>
                        {filteredOptions.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.specialtyName}
                          </option>
                        ))}
                      </select>
                    </div>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={handleAddSpecialty}
                      disabled={saving || !selectedSpecialtyId}
                    >
                      <Plus size={15} /> Add Specialty
                    </button>
                  </div>
                );
              })()}
            </section>

            {/* Qualifications */}
            <section className="dp-card">
              <div className="dp-card-header">
                <div>
                  <h2 className="dp-card-title">
                    <GraduationCap size={18} /> Qualifications
                  </h2>
                  <p className="dp-card-desc">
                    List your medical degrees and institutions. At least one qualification is required for submission.
                  </p>
                </div>
                {isEditable && !showQualForm && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      setQualMsg(null);
                      setShowQualForm(true);
                    }}
                    disabled={saving}
                  >
                    <Plus size={14} /> Add Qualification
                  </button>
                )}
              </div>

              {qualMsg && (
                <div
                  className={`dp-alert ${
                    qualMsg.type === 'success' ? 'dp-alert-success' : 'dp-alert-error'
                  }`}
                >
                  {qualMsg.type === 'success' ? (
                    <CheckCircle2 size={16} />
                  ) : (
                    <AlertCircle size={16} />
                  )}
                  <span>{qualMsg.text}</span>
                </div>
              )}

              {qualifications.length === 0 ? (
                <div className="dp-empty">No qualifications added yet.</div>
              ) : (
                <div className="dp-list">
                  {qualifications.map((q, idx) => (
                    <div key={q.id ?? `q-${idx}`} className="dp-item-row">
                      <div className="dp-item-main">
                        <div className="dp-item-title">{q.qualificationName}</div>
                        <div className="dp-item-meta">
                          <span>{q.institutionName}</span>
                          {q.universityName && <span>{q.universityName}</span>}
                          {q.graduationYear && <span>Graduated {q.graduationYear}</span>}
                          {q.country && <span>{q.country}</span>}
                        </div>
                      </div>
                      {isEditable && (
                        <div className="dp-item-actions">
                          <button
                            type="button"
                            className="dp-btn-icon danger"
                            onClick={() => handleRemoveQualification(idx)}
                            disabled={saving}
                          >
                            <Trash2 size={13} /> Remove
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {isEditable && showQualForm && (
                <form className="dp-qual-form" onSubmit={handleAddQualification}>
                  <div className="dp-form-grid">
                    <div className="dp-field">
                      <label className="dp-label" htmlFor="q-name">
                        Qualification Name *
                      </label>
                      <input
                        id="q-name"
                        type="text"
                        className="dp-input"
                        placeholder="e.g., MBBS, MD Medicine"
                        value={qualDraft.qualificationName}
                        onChange={(e) =>
                          setQualDraft((p) => ({ ...p, qualificationName: e.target.value }))
                        }
                        maxLength={150}
                        required
                      />
                    </div>
                    <div className="dp-field">
                      <label className="dp-label" htmlFor="q-inst">
                        Institution Name *
                      </label>
                      <input
                        id="q-inst"
                        type="text"
                        className="dp-input"
                        placeholder="e.g., Grant Medical College"
                        value={qualDraft.institutionName}
                        onChange={(e) =>
                          setQualDraft((p) => ({ ...p, institutionName: e.target.value }))
                        }
                        maxLength={200}
                        required
                      />
                    </div>
                    <div className="dp-field">
                      <label className="dp-label" htmlFor="q-univ">
                        University Name
                      </label>
                      <input
                        id="q-univ"
                        type="text"
                        className="dp-input"
                        placeholder="Optional"
                        value={qualDraft.universityName}
                        onChange={(e) =>
                          setQualDraft((p) => ({ ...p, universityName: e.target.value }))
                        }
                        maxLength={200}
                      />
                    </div>
                    <div className="dp-field">
                      <label className="dp-label" htmlFor="q-year">
                        Graduation Year
                      </label>
                      <input
                        id="q-year"
                        type="number"
                        min={1950}
                        max={new Date().getUTCFullYear()}
                        className="dp-input"
                        placeholder="e.g., 2018"
                        value={qualDraft.graduationYear}
                        onChange={(e) =>
                          setQualDraft((p) => ({ ...p, graduationYear: e.target.value }))
                        }
                      />
                    </div>
                    <div className="dp-field">
                      <label className="dp-label" htmlFor="q-country">
                        Country
                      </label>
                      <input
                        id="q-country"
                        type="text"
                        className="dp-input"
                        placeholder="India"
                        value={qualDraft.country}
                        onChange={(e) =>
                          setQualDraft((p) => ({ ...p, country: e.target.value }))
                        }
                        maxLength={100}
                      />
                    </div>
                  </div>
                  <div className="dp-form-actions" style={{ marginTop: 12 }}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => {
                        setShowQualForm(false);
                        setQualDraft(emptyQualDraft());
                      }}
                    >
                      Cancel
                    </button>
                    <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
                      {saving ? <Loader2 size={14} className="dp-spin" /> : <Plus size={14} />}
                      Save Qualification
                    </button>
                  </div>
                </form>
              )}
            </section>

            {/* Verification Documents */}
            <section className="dp-card">
              <div className="dp-card-header">
                <div>
                  <h2 className="dp-card-title">
                    <FileText size={18} /> Verification Documents
                  </h2>
                  <p className="dp-card-desc">
                    Upload PDF, JPEG, or PNG files (max 5 MB each). Files are stored privately and accessed only through authenticated endpoints.
                  </p>
                </div>
                {!isEditable && (
                  <span className="dp-readonly-tag">
                    <Lock size={10} style={{ display: 'inline', marginRight: 3 }} /> Upload Locked
                  </span>
                )}
              </div>

              {uploadSuccess && (
                <div className="dp-alert dp-alert-success">
                  <CheckCircle2 size={16} />
                  <span>{uploadSuccess}</span>
                </div>
              )}
              {uploadError && (
                <div className="dp-alert dp-alert-error">
                  <AlertCircle size={16} />
                  <span>{uploadError}</span>
                </div>
              )}

              {documents.length === 0 ? (
                <div className="dp-empty">
                  No verification documents uploaded yet. Medical registration certificate and degree certificate are required for submission.
                </div>
              ) : (
                <div className="dp-list">
                  {documents.map((doc) => (
                    <div key={doc.id} className="dp-item-row">
                      <div className="dp-item-main">
                        <div className="dp-item-title">
                          <span>{doc.originalFileName}</span>
                          <span className="dp-badge dp-badge-draft">
                            {doc.verificationStatus || 'PENDING'}
                          </span>
                        </div>
                        <div className="dp-item-meta">
                          <span>{DOC_TYPE_LABELS[doc.documentType] || doc.documentType}</span>
                          {doc.documentLabel && <span>Label: {doc.documentLabel}</span>}
                          <span>{formatBytes(doc.fileSizeBytes)}</span>
                          <span>Uploaded: {formatDateTime(doc.uploadedAt)}</span>
                        </div>
                      </div>
                      <div className="dp-item-actions">
                        <button
                          type="button"
                          className="dp-btn-icon"
                          onClick={() => handleOpenDocument(doc, 'view')}
                          disabled={activeDocId === doc.id}
                        >
                          {activeDocId === doc.id ? (
                            <Loader2 size={13} className="dp-spin" />
                          ) : (
                            <Eye size={13} />
                          )}
                          View
                        </button>
                        <button
                          type="button"
                          className="dp-btn-icon"
                          onClick={() => handleOpenDocument(doc, 'download')}
                          disabled={activeDocId === doc.id}
                        >
                          <Download size={13} /> Download
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {isEditable && (
                <form className="dp-upload-box" onSubmit={handleUploadDocument}>
                  <div className="dp-form-grid">
                    <div className="dp-field">
                      <label className="dp-label" htmlFor="dp-doc-type">
                        Document Category *
                      </label>
                      <select
                        id="dp-doc-type"
                        className="dp-select"
                        value={docType}
                        onChange={(e) => setDocType(e.target.value)}
                        disabled={uploading}
                      >
                        {DOCUMENT_TYPES.map((dt) => (
                          <option key={dt.value} value={dt.value}>
                            {dt.label} {dt.required ? '(Required)' : '(Optional)'}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="dp-field">
                      <label className="dp-label" htmlFor="dp-doc-label">
                        Document Label (Optional)
                      </label>
                      <input
                        id="dp-doc-label"
                        type="text"
                        className="dp-input"
                        placeholder="e.g., MMC Renewal 2026"
                        value={docLabel}
                        onChange={(e) => setDocLabel(e.target.value)}
                        disabled={uploading}
                        maxLength={150}
                      />
                    </div>
                    <div className="dp-field dp-field-full">
                      <label className="dp-label" htmlFor="dp-doc-file">
                        Select File (PDF, JPEG, or PNG — max 5 MB) *
                      </label>
                      <input
                        id="dp-doc-file"
                        ref={fileInputRef}
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                        className="dp-file-input"
                        onChange={handleFileChange}
                        disabled={uploading}
                      />
                      {selectedFile && (
                        <span className="dp-field-hint">
                          Selected: {selectedFile.name} ({formatBytes(selectedFile.size)})
                        </span>
                      )}
                    </div>
                  </div>

                  {uploading && (
                    <div>
                      <div className="dp-progress-wrap">
                        <div
                          className="dp-progress-bar"
                          style={{ width: `${uploadProgress}%` }}
                        />
                      </div>
                      <span className="dp-field-hint">Uploading... {uploadProgress}%</span>
                    </div>
                  )}

                  <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <button
                      type="submit"
                      className="btn btn-primary btn-sm"
                      disabled={uploading || !selectedFile}
                    >
                      {uploading ? (
                        <Loader2 size={14} className="dp-spin" />
                      ) : (
                        <UploadCloud size={14} />
                      )}
                      {uploading ? 'Uploading...' : 'Upload Document'}
                    </button>
                  </div>
                </form>
              )}
            </section>
          </div>

          {/* Right sticky column */}
          <aside className="dp-side">
            {/* Completion Checklist */}
            <section className="dp-card dp-card-compact">
              <div className="dp-completion-head">
                <h2 className="dp-card-title" style={{ fontSize: 'var(--text-base)' }}>
                  Application Readiness
                </h2>
                <span className="dp-completion-pct">{completionPct}%</span>
              </div>
              <div className="dp-progress-wrap">
                <div
                  className={`dp-progress-bar ${
                    completionPct === 100 ? 'dp-progress-bar-success' : ''
                  }`}
                  style={{ width: `${completionPct}%` }}
                />
              </div>
              <p className="dp-card-desc">
                {completedChecks} of {checklist.length} required items complete
              </p>

              <ul className="dp-checklist">
                {checklist.map((item) => (
                  <li
                    key={item.key}
                    className={`dp-check-item ${item.done ? 'done' : ''}`}
                  >
                    {item.done ? (
                      <CheckCircle2 size={16} className="dp-check-icon done" />
                    ) : (
                      <Circle size={16} className="dp-check-icon missing" />
                    )}
                    <span>{item.label}</span>
                  </li>
                ))}
              </ul>

              {isEditable && (
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ width: '100%' }}
                  onClick={() => {
                    setSubmitError(null);
                    setSubmitMissing([]);
                    setShowSubmitModal(true);
                  }}
                  disabled={submitting || saving || uploading}
                >
                  <Send size={15} /> Submit Application
                </button>
              )}
            </section>

            {/* Verification History */}
            <section className="dp-card dp-card-compact">
              <div className="dp-card-header" style={{ marginBottom: 14, paddingBottom: 10 }}>
                <h2 className="dp-card-title" style={{ fontSize: 'var(--text-base)' }}>
                  <History size={16} /> Verification History
                </h2>
              </div>

              {history.length === 0 ? (
                <p className="dp-card-desc">
                  No review events yet. History entries will appear here once you submit your application.
                </p>
              ) : (
                <div className="dp-timeline">
                  {history.map((h) => (
                    <div key={h.id} className="dp-timeline-item">
                      <div className="dp-timeline-head">
                        <span>{h.actionType}</span>
                        <span className="dp-field-hint">v{h.submissionVersion}</span>
                      </div>
                      <div className="dp-timeline-meta">
                        {h.fromStatus} → {h.toStatus} · {h.actorType}
                      </div>
                      <div className="dp-timeline-meta">
                        {formatDateTime(h.createdAt)}
                      </div>
                      {h.messageToDoctor && (
                        <div className="dp-timeline-note">{h.messageToDoctor}</div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </aside>
        </div>
      </div>

      {/* Confirmation Modal */}
      {showSubmitModal && (
        <div
          className="dp-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="dp-submit-modal-title"
        >
          <div className="dp-modal">
            <h3 id="dp-submit-modal-title">Submit Application for Review?</h3>
            <p>
              Once submitted, your profile and verification documents will be locked while our team reviews your medical credentials. The server will verify all required items before accepting the submission.
            </p>
            <div className="dp-modal-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setShowSubmitModal(false)}
                disabled={submitting}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleConfirmSubmit}
                disabled={submitting}
              >
                {submitting ? <Loader2 size={15} className="dp-spin" /> : <Send size={15} />}
                {submitting ? 'Submitting...' : 'Confirm & Submit'}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
