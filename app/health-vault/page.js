'use client';
import { useState } from 'react';
import Link from 'next/link';
import {
  FileText, Upload, Share2, Search, Calendar, User, Users,
  Plus, Filter, Download, Eye, Stethoscope, TestTubes, Syringe,
  Scissors, FolderHeart, Shield, Clock
} from 'lucide-react';
import { healthRecords } from '../../data/mockData';

const iconMap = { FileText, TestTubes, Stethoscope, Syringe, Scissors };

export default function HealthVaultPage() {
  const [activeTab, setActiveTab] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  const tabs = [
    { key: 'all', label: 'All Records' },
    { key: 'Prescription', label: 'Prescriptions' },
    { key: 'Lab Report', label: 'Lab Reports' },
    { key: 'Consultation', label: 'Consultations' },
    { key: 'Vaccination', label: 'Vaccinations' },
  ];

  const filteredRecords = healthRecords.filter(r => {
    if (activeTab !== 'all' && r.type !== activeTab) return false;
    if (searchTerm && !r.description.toLowerCase().includes(searchTerm.toLowerCase()) &&
        !r.doctor.toLowerCase().includes(searchTerm.toLowerCase())) return false;
    return true;
  });

  const familyMembers = [
    { name: 'You', relation: 'Self', avatar: 'Y', active: true },
    { name: 'Priya', relation: 'Spouse', avatar: 'P', active: false },
    { name: 'Arjun', relation: 'Son', avatar: 'A', active: false },
    { name: 'Mom', relation: 'Parent', avatar: 'M', active: false },
  ];

  return (
    <div className="vault-page">
      <div className="container">
        <div className="page-header animate-fade-in-up">
          <h1>Health <span className="text-gradient">Vault</span></h1>
          <p>All your medical records, prescriptions, and lab reports — securely in one place</p>
        </div>

        {/* Family Selector */}
        <div className="family-bar animate-fade-in-up stagger-2">
          <div className="family-members">
            {familyMembers.map(member => (
              <button key={member.name} className={`family-member ${member.active ? 'active' : ''}`}>
                <div className="family-avatar">{member.avatar}</div>
                <div>
                  <strong>{member.name}</strong>
                  <span>{member.relation}</span>
                </div>
              </button>
            ))}
            <button className="family-member add-member">
              <div className="family-avatar add"><Plus size={18} /></div>
              <div>
                <strong>Add</strong>
                <span>Family</span>
              </div>
            </button>
          </div>
        </div>

        {/* Stats Row */}
        <div className="vault-stats animate-fade-in-up stagger-3">
          <div className="vault-stat glass-card">
            <FileText size={22} />
            <div>
              <strong>{healthRecords.length}</strong>
              <span>Total Records</span>
            </div>
          </div>
          <div className="vault-stat glass-card">
            <Calendar size={22} />
            <div>
              <strong>Sep 10, 2026</strong>
              <span>Last Updated</span>
            </div>
          </div>
          <div className="vault-stat glass-card">
            <Shield size={22} />
            <div>
              <strong>Encrypted</strong>
              <span>256-bit AES</span>
            </div>
          </div>
          <div className="vault-stat glass-card">
            <Share2 size={22} />
            <div>
              <strong>3 Shared</strong>
              <span>With Doctors</span>
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="vault-controls animate-fade-in-up stagger-4">
          <div className="vault-tabs">
            {tabs.map(tab => (
              <button
                key={tab.key}
                className={`vault-tab ${activeTab === tab.key ? 'active' : ''}`}
                onClick={() => setActiveTab(tab.key)}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <div className="vault-actions">
            <div className="input-group" style={{ width: '260px' }}>
              <Search size={16} className="input-icon" />
              <input
                className="input"
                type="text"
                placeholder="Search records..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{ paddingLeft: '38px', padding: '10px 14px 10px 38px' }}
              />
            </div>
            <button className="btn btn-primary btn-sm" id="upload-record">
              <Upload size={14} /> Upload Record
            </button>
          </div>
        </div>

        {/* Timeline */}
        <div className="records-timeline">
          {filteredRecords.map((record, i) => {
            const Icon = iconMap[record.icon] || FileText;
            return (
              <div key={record.id} className="record-item glass-card animate-fade-in-up" style={{ animationDelay: `${i * 0.1}s` }}>
                <div className="record-timeline-dot">
                  <div className="timeline-icon">
                    <Icon size={18} />
                  </div>
                  {i < filteredRecords.length - 1 && <div className="timeline-line"></div>}
                </div>
                <div className="record-content">
                  <div className="record-header">
                    <div>
                      <span className="badge badge-primary">{record.type}</span>
                      <h3>{record.doctor}</h3>
                      <p className="record-hospital">{record.hospital}</p>
                    </div>
                    <div className="record-date">
                      <Clock size={12} />
                      {record.date}
                    </div>
                  </div>
                  <p className="record-desc">{record.description}</p>
                  <div className="record-actions">
                    <button className="btn btn-ghost btn-sm"><Eye size={14} /> View</button>
                    <button className="btn btn-ghost btn-sm"><Download size={14} /> Download</button>
                    <button className="btn btn-ghost btn-sm"><Share2 size={14} /> Share</button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {filteredRecords.length === 0 && (
          <div className="no-results">
            <FolderHeart size={48} />
            <h3>No records found</h3>
            <p>Upload your first medical record to get started</p>
          </div>
        )}
      </div>
    </div>
  );
}
