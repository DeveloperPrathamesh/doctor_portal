'use client';
import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Search,
  RefreshCw,
  AlertCircle,
  Loader2,
  Stethoscope,
  Eye,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { apiRequest } from '../../lib/apiClient';

const STATUS_TABS = [
  { key: 'PENDING_REVIEW', label: 'Pending Review' },
  { key: 'APPROVED', label: 'Approved' },
  { key: 'REJECTED', label: 'Rejected' },
  { key: 'ALL', label: 'All Doctors' },
];

const STATUS_LABELS = {
  DRAFT: 'Draft',
  PENDING_REVIEW: 'Pending Review',
  NEEDS_INFORMATION: 'Needs Info',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
  SUSPENDED: 'Suspended',
};

const formatDate = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export default function AdminDoctorsPage() {
  const [status, setStatus] = useState('PENDING_REVIEW');
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Debounce search typing
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchQuery(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchDoctors = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '10',
        status,
      });
      if (searchQuery) {
        params.set('search', searchQuery);
      }

      const res = await apiRequest(`/admin/doctors?${params.toString()}`);
      setItems(Array.isArray(res?.data?.items) ? res.data.items : []);
      setPagination(
        res?.data?.pagination || { page: 1, limit: 10, total: 0, totalPages: 0 }
      );
    } catch (err) {
      setError(err?.message || 'Unable to load doctor applications.');
    } finally {
      setLoading(false);
    }
  }, [page, status, searchQuery]);

  useEffect(() => {
    fetchDoctors();
  }, [fetchDoctors]);

  const handleStatusChange = (nextStatus) => {
    setStatus(nextStatus);
    setPage(1);
  };

  return (
    <div className="admin-doctors-page">
      {/* Header */}
      <div className="admin-page-header">
        <div>
          <h1>Doctor Verification</h1>
          <p>Review medical registration credentials and manage doctor application approvals.</p>
        </div>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={fetchDoctors}
          disabled={loading}
        >
          {loading ? <Loader2 size={14} className="spin" /> : <RefreshCw size={14} />}
          Refresh
        </button>
      </div>

      {/* Filters & Search Toolbar */}
      <div className="admin-toolbar">
        <div className="admin-status-tabs" role="tablist">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={status === tab.key}
              className={`admin-status-tab ${status === tab.key ? 'active' : ''}`}
              onClick={() => handleStatusChange(tab.key)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="admin-search-wrap">
          <Search size={16} className="admin-search-icon" />
          <input
            type="text"
            className="admin-search-input"
            placeholder="Search name, email, phone, or reg. number..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            aria-label="Search doctor applications"
          />
        </div>
      </div>

      {/* Error State */}
      {error && (
        <div className="admin-error-banner" role="alert">
          <div className="admin-error-content">
            <AlertCircle size={20} style={{ flexShrink: 0 }} />
            <div>
              <strong>Could not load applications</strong>
              <p>{error}</p>
            </div>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={fetchDoctors}>
            <RefreshCw size={14} /> Retry
          </button>
        </div>
      )}

      {/* List Card */}
      <div className="admin-table-card">
        {loading ? (
          <div className="admin-loading-panel" style={{ border: 'none', minHeight: '240px' }}>
            <Loader2 size={26} className="spin" style={{ color: 'var(--primary)' }} />
            <span>Loading doctor applications...</span>
          </div>
        ) : items.length === 0 ? (
          <div className="admin-empty-box" style={{ margin: '24px' }}>
            <Stethoscope size={28} style={{ color: 'var(--text-tertiary)' }} />
            <strong>No doctor applications found</strong>
            <p>
              {searchQuery
                ? 'Try clearing your search or switching status filters.'
                : status === 'PENDING_REVIEW'
                  ? 'There are currently no doctor applications waiting for review.'
                  : 'No doctor records match the selected status filter.'}
            </p>
          </div>
        ) : (
          <>
            <div className="admin-table-scroll">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Doctor</th>
                    <th>Contact</th>
                    <th>Registration</th>
                    <th>Specialties</th>
                    <th>Exp.</th>
                    <th>Status</th>
                    <th>Applied</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((doc) => (
                    <tr key={doc.doctorProfileId}>
                      <td>
                        <strong className="admin-cell-primary">{doc.fullName}</strong>
                        <span className="admin-cell-sub">Profile #{doc.doctorProfileId}</span>
                      </td>
                      <td>
                        <span className="admin-cell-primary">{doc.phoneNumber}</span>
                        <span className="admin-cell-sub">{doc.email || 'No email'}</span>
                      </td>
                      <td>
                        <span className="admin-cell-primary">{doc.medicalRegistrationNumber}</span>
                        <span className="admin-cell-sub">
                          {doc.registrationCouncil} • {doc.registrationState}
                        </span>
                      </td>
                      <td>
                        {doc.specialties?.length > 0 ? (
                          <div className="admin-chip-group">
                            {doc.specialties.slice(0, 2).map((s) => (
                              <span key={s.id} className="admin-mini-chip">
                                {s.specialtyName}
                              </span>
                            ))}
                            {doc.specialties.length > 2 && (
                              <span className="admin-mini-chip">
                                +{doc.specialties.length - 2}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="admin-cell-sub">None added</span>
                        )}
                      </td>
                      <td>{doc.yearsOfExperience} yrs</td>
                      <td>
                        <span
                          className={`admin-badge status-${doc.profileStatus.toLowerCase()}`}
                        >
                          {STATUS_LABELS[doc.profileStatus] || doc.profileStatus}
                        </span>
                      </td>
                      <td>{formatDate(doc.createdAt)}</td>
                      <td>
                        <Link
                          href={`/admin/doctors/${doc.doctorProfileId}`}
                          className="btn btn-secondary btn-sm"
                        >
                          <Eye size={14} /> View
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination Footer */}
            <div className="admin-pagination">
              <span className="admin-pagination-info">
                Showing {items.length} of {pagination.total} doctor
                {pagination.total !== 1 ? 's' : ''}
              </span>
              <div className="admin-pagination-btns">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={pagination.page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft size={14} /> Previous
                </button>
                <span className="admin-page-num">
                  Page {pagination.page} of {Math.max(1, pagination.totalPages)}
                </span>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next <ChevronRight size={14} />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
