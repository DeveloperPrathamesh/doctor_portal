'use client';
import { useState } from 'react';
import Link from 'next/link';
import {
  Calendar, Clock, MapPin, Star, BadgeCheck,
  Check, X, RotateCcw, MessageCircle, ChevronRight, Filter,
  Bell
} from 'lucide-react';
import { doctors } from '../../data/mockData';

const mockAppointments = [
  {
    id: 1, doctor: doctors[0], date: 'Sep 12, 2026', time: '4:30 PM',
    type: 'In-Person', status: 'upcoming', followUp: true
  },
  {
    id: 2, doctor: doctors[3], date: 'Sep 14, 2026', time: '10:00 AM',
    type: 'In-Person', status: 'upcoming', followUp: false
  },
  {
    id: 3, doctor: doctors[1], date: 'Sep 5, 2026', time: '2:00 PM',
    type: 'In-Person', status: 'completed', followUp: true
  },
  {
    id: 4, doctor: doctors[2], date: 'Aug 28, 2026', time: '11:00 AM',
    type: 'In-Person', status: 'completed', followUp: false
  },
];

export default function AppointmentsPage() {
  const [activeTab, setActiveTab] = useState('upcoming');

  const filtered = mockAppointments.filter(a => a.status === activeTab);

  return (
    <div className="appointments-page">
      <div className="container">
        <div className="page-header animate-fade-in-up">
          <h1>My <span className="text-gradient">Appointments</span></h1>
          <p>Manage your upcoming and past appointments</p>
        </div>

        {/* Tabs */}
        <div className="appt-tabs animate-fade-in-up stagger-2">
          <button
            className={`appt-tab ${activeTab === 'upcoming' ? 'active' : ''}`}
            onClick={() => setActiveTab('upcoming')}
          >
            <Calendar size={16} /> Upcoming ({mockAppointments.filter(a => a.status === 'upcoming').length})
          </button>
          <button
            className={`appt-tab ${activeTab === 'completed' ? 'active' : ''}`}
            onClick={() => setActiveTab('completed')}
          >
            <Check size={16} /> Completed ({mockAppointments.filter(a => a.status === 'completed').length})
          </button>
        </div>

        {/* Appointments List */}
        <div className="appt-list">
          {filtered.map((appt, i) => (
            <div key={appt.id} className="appt-card glass-card animate-fade-in-up" style={{ animationDelay: `${i * 0.15}s` }}>
              <div className="appt-card-main">
                <div className="appt-doctor">
                  <img src={appt.doctor.image} alt={appt.doctor.name} className="appt-doctor-img" />
                  <div>
                    <div className="appt-doc-name">
                      <h3>{appt.doctor.name}</h3>
                      <BadgeCheck size={16} color="#4F46E5" />
                    </div>
                    <p className="appt-specialty">{appt.doctor.specialty}</p>
                    <p className="appt-clinic">
                      <MapPin size={12} /> {appt.doctor.clinicAddress}
                    </p>
                  </div>
                </div>

                <div className="appt-details">
                  <div className="appt-detail">
                    <Calendar size={14} />
                    <span>{appt.date}</span>
                  </div>
                  <div className="appt-detail">
                    <Clock size={14} />
                    <span>{appt.time}</span>
                  </div>
                  <span className="badge badge-info">
                    <MapPin size={10} />
                    {appt.type}
                  </span>
                </div>

                <div className="appt-actions">
                  {activeTab === 'upcoming' ? (
                    <>
                      <button className="btn btn-secondary btn-sm"><RotateCcw size={14} /> Reschedule</button>
                      <button className="btn btn-ghost btn-sm" style={{ color: 'var(--emergency)' }}><X size={14} /> Cancel</button>
                    </>
                  ) : (
                    <>
                      <Link href={`/doctors/${appt.doctor.id}`} className="btn btn-secondary btn-sm">
                        <Star size={14} /> Write Review
                      </Link>
                      <button className="btn btn-primary btn-sm"><RotateCcw size={14} /> Book Again</button>
                    </>
                  )}
                </div>
              </div>

              {/* Follow-up Reminder */}
              {appt.followUp && activeTab === 'completed' && (
                <div className="followup-reminder">
                  <Bell size={14} />
                  <span>Follow-up recommended in 15 days</span>
                  <button className="btn btn-accent btn-sm">Schedule Follow-up</button>
                </div>
              )}

              {appt.followUp && activeTab === 'upcoming' && (
                <div className="followup-info">
                  <MessageCircle size={14} />
                  <span>Pre-consultation form available. Fill it to save time!</span>
                  <button className="btn btn-ghost btn-sm">Fill Form <ChevronRight size={14} /></button>
                </div>
              )}
            </div>
          ))}
        </div>

        {filtered.length === 0 && (
          <div className="no-results">
            <Calendar size={48} />
            <h3>No {activeTab} appointments</h3>
            <p>
              {activeTab === 'upcoming'
                ? 'Book your next appointment with a verified doctor.'
                : 'Your completed appointments will appear here.'}
            </p>
            <Link href="/doctors" className="btn btn-primary" style={{ marginTop: '16px' }}>
              Find Doctors
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
