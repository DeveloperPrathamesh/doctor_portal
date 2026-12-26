'use client';
import { useState } from 'react';
import Link from 'next/link';
import {
  Search, MapPin, SlidersHorizontal, Star, Video, Clock, X,
  Scale, Check, BadgeCheck, Calendar, IndianRupee, ArrowRight,
  Filter, Sparkles, Award
} from 'lucide-react';
import DoctorCard from '../components/DoctorCard';
import { doctors, specialties } from '../../data/mockData';

export default function DoctorsPage() {
  const [search, setSearch] = useState('');
  const [selectedSpecialty, setSelectedSpecialty] = useState('All');
  const [minRating, setMinRating] = useState(0);
  const [maxFee, setMaxFee] = useState(null);
  const [minExp, setMinExp] = useState(0);
  const [sortBy, setSortBy] = useState('rating');
  const [showFilters, setShowFilters] = useState(false);
  const [videoOnly, setVideoOnly] = useState(false);
  const [availableToday, setAvailableToday] = useState(false);
  const [compareList, setCompareList] = useState([]);
  const [showCompareModal, setShowCompareModal] = useState(false);

  const toggleCompare = (doctor) => {
    if (compareList.some(d => d.id === doctor.id)) {
      setCompareList(compareList.filter(d => d.id !== doctor.id));
    } else {
      if (compareList.length >= 3) {
        alert('You can compare up to 3 doctors simultaneously.');
        return;
      }
      setCompareList([...compareList, doctor]);
    }
  };

  const filteredDoctors = doctors
    .filter(d => {
      if (selectedSpecialty !== 'All' && d.specialty !== selectedSpecialty) return false;
      if (minRating > 0 && d.rating < minRating) return false;
      if (maxFee && d.fee > maxFee) return false;
      if (minExp > 0 && d.experience < minExp) return false;
      if (videoOnly && !d.videoConsult) return false;
      if (availableToday && !d.availableToday) return false;
      if (search &&
          !d.name.toLowerCase().includes(search.toLowerCase()) &&
          !d.specialty.toLowerCase().includes(search.toLowerCase()) &&
          !d.clinicAddress.toLowerCase().includes(search.toLowerCase()) &&
          !d.tags.some(t => t.toLowerCase().includes(search.toLowerCase()))) {
        return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'rating') return b.rating - a.rating;
      if (sortBy === 'experience') return b.experience - a.experience;
      if (sortBy === 'fee-low') return a.fee - b.fee;
      if (sortBy === 'fee-high') return b.fee - a.fee;
      if (sortBy === 'reviews') return b.totalReviews - a.totalReviews;
      return 0;
    });

  const activeFilterCount = [
    videoOnly,
    availableToday,
    selectedSpecialty !== 'All',
    minRating > 0,
    maxFee !== null,
    minExp > 0
  ].filter(Boolean).length;

  const resetAllFilters = () => {
    setSelectedSpecialty('All');
    setMinRating(0);
    setMaxFee(null);
    setMinExp(0);
    setVideoOnly(false);
    setAvailableToday(false);
    setSearch('');
  };

  return (
    <div className="doctors-page">
      <div className="container">
        {/* Page Header */}
        <div className="page-header animate-fade-in-up">
          <h1>Find Your <span className="text-gradient">Doctor</span></h1>
          <p>Search from verified specialists with 100% visit-verified reviews and transparent pricing</p>
        </div>

        {/* Search & Filters Main Bar */}
        <div className="search-filters-bar animate-fade-in-up stagger-2">
          <div className="search-bar">
            <div className="input-group">
              <Search size={18} className="input-icon" />
              <input
                className="input"
                type="text"
                placeholder="Search by doctor name, specialty, clinic, or condition..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                id="doctor-search"
              />
            </div>
          </div>

          <div className="filter-actions">
            <div className="sort-dropdown-wrap">
              <select
                className="sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                id="sort-select"
              >
                <option value="rating">⭐ Highest Rated</option>
                <option value="experience">🏥 Most Experienced</option>
                <option value="fee-low">💰 Fee: Low to High</option>
                <option value="fee-high">💰 Fee: High to Low</option>
                <option value="reviews">📝 Most Reviewed</option>
              </select>
            </div>

            <button
              className={`btn btn-secondary filter-toggle ${showFilters ? 'active' : ''}`}
              onClick={() => setShowFilters(!showFilters)}
              id="toggle-filters"
            >
              <SlidersHorizontal size={16} />
              Filters
              {activeFilterCount > 0 && <span className="filter-count">{activeFilterCount}</span>}
            </button>
          </div>
        </div>

        {/* Quick Filter Pill Rows */}
        <div className="quick-filter-rows animate-fade-in-up stagger-3">
          {/* Specialty Row */}
          <div className="filter-pill-row">
            <span className="filter-row-label">Specialty:</span>
            <div className="specialty-tags">
              <button
                className={`tag ${selectedSpecialty === 'All' ? 'active' : ''}`}
                onClick={() => setSelectedSpecialty('All')}
              >
                All Specialties
              </button>
              {[...new Set(doctors.map(d => d.specialty))].map(spec => (
                <button
                  key={spec}
                  className={`tag ${selectedSpecialty === spec ? 'active' : ''}`}
                  onClick={() => setSelectedSpecialty(spec)}
                >
                  {spec}
                </button>
              ))}
            </div>
          </div>

          {/* Rating Filter Row */}
          <div className="filter-pill-row">
            <span className="filter-row-label">Rating:</span>
            <div className="rating-tags">
              <button
                className={`tag rating-tag ${minRating === 0 ? 'active' : ''}`}
                onClick={() => setMinRating(0)}
              >
                All Ratings
              </button>
              <button
                className={`tag rating-tag ${minRating === 4.8 ? 'active' : ''}`}
                onClick={() => setMinRating(minRating === 4.8 ? 0 : 4.8)}
              >
                <Star size={13} fill="#FBBF24" color="#FBBF24" /> 4.8+ Top Rated
              </button>
              <button
                className={`tag rating-tag ${minRating === 4.5 ? 'active' : ''}`}
                onClick={() => setMinRating(minRating === 4.5 ? 0 : 4.5)}
              >
                <Star size={13} fill="#FBBF24" color="#FBBF24" /> 4.5+ Verified
              </button>
              <button
                className={`tag rating-tag ${videoOnly ? 'active' : ''}`}
                onClick={() => setVideoOnly(!videoOnly)}
              >
                <Video size={13} /> Video Consult
              </button>
              <button
                className={`tag rating-tag ${availableToday ? 'active' : ''}`}
                onClick={() => setAvailableToday(!availableToday)}
              >
                <Clock size={13} /> Available Today
              </button>
            </div>
          </div>
        </div>

        {/* Expanded Drawer Filters */}
        {showFilters && (
          <div className="filters-panel glass-card animate-scale-in">
            <div className="filters-panel-grid">
              {/* Max Fee */}
              <div className="filter-section">
                <h4>Max Consultation Fee</h4>
                <div className="filter-toggles">
                  <button className={`tag ${maxFee === null ? 'active' : ''}`} onClick={() => setMaxFee(null)}>
                    Any Fee
                  </button>
                  <button className={`tag ${maxFee === 600 ? 'active' : ''}`} onClick={() => setMaxFee(maxFee === 600 ? null : 600)}>
                    Under ₹600
                  </button>
                  <button className={`tag ${maxFee === 800 ? 'active' : ''}`} onClick={() => setMaxFee(maxFee === 800 ? null : 800)}>
                    Under ₹800
                  </button>
                </div>
              </div>

              {/* Experience */}
              <div className="filter-section">
                <h4>Minimum Experience</h4>
                <div className="filter-toggles">
                  <button className={`tag ${minExp === 0 ? 'active' : ''}`} onClick={() => setMinExp(0)}>
                    Any Exp
                  </button>
                  <button className={`tag ${minExp === 10 ? 'active' : ''}`} onClick={() => setMinExp(minExp === 10 ? 0 : 10)}>
                    10+ Years
                  </button>
                  <button className={`tag ${minExp === 15 ? 'active' : ''}`} onClick={() => setMinExp(minExp === 15 ? 0 : 15)}>
                    15+ Years
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Active Filter Chips */}
        {activeFilterCount > 0 && (
          <div className="active-filters">
            {selectedSpecialty !== 'All' && (
              <span className="active-filter" onClick={() => setSelectedSpecialty('All')}>
                Specialty: {selectedSpecialty} <X size={12} />
              </span>
            )}
            {minRating > 0 && (
              <span className="active-filter" onClick={() => setMinRating(0)}>
                Rating: {minRating}+ ⭐ <X size={12} />
              </span>
            )}
            {maxFee && (
              <span className="active-filter" onClick={() => setMaxFee(null)}>
                Fee: Under ₹{maxFee} <X size={12} />
              </span>
            )}
            {minExp > 0 && (
              <span className="active-filter" onClick={() => setMinExp(0)}>
                Exp: {minExp}+ Yrs <X size={12} />
              </span>
            )}
            {videoOnly && (
              <span className="active-filter" onClick={() => setVideoOnly(false)}>
                Video Consult <X size={12} />
              </span>
            )}
            {availableToday && (
              <span className="active-filter" onClick={() => setAvailableToday(false)}>
                Available Today <X size={12} />
              </span>
            )}
            <button className="clear-filters" onClick={resetAllFilters}>
              Clear All ({activeFilterCount})
            </button>
          </div>
        )}

        {/* Results Counter Bar */}
        <div className="results-info">
          <span className="results-count">
            <strong>{filteredDoctors.length}</strong> specialist{filteredDoctors.length !== 1 ? 's' : ''} available
          </span>
          <span className="results-hint">
            <BadgeCheck size={16} color="#10B981" /> All reviews are 100% visit-verified
          </span>
        </div>

        {/* Doctors Grid */}
        <div className="doctors-grid">
          {filteredDoctors.map((doctor, i) => (
            <DoctorCard
              key={doctor.id}
              doctor={doctor}
              index={i}
              onToggleCompare={toggleCompare}
              isComparing={compareList.some(d => d.id === doctor.id)}
            />
          ))}
        </div>

        {filteredDoctors.length === 0 && (
          <div className="no-results glass-card">
            <Search size={48} />
            <h3>No specialists match your criteria</h3>
            <p>Try clearing some filters or search for another condition.</p>
            <button className="btn btn-primary" onClick={resetAllFilters} style={{ marginTop: '16px' }}>
              Reset All Filters
            </button>
          </div>
        )}

        {/* Floating Compare Bar */}
        {compareList.length > 0 && (
          <div className="compare-bar glass-card animate-slide-up">
            <div className="compare-bar-content">
              <div className="compare-items">
                <span className="compare-label"><Scale size={16} /> Compare ({compareList.length}/3):</span>
                {compareList.map(doc => (
                  <div key={doc.id} className="compare-chip">
                    <img src={doc.image} alt={doc.name} className="compare-chip-img" />
                    <span className="compare-chip-name">{doc.name}</span>
                    <button className="compare-chip-remove" onClick={() => toggleCompare(doc)} aria-label="Remove">
                      <X size={12} />
                    </button>
                  </div>
                ))}
              </div>
              <div className="compare-actions">
                <button className="btn btn-ghost btn-sm" onClick={() => setCompareList([])}>
                  Clear
                </button>
                <button
                  className="btn btn-primary btn-sm"
                  onClick={() => setShowCompareModal(true)}
                  disabled={compareList.length < 2}
                  id="open-compare-modal"
                >
                  <Scale size={14} /> Compare {compareList.length >= 2 ? `(${compareList.length})` : '(Select 2+)'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Compare Modal */}
        {showCompareModal && (
          <div className="modal-overlay" onClick={() => setShowCompareModal(false)}>
            <div className="modal-container compare-modal glass-card" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <div className="modal-title-row">
                  <div className="modal-icon-badge"><Scale size={20} /></div>
                  <div>
                    <h2>Doctor Comparison</h2>
                    <p className="modal-subtitle">Side-by-side transparent metrics</p>
                  </div>
                </div>
                <button className="modal-close-btn" onClick={() => setShowCompareModal(false)}>
                  <X size={20} />
                </button>
              </div>

              <div className="compare-table-wrap">
                <table className="compare-table">
                  <thead>
                    <tr>
                      <th className="feature-col">Feature</th>
                      {compareList.map(doc => (
                        <th key={doc.id} className="doctor-header-th">
                          <img src={doc.image} alt={doc.name} className="compare-doc-avatar" />
                          <div className="compare-doc-title">{doc.name}</div>
                          <div className="compare-doc-spec">{doc.specialty}</div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="feature-col">Consultation Fee</td>
                      {compareList.map(doc => (
                        <td key={doc.id} className="highlight-cell">₹{doc.fee}</td>
                      ))}
                    </tr>
                    <tr>
                      <td className="feature-col">Verified Rating</td>
                      {compareList.map(doc => (
                        <td key={doc.id}>
                          <div className="rating-badge-inline">
                            <Star size={13} fill="#FBBF24" color="#FBBF24" /> {doc.rating}
                          </div>
                          <div className="sub-note">({doc.verifiedReviews} verified)</div>
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="feature-col">Experience</td>
                      {compareList.map(doc => (
                        <td key={doc.id}>{doc.experience} Years</td>
                      ))}
                    </tr>
                    <tr>
                      <td className="feature-col">Patient Stories</td>
                      {compareList.map(doc => (
                        <td key={doc.id}>{doc.patientStories}+ cases</td>
                      ))}
                    </tr>
                    <tr>
                      <td className="feature-col">Average Wait Time</td>
                      {compareList.map(doc => (
                        <td key={doc.id}>~{doc.waitTime} mins</td>
                      ))}
                    </tr>
                    <tr>
                      <td className="feature-col">Next Slot</td>
                      {compareList.map(doc => (
                        <td key={doc.id}><span className="slot-badge">{doc.nextAvailable}</span></td>
                      ))}
                    </tr>
                    <tr>
                      <td className="feature-col">Consultation Mode</td>
                      {compareList.map(doc => (
                        <td key={doc.id}>{doc.videoConsult ? 'In-Person & Video' : 'In-Person Only'}</td>
                      ))}
                    </tr>
                    <tr>
                      <td className="feature-col">Clinic Location</td>
                      {compareList.map(doc => (
                        <td key={doc.id}>{doc.clinicAddress}</td>
                      ))}
                    </tr>
                    <tr>
                      <td className="feature-col">Action</td>
                      {compareList.map(doc => (
                        <td key={doc.id}>
                          <Link href={`/doctors/${doc.id}`} className="btn btn-primary btn-sm full-width">
                            <Calendar size={13} /> Book Visit
                          </Link>
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
