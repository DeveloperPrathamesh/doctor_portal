'use client';
import { useState, useEffect, useCallback } from 'react';
import { use } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  User,
  Award,
  Stethoscope,
  GraduationCap,
  FileText,
  History,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Loader2,
  RefreshCw,
  ShieldAlert,
  Eye,
  Download,
} from 'lucide-react';
import { apiRequest, apiDownload } from '../../../lib/apiClient';

const STATUS_LABELS = {
  DRAFT: 'Draft',
  PENDING_REVIEW: 'Pending Review',
  NEEDS_INFORMATION: 'Needs Info',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
  SUSPENDED: 'Suspended',
};

const formatDateTime = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const formatBytes = (bytes) => {
  const n = Number(bytes || 0);
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
};

export default function AdminDoctorDetailPage({ params }) {
  const { doctorId } = use(params);

  const [doctor, setDoctor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [actionSuccess, setActionSuccess] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [activeDocId, setActiveDocId] = useState(null);

  const handleOpenDocument = async (doc, mode) => {
    if (activeDocId) return;
    setActiveDocId(doc.id);
    setActionError(null);
    try {
      const { blob, filename } = await apiDownload(
        `/admin/doctors/${doctorId}/documents/${doc.id}`
      );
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
      setActionError(err?.message || 'Unable to open document.');
    } finally {
      setActiveDocId(null);
    }
  };

  const [showApproveModal, setShowApproveModal] = useState(false);
  const [approveNotes, setApproveNotes] = useState('');
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectValidationError, setRejectValidationError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const fetchDetail = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest(`/admin/doctors/${doctorId}`);
      setDoctor(res?.data?.doctor || null);
    } catch (err) {
      setError(err?.message || 'Unable to load doctor application details.');
    } finally {
      setLoading(false);
    }
  }, [doctorId]);

  useEffect(() => {
    fetchDetail();
  }, [fetchDetail]);

  const handleApprove = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setActionError(null);
    setActionSuccess(null);

    try {
      await apiRequest(`/admin/doctors/${doctorId}/approve`, {
        method: 'POST',
        body: {
          reviewNotes: approveNotes.trim() || null,
        },
      });
      setShowApproveModal(false);
      setApproveNotes('');
      setActionSuccess('Doctor application has been approved successfully.');
      await fetchDetail();
    } catch (err) {
      setShowApproveModal(false);
      setActionError(err?.message || 'Unable to approve this application.');
      if (err?.code === 'INVALID_STATUS_TRANSITION') {
        await fetchDetail();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleReject = async (e) => {
    e.preventDefault();
    if (submitting) return;

    const trimmed = rejectReason.trim();
    if (trimmed.length < 5) {
      setRejectValidationError('Rejection reason must be at least 5 characters.');
      return;
    }
    if (trimmed.length > 1000) {
      setRejectValidationError('Rejection reason must not exceed 1000 characters.');
      return;
    }

    setRejectValidationError(null);
    setSubmitting(true);
    setActionError(null);
    setActionSuccess(null);

    try {
      await apiRequest(`/admin/doctors/${doctorId}/reject`, {
        method: 'POST',
        body: { reason: trimmed },
      });
      setShowRejectModal(false);
      setRejectReason('');
      setActionSuccess('Doctor application has been rejected.');
      await fetchDetail();
    } catch (err) {
      setShowRejectModal(false);
      setActionError(err?.message || 'Unable to reject this application.');
      if (err?.code === 'INVALID_STATUS_TRANSITION') {
        await fetchDetail();
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="admin-loading-panel">
        <Loader2 size={28} className="spin" style={{ color: 'var(--primary)' }} />
        <span>Loading doctor application...</span>
      </div>
    );
  }

  if (error || !doctor) {
    return (
      <div>
        <Link href="/admin/doctors" className="admin-back-link">
          <ArrowLeft size={16} /> Back to Doctor Verification
        </Link>
        <div className="admin-error-banner" role="alert">
          <div className="admin-error-content">
            <AlertCircle size={20} style={{ flexShrink: 0 }} />
            <div>
              <strong>Could not load application</strong>
              <p>{error || 'Doctor profile not found.'}</p>
            </div>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={fetchDetail}>
            <RefreshCw size={14} /> Retry
          </button>
        </div>
      </div>
    );
  }

  const isPendingReview = doctor.profile?.profileStatus === 'PENDING_REVIEW';

  return (
    <div className="admin-detail-page">
      <Link href="/admin/doctors" className="admin-back-link">
        <ArrowLeft size={16} /> Back to Doctor Verification
      </Link>

      {/* Detail Header */}
      <div className="admin-detail-header">
        <div>
          <div className="admin-detail-title-row">
            <h1>{doctor.account?.fullName}</h1>
            <span
              className={`admin-badge status-${doctor.profile?.profileStatus?.toLowerCase()}`}
            >
              {STATUS_LABELS[doctor.profile?.profileStatus] || doctor.profile?.profileStatus}
            </span>
          </div>
          <p>
            Profile #{doctor.doctorProfileId} • Registered {formatDateTime(doctor.profile?.createdAt)}
          </p>
        </div>

        <div className="admin-detail-actions">
          {isPendingReview ? (
            <>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setRejectValidationError(null);
                  setShowRejectModal(true);
                }}
                disabled={submitting}
                style={{ color: 'var(--emergency)', borderColor: 'rgba(239,68,68,0.35)' }}
              >
                <XCircle size={16} /> Reject Application
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setShowApproveModal(true)}
                disabled={submitting}
              >
                <CheckCircle2 size={16} /> Approve Application
              </button>
            </>
          ) : (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={fetchDetail}
            >
              <RefreshCw size={14} /> Refresh
            </button>
          )}
        </div>
      </div>

      {/* Feedback Banners */}
      {actionSuccess && (
        <div className="admin-success-banner" role="status">
          <CheckCircle2 size={18} />
          <span>{actionSuccess}</span>
        </div>
      )}

      {actionError && (
        <div className="admin-error-banner" role="alert">
          <div className="admin-error-content">
            <AlertCircle size={18} style={{ flexShrink: 0 }} />
            <span>{actionError}</span>
          </div>
        </div>
      )}

      {!isPendingReview && (
        <div className="admin-info-banner">
          <ShieldAlert size={18} style={{ flexShrink: 0 }} />
          <span>
            This application is currently{' '}
            <strong>{STATUS_LABELS[doctor.profile?.profileStatus] || doctor.profile?.profileStatus}</strong>{' '}
            and is not awaiting review. Approval and rejection actions are unavailable.
          </span>
        </div>
      )}

      {/* Main Detail Grid */}
      <div className="admin-detail-grid">
        {/* Account Information */}
        <section className="admin-panel">
          <div className="admin-panel-header">
            <User size={18} style={{ color: 'var(--primary)' }} />
            <h3>Account Information</h3>
          </div>
          <div className="admin-kv-list">
            <div className="admin-kv-row">
              <span>Full Name</span>
              <strong>{doctor.account?.fullName || '—'}</strong>
            </div>
            <div className="admin-kv-row">
              <span>Email</span>
              <strong>{doctor.account?.email || 'Not provided'}</strong>
            </div>
            <div className="admin-kv-row">
              <span>Phone Number</span>
              <strong>{doctor.account?.phoneNumber || '—'}</strong>
            </div>
            <div className="admin-kv-row">
              <span>Account Status</span>
              <strong>{doctor.account?.accountStatus || '—'}</strong>
            </div>
          </div>
        </section>

        {/* Medical Registration */}
        <section className="admin-panel">
          <div className="admin-panel-header">
            <Award size={18} style={{ color: '#0EA5E9' }} />
            <h3>Medical Registration</h3>
          </div>
          <div className="admin-kv-list">
            <div className="admin-kv-row">
              <span>Registration Number</span>
              <strong>{doctor.profile?.medicalRegistrationNumber || '—'}</strong>
            </div>
            <div className="admin-kv-row">
              <span>Registration Council</span>
              <strong>{doctor.profile?.registrationCouncil || '—'}</strong>
            </div>
            <div className="admin-kv-row">
              <span>Registration State</span>
              <strong>{doctor.profile?.registrationState || '—'}</strong>
            </div>
            <div className="admin-kv-row">
              <span>Professional Title</span>
              <strong>{doctor.profile?.professionalTitle || '—'}</strong>
            </div>
            <div className="admin-kv-row">
              <span>Years of Experience</span>
              <strong>{doctor.profile?.yearsOfExperience ?? 0} years</strong>
            </div>
          </div>
          {doctor.profile?.biography && (
            <div className="admin-bio-block">
              <span>Biography</span>
              <p>{doctor.profile.biography}</p>
            </div>
          )}
        </section>

        {/* Specialties */}
        <section className="admin-panel">
          <div className="admin-panel-header">
            <Stethoscope size={18} style={{ color: '#10B981' }} />
            <h3>Specialties</h3>
          </div>
          {doctor.specialties?.length > 0 ? (
            <div className="admin-chip-group">
              {doctor.specialties.map((s) => (
                <span key={s.id} className="admin-mini-chip">
                  {s.specialtyName}
                  {s.isPrimary ? ' (Primary)' : ''}
                </span>
              ))}
            </div>
          ) : (
            <div className="admin-empty-box">
              <p>No specialties have been added to this profile yet.</p>
            </div>
          )}
        </section>

        {/* Qualifications */}
        <section className="admin-panel">
          <div className="admin-panel-header">
            <GraduationCap size={18} style={{ color: '#8B5CF6' }} />
            <h3>Qualifications</h3>
          </div>
          {doctor.qualifications?.length > 0 ? (
            <div className="admin-list-stack">
              {doctor.qualifications.map((q) => (
                <div key={q.id} className="admin-sub-card">
                  <strong>{q.qualificationName}</strong>
                  <span>{q.institutionName}</span>
                  <small>
                    {[
                      q.universityName,
                      q.country,
                      q.graduationYear ? `Class of ${q.graduationYear}` : null,
                    ]
                      .filter(Boolean)
                      .join(' • ') || 'No additional details'}
                  </small>
                </div>
              ))}
            </div>
          ) : (
            <div className="admin-empty-box">
              <p>No qualifications have been added to this profile yet.</p>
            </div>
          )}
        </section>
      </div>

      {/* Verification Documents */}
      <section className="admin-panel" style={{ marginTop: 'var(--space-lg)' }}>
        <div className="admin-panel-header">
          <FileText size={18} style={{ color: '#F59E0B' }} />
          <h3>Verification Documents</h3>
        </div>

        {doctor.verificationDocuments?.length > 0 ? (
          <div className="admin-table-scroll">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Document Type</th>
                  <th>Filename</th>
                  <th>MIME Type</th>
                  <th>Size</th>
                  <th>Uploaded</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {doctor.verificationDocuments.map((doc) => (
                  <tr key={doc.id}>
                    <td>
                      <strong className="admin-cell-primary">{doc.documentType}</strong>
                      {doc.documentLabel && (
                        <span className="admin-cell-sub">{doc.documentLabel}</span>
                      )}
                    </td>
                    <td>{doc.originalFileName}</td>
                    <td>{doc.mimeType}</td>
                    <td>{formatBytes(doc.fileSizeBytes)}</td>
                    <td>{formatDateTime(doc.uploadedAt)}</td>
                    <td>
                      <span className="admin-mini-chip">{doc.verificationStatus}</span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleOpenDocument(doc, 'view')}
                          disabled={activeDocId === doc.id}
                        >
                          {activeDocId === doc.id ? (
                            <Loader2 size={13} className="spin" />
                          ) : (
                            <Eye size={13} />
                          )}{' '}
                          View
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleOpenDocument(doc, 'download')}
                          disabled={activeDocId === doc.id}
                        >
                          <Download size={13} /> Download
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="admin-empty-box">
            <p>No verification documents uploaded yet.</p>
          </div>
        )}
      </section>

      {/* Verification History */}
      <section className="admin-panel" style={{ marginTop: 'var(--space-lg)' }}>
        <div className="admin-panel-header">
          <History size={18} style={{ color: 'var(--primary)' }} />
          <h3>Verification History</h3>
        </div>
        {doctor.verificationHistory?.length > 0 ? (
          <ul className="admin-activity-list">
            {doctor.verificationHistory.map((h) => (
              <li key={h.id} className="admin-activity-item">
                <div className="admin-activity-dot" />
                <div className="admin-activity-body">
                  <strong>
                    {h.actionType} ({h.fromStatus || 'NEW'} → {h.toStatus})
                  </strong>
                  <span>
                    Actor: {h.actorType}
                    {h.changedByName ? ` — ${h.changedByName}` : ''}
                    {h.submissionVersion ? ` • Version ${h.submissionVersion}` : ''}
                  </span>
                  {h.messageToDoctor && (
                    <span className="admin-history-note">Notes: {h.messageToDoctor}</span>
                  )}
                </div>
                <span className="admin-activity-time">{formatDateTime(h.createdAt)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <div className="admin-empty-box">
            <p>No verification history recorded yet.</p>
          </div>
        )}
      </section>

      {/* Approve Modal */}
      {showApproveModal && (
        <div className="admin-modal-overlay" onClick={() => !submitting && setShowApproveModal(false)}>
          <div
            className="admin-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="approve-modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="approve-modal-title">Approve Doctor Application</h2>
            <p>
              Confirm approval for <strong>{doctor.account?.fullName}</strong> (
              {doctor.profile?.medicalRegistrationNumber}). Their status will change to{' '}
              <strong>APPROVED</strong>.
            </p>
            <form onSubmit={handleApprove}>
              <label htmlFor="approve-notes" className="admin-modal-label">
                Approval Notes (optional)
              </label>
              <textarea
                id="approve-notes"
                rows={3}
                maxLength={1000}
                className="auth-input"
                placeholder="Optional message to the doctor..."
                value={approveNotes}
                onChange={(e) => setApproveNotes(e.target.value)}
              />
              <div className="admin-modal-actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowApproveModal(false)}
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? (
                    <>
                      <Loader2 size={15} className="spin" /> Approving...
                    </>
                  ) : (
                    'Confirm Approval'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {showRejectModal && (
        <div className="admin-modal-overlay" onClick={() => !submitting && setShowRejectModal(false)}>
          <div
            className="admin-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="reject-modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="reject-modal-title">Reject Doctor Application</h2>
            <p>
              Provide a clear rejection reason for <strong>{doctor.account?.fullName}</strong>.
              This reason will be stored in the verification history.
            </p>
            <form onSubmit={handleReject}>
              <label htmlFor="reject-reason" className="admin-modal-label">
                Rejection Reason * (5–1000 characters)
              </label>
              <textarea
                id="reject-reason"
                rows={4}
                maxLength={1000}
                className={`auth-input ${rejectValidationError ? 'is-invalid' : ''}`}
                placeholder="Explain why the application is being rejected..."
                value={rejectReason}
                onChange={(e) => {
                  setRejectReason(e.target.value);
                  if (rejectValidationError) setRejectValidationError(null);
                }}
                required
              />
              {rejectValidationError && (
                <span className="auth-field-error" style={{ display: 'block', marginTop: '6px' }}>
                  {rejectValidationError}
                </span>
              )}
              <div className="admin-modal-actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowRejectModal(false)}
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  style={{ background: 'var(--emergency)' }}
                  disabled={submitting}
                >
                  {submitting ? (
                    <>
                      <Loader2 size={15} className="spin" /> Rejecting...
                    </>
                  ) : (
                    'Confirm Rejection'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
