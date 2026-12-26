'use client';
import Link from 'next/link';
import { Star, MapPin, Clock, Video, BadgeCheck, Calendar, IndianRupee, Award, Check } from 'lucide-react';

export default function DoctorCard({ doctor, index = 0, onToggleCompare, isComparing = false }) {
  return (
    <div className="doctor-card glass-card animate-fade-in-up" style={{ animationDelay: `${index * 0.1}s` }}>
      <div className="doctor-card-header">
        <div className="doctor-card-img-wrap">
          <img src={doctor.image} alt={doctor.name} className="doctor-card-img" />
          {doctor.videoConsult && (
            <span className="doctor-video-badge">
              <Video size={10} /> Video
            </span>
          )}
        </div>
        <div className="doctor-card-info">
          <div className="doctor-card-name-row">
            <h3>{doctor.name}</h3>
            <BadgeCheck size={18} className="verified-icon" />
          </div>
          <p className="doctor-card-specialty">{doctor.specialty}</p>
          <p className="doctor-card-sub">{doctor.subSpecialty}</p>
          <div className="doctor-card-meta">
            <span className="doctor-card-exp">{doctor.experience} yrs exp</span>
            <span className="doctor-card-dot">•</span>
            <span className="doctor-card-stories">{doctor.patientStories} patient stories</span>
          </div>
        </div>
      </div>

      <div className="doctor-card-stats">
        <div className="doctor-stat">
          <Star size={14} fill="#FBBF24" color="#FBBF24" />
          <span className="stat-value">{doctor.rating}</span>
          <span className="stat-label">({doctor.verifiedReviews} verified)</span>
        </div>
        <div className="doctor-stat">
          <MapPin size={14} />
          <span className="stat-label">{doctor.clinicAddress}</span>
        </div>
      </div>

      <div className="doctor-card-tags">
        {doctor.tags.slice(0, 3).map((tag) => (
          <span key={tag} className="tag">{tag}</span>
        ))}
        {doctor.tags.length > 3 && (
          <span className="tag">+{doctor.tags.length - 3}</span>
        )}
      </div>

      <div className="doctor-card-footer">
        <div className="doctor-card-fee">
          <div className="fee-row">
            <IndianRupee size={14} />
            <span className="fee-amount">₹{doctor.fee}</span>
          </div>
          <span className="fee-label">Consultation fee</span>
        </div>
        <div className="doctor-card-avail">
          <div className={`avail-status ${doctor.availableToday ? 'available' : 'next-day'}`}>
            <Clock size={12} />
            <span>{doctor.nextAvailable}</span>
          </div>
          <span className="wait-label">~{doctor.waitTime} min wait</span>
        </div>
      </div>

      <div className="doctor-card-actions">
        {onToggleCompare && (
          <button
            type="button"
            className={`btn btn-sm ${isComparing ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => onToggleCompare(doctor)}
            style={{ fontSize: 'var(--text-xs)', padding: '6px 10px' }}
            id={`compare-doc-${doctor.id}`}
          >
            {isComparing ? <><Check size={12} /> Added</> : '+ Compare'}
          </button>
        )}
        <Link href={`/doctors/${doctor.id}`} className="btn btn-secondary btn-sm" id={`view-profile-${doctor.id}`}>
          View Profile
        </Link>
        <Link href={`/doctors/${doctor.id}`} className="btn btn-primary btn-sm" id={`book-now-${doctor.id}`}>
          <Calendar size={14} />
          Book Now
        </Link>
      </div>
    </div>
  );
}
