'use client';
import { useState } from 'react';
import Link from 'next/link';
import {
  Phone, Siren, Shield, Flame, MapPin, Clock, Navigation,
  AlertTriangle, Heart, Bed, Ambulance, Star, ArrowRight,
  PhoneCall, ChevronRight
} from 'lucide-react';
import { emergencyContacts, nearbyHospitals } from '../../data/mockData';

export default function EmergencyPage() {
  const [selectedHospital, setSelectedHospital] = useState(null);

  return (
    <div className="emergency-page">
      <div className="container">
        {/* Emergency Header */}
        <div className="emergency-header animate-fade-in-up">
          <div className="emergency-icon-big">
            <Siren size={40} />
          </div>
          <h1>Emergency <span style={{ color: 'var(--emergency)' }}>SOS</span></h1>
          <p>Quick access to emergency services, nearby hospitals, and live bed availability</p>
        </div>

        {/* Quick Dial */}
        <div className="quick-dial animate-fade-in-up stagger-2">
          {emergencyContacts.map((contact, i) => (
            <a
              key={contact.name}
              href={`tel:${contact.number}`}
              className="quick-dial-card glass-card"
              style={{ animationDelay: `${i * 0.1}s` }}
            >
              <div className="dial-icon" style={{ background: `${contact.color}15`, color: contact.color }}>
                <Phone size={24} />
              </div>
              <div className="dial-info">
                <strong>{contact.name}</strong>
                <span className="dial-number">{contact.number}</span>
              </div>
              <div className="dial-action">
                <PhoneCall size={20} />
              </div>
            </a>
          ))}
        </div>

        {/* Emergency Alert */}
        <div className="sos-alert glass-card animate-fade-in-up stagger-3">
          <div className="sos-content">
            <AlertTriangle size={24} />
            <div>
              <h3>Need Immediate Help?</h3>
              <p>Tap the button to alert nearby hospitals and request an ambulance to your current location.</p>
            </div>
          </div>
          <button className="btn btn-emergency btn-lg" id="sos-button">
            <Siren size={20} />
            SOS — Send Emergency Alert
          </button>
        </div>

        {/* Nearby Hospitals */}
        <div className="section-header" style={{ marginTop: 'var(--space-3xl)' }}>
          <h2>Nearby Hospitals</h2>
          <p>Showing hospitals with emergency services near your location</p>
        </div>

        <div className="hospitals-list">
          {nearbyHospitals.map((hospital, i) => (
            <div
              key={hospital.id}
              className={`hospital-card glass-card animate-fade-in-up ${selectedHospital === hospital.id ? 'selected' : ''}`}
              style={{ animationDelay: `${i * 0.15}s` }}
              onClick={() => setSelectedHospital(hospital.id)}
            >
              <div className="hospital-main">
                <div className="hospital-info">
                  <div className="hospital-name-row">
                    <h3>{hospital.name}</h3>
                    {hospital.emergency && <span className="badge badge-emergency">24/7 Emergency</span>}
                  </div>
                  <p className="hospital-address">
                    <MapPin size={12} /> {hospital.address}
                  </p>
                  <div className="hospital-meta">
                    <span className="hospital-distance">
                      <Navigation size={12} /> {hospital.distance}
                    </span>
                    <span className="hospital-time">
                      <Clock size={12} /> ~{hospital.time}
                    </span>
                    <span className="hospital-rating">
                      <Star size={12} fill="#FBBF24" color="#FBBF24" /> {hospital.rating}
                    </span>
                  </div>
                </div>

                <div className="hospital-beds">
                  <div className="bed-indicator">
                    <Bed size={18} />
                    <div>
                      <strong className={hospital.beds.available > 20 ? 'beds-good' : 'beds-low'}>
                        {hospital.beds.available}
                      </strong>
                      <span>beds available</span>
                    </div>
                  </div>
                  <div className="bed-bar">
                    <div
                      className="bed-bar-fill"
                      style={{
                        width: `${(hospital.beds.available / hospital.beds.total) * 100}%`,
                        background: hospital.beds.available > 20 ? 'var(--accent)' : 'var(--warning)'
                      }}
                    ></div>
                  </div>
                  <span className="bed-total">of {hospital.beds.total} total</span>
                </div>
              </div>

              <div className="hospital-actions">
                <a href={`tel:${hospital.phone}`} className="btn btn-secondary btn-sm">
                  <Phone size={14} /> Call
                </a>
                <a href="#" className="btn btn-secondary btn-sm">
                  <Navigation size={14} /> Directions
                </a>
                <a href="#" className="btn btn-emergency btn-sm" style={{ animation: 'none' }}>
                  <Ambulance size={14} /> Request Ambulance
                </a>
              </div>
            </div>
          ))}
        </div>

        {/* First Aid Tips */}
        <div className="first-aid-section animate-fade-in-up" style={{ marginTop: 'var(--space-3xl)' }}>
          <div className="section-header">
            <h2>First Aid Quick Guide</h2>
            <p>Essential first aid steps while waiting for professional help</p>
          </div>
          <div className="first-aid-grid">
            {[
              { title: 'Heart Attack', steps: 'Call 108. Chew an aspirin. Sit upright. Stay calm. Loosen clothing.', color: '#EF4444' },
              { title: 'Choking', steps: 'Perform Heimlich maneuver. 5 back blows, then 5 abdominal thrusts. Call 108 if unconscious.', color: '#F97316' },
              { title: 'Burns', steps: 'Cool under running water for 20 min. Do NOT use ice. Cover with clean cloth. Seek help.', color: '#F59E0B' },
              { title: 'Fracture', steps: 'Do NOT move the injured area. Immobilize with splint. Apply ice pack. Call ambulance.', color: '#3B82F6' },
            ].map((tip, i) => (
              <div key={tip.title} className="first-aid-card glass-card" style={{ borderTopColor: tip.color }}>
                <h4 style={{ color: tip.color }}>{tip.title}</h4>
                <p>{tip.steps}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
