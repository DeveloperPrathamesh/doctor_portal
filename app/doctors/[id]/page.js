'use client';
import { useState } from 'react';
import { use } from 'react';
import Link from 'next/link';
import {
  Star, MapPin, Clock, Video, BadgeCheck, Calendar, IndianRupee,
  Award, GraduationCap, Globe, Stethoscope, Heart, ThumbsUp,
  Share2, Phone, MessageCircle, ChevronRight, Users, TrendingUp,
  FileText, Shield, ArrowLeft
} from 'lucide-react';
import ReviewCard from '../../components/ReviewCard';
import { doctors, reviews } from '../../../data/mockData';

export default function DoctorProfilePage({ params }) {
  const resolvedParams = use(params);
  const doctor = doctors.find(d => d.id === parseInt(resolvedParams.id)) || doctors[0];
  const doctorReviews = reviews.filter(r => r.doctorId === doctor.id);
  const [selectedDay, setSelectedDay] = useState('today');
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');

  const days = [
    { key: 'today', label: 'Today', date: 'Sep 12' },
    { key: 'tomorrow', label: 'Tomorrow', date: 'Sep 13' },
    { key: 'day3', label: 'Sun', date: 'Sep 14' },
    { key: 'day4', label: 'Mon', date: 'Sep 15' },
  ];

  const renderStars = (rating) => {
    return Array.from({ length: 5 }, (_, i) => (
      <Star key={i} size={16} fill={i < Math.floor(rating) ? '#FBBF24' : 'transparent'} color={i < Math.floor(rating) ? '#FBBF24' : '#CBD5E1'} />
    ));
  };

  return (
    <div className="doctor-profile">
      <div className="container">
        {/* Breadcrumb */}
        <div className="breadcrumb animate-fade-in">
          <Link href="/doctors" className="back-link">
            <ArrowLeft size={16} />
            Back to Doctors
          </Link>
        </div>

        <div className="profile-layout">
          {/* Left - Profile Info */}
          <div className="profile-main">
            {/* Doctor Header Card */}
            <div className="profile-header glass-card animate-fade-in-up">
              <div className="profile-top">
                <div className="profile-img-wrap">
                  <img src={doctor.image} alt={doctor.name} className="profile-img" />
                  {doctor.videoConsult && (
                    <span className="video-badge"><Video size={12} /> Video</span>
                  )}
                </div>
                <div className="profile-info">
                  <div className="profile-name-row">
                    <h1>{doctor.name}</h1>
                    <BadgeCheck size={22} color="#4F46E5" />
                    <span className="badge badge-primary">Verified</span>
                  </div>
                  <p className="profile-specialty">{doctor.specialty} — {doctor.subSpecialty}</p>
                  <p className="profile-clinic">
                    <Stethoscope size={14} />
                    {doctor.clinic}
                  </p>
                  <p className="profile-location">
                    <MapPin size={14} />
                    {doctor.clinicAddress}
                  </p>

                  <div className="profile-quick-stats">
                    <div className="quick-stat">
                      <span className="qs-value">{doctor.experience}</span>
                      <span className="qs-label">Years Exp</span>
                    </div>
                    <div className="quick-stat">
                      <span className="qs-value">{doctor.rating}</span>
                      <span className="qs-label">Rating</span>
                    </div>
                    <div className="quick-stat">
                      <span className="qs-value">{doctor.verifiedReviews}</span>
                      <span className="qs-label">Reviews</span>
                    </div>
                    <div className="quick-stat">
                      <span className="qs-value">{doctor.successRate}%</span>
                      <span className="qs-label">Success</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="profile-actions">
                <button className="btn btn-secondary btn-sm"><Phone size={14} /> Call Clinic</button>
                <button className="btn btn-secondary btn-sm"><Share2 size={14} /> Share</button>
                <button className="btn btn-secondary btn-sm"><Heart size={14} /> Save</button>
              </div>
            </div>

            {/* Tabs */}
            <div className="profile-tabs">
              {['overview', 'reviews', 'credentials'].map(tab => (
                <button
                  key={tab}
                  className={`profile-tab ${activeTab === tab ? 'active' : ''}`}
                  onClick={() => setActiveTab(tab)}
                  id={`tab-${tab}`}
                >
                  {tab.charAt(0).toUpperCase() + tab.slice(1)}
                </button>
              ))}
            </div>

            {/* Tab Content */}
            {activeTab === 'overview' && (
              <div className="tab-content animate-fade-in">
                {/* About */}
                <div className="profile-section glass-card">
                  <h3>About</h3>
                  <p>{doctor.about}</p>
                </div>

                {/* Specializations */}
                <div className="profile-section glass-card">
                  <h3>Specializations</h3>
                  <div className="tags-list">
                    {doctor.tags.map(tag => (
                      <span key={tag} className="tag">{tag}</span>
                    ))}
                  </div>
                </div>

                {/* Fees */}
                <div className="profile-section glass-card">
                  <h3>Consultation Fees</h3>
                  <div className="fee-grid">
                    <div className="fee-item">
                      <span className="fee-type">In-Person Consultation</span>
                      <span className="fee-price">₹{doctor.fee}</span>
                    </div>
                    <div className="fee-item">
                      <span className="fee-type">Video Consultation</span>
                      <span className="fee-price">₹{doctor.fee - 100}</span>
                    </div>
                    <div className="fee-item">
                      <span className="fee-type">Follow-up (within 15 days)</span>
                      <span className="fee-price follow-up">₹{doctor.followUpFee}</span>
                    </div>
                  </div>
                  <p className="fee-note">* No hidden charges. Price includes consultation only.</p>
                </div>
              </div>
            )}

            {activeTab === 'reviews' && (
              <div className="tab-content animate-fade-in">
                {/* Review Summary */}
                <div className="profile-section glass-card">
                  <h3>Patient Reviews</h3>
                  <div className="review-summary">
                    <div className="review-score-big">
                      <span className="score-num">{doctor.rating}</span>
                      <div className="score-stars">{renderStars(doctor.rating)}</div>
                      <span className="score-total">{doctor.verifiedReviews} verified reviews</span>
                    </div>
                    <div className="review-bars">
                      {[5, 4, 3, 2, 1].map(star => {
                        const pct = star === 5 ? 78 : star === 4 ? 15 : star === 3 ? 5 : star === 2 ? 1 : 1;
                        return (
                          <div key={star} className="review-bar-row">
                            <span>{star} ★</span>
                            <div className="progress-bar"><div className="progress-bar-fill" style={{ width: `${pct}%` }}></div></div>
                            <span>{pct}%</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Reviews List */}
                <div className="reviews-list">
                  {doctorReviews.length > 0 ? (
                    doctorReviews.map((review, i) => (
                      <ReviewCard key={review.id} review={review} index={i} />
                    ))
                  ) : (
                    <div className="no-reviews glass-card">
                      <p>No reviews yet for this doctor. Be the first to leave a review after your visit!</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'credentials' && (
              <div className="tab-content animate-fade-in">
                <div className="profile-section glass-card">
                  <h3><GraduationCap size={18} /> Education</h3>
                  <ul className="cred-list">
                    {doctor.education.map(edu => (
                      <li key={edu}>{edu}</li>
                    ))}
                  </ul>
                </div>

                <div className="profile-section glass-card">
                  <h3><Award size={18} /> Awards & Recognitions</h3>
                  <ul className="cred-list">
                    {doctor.awards.map(award => (
                      <li key={award}>{award}</li>
                    ))}
                  </ul>
                </div>

                <div className="profile-section glass-card">
                  <h3><Globe size={18} /> Languages Spoken</h3>
                  <div className="tags-list">
                    {doctor.languages.map(lang => (
                      <span key={lang} className="tag">{lang}</span>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right - Booking Sidebar */}
          <div className="booking-sidebar">
            <div className="booking-card glass-card animate-slide-in-right">
              <h3>Book Appointment</h3>

              {/* Day Selector */}
              <div className="day-selector">
                {days.map(day => (
                  <button
                    key={day.key}
                    className={`day-btn ${selectedDay === day.key ? 'active' : ''}`}
                    onClick={() => { setSelectedDay(day.key); setSelectedSlot(null); }}
                  >
                    <span className="day-label">{day.label}</span>
                    <span className="day-date">{day.date}</span>
                  </button>
                ))}
              </div>

              {/* Time Slots */}
              {Object.entries(doctor.slots).map(([period, slots]) => (
                <div key={period} className="slot-period">
                  <h4>{period.charAt(0).toUpperCase() + period.slice(1)}</h4>
                  <div className="slots-grid">
                    {slots.map(slot => (
                      <button
                        key={slot}
                        className={`slot-btn ${selectedSlot === slot ? 'active' : ''}`}
                        onClick={() => setSelectedSlot(slot)}
                      >
                        {slot}
                      </button>
                    ))}
                  </div>
                </div>
              ))}

              {/* Booking CTA */}
              <div className="booking-summary">
                {selectedSlot && (
                  <p className="selected-info">
                    <Calendar size={14} />
                    {days.find(d => d.key === selectedDay)?.label}, {days.find(d => d.key === selectedDay)?.date} at {selectedSlot}
                  </p>
                )}
                <div className="booking-fee">
                  <span>Consultation Fee</span>
                  <span className="fee-amount">₹{doctor.fee}</span>
                </div>
                <button
                  className="btn btn-primary btn-lg booking-btn"
                  disabled={!selectedSlot}
                  id="confirm-booking"
                >
                  {selectedSlot ? 'Confirm Booking' : 'Select a time slot'}
                </button>
                <p className="booking-note">Free cancellation up to 4 hours before</p>
              </div>
            </div>

            {/* Wait Time Card */}
            <div className="wait-card glass-card animate-slide-in-right" style={{ animationDelay: '0.2s' }}>
              <div className="wait-card-row">
                <Clock size={18} />
                <div>
                  <strong>Avg. Wait Time</strong>
                  <span>{doctor.waitTime} minutes</span>
                </div>
              </div>
              <div className="wait-card-row">
                <Users size={18} />
                <div>
                  <strong>Patient Stories</strong>
                  <span>{doctor.patientStories} stories</span>
                </div>
              </div>
              <div className="wait-card-row">
                <TrendingUp size={18} />
                <div>
                  <strong>Success Rate</strong>
                  <span>{doctor.successRate}%</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
