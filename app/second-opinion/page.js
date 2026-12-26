'use client';
import { useState } from 'react';
import Link from 'next/link';
import {
  Upload, FileText, Users, ArrowRight, Star, BadgeCheck,
  Shield, Clock, MessageSquare, CheckCircle, ChevronRight, Brain
} from 'lucide-react';
import { doctors } from '../../data/mockData';

export default function SecondOpinionPage() {
  const [step, setStep] = useState(1);

  const specialists = doctors.slice(0, 3);

  return (
    <div className="second-opinion-page">
      <div className="container">
        <div className="page-header animate-fade-in-up">
          <h1>Get a Second <span className="text-gradient">Opinion</span></h1>
          <p>Upload your reports and get expert opinions from multiple verified specialists</p>
        </div>

        {/* How It Works */}
        <div className="how-it-works animate-fade-in-up stagger-2">
          <div className="step-card glass-card">
            <div className="step-num">1</div>
            <Upload size={24} />
            <h3>Upload Reports</h3>
            <p>Share your medical reports, scans, and prescriptions securely</p>
          </div>
          <div className="step-arrow"><ArrowRight size={24} /></div>
          <div className="step-card glass-card">
            <div className="step-num">2</div>
            <Users size={24} />
            <h3>Choose Specialists</h3>
            <p>Select 2-3 verified specialists to review your case</p>
          </div>
          <div className="step-arrow"><ArrowRight size={24} /></div>
          <div className="step-card glass-card">
            <div className="step-num">3</div>
            <MessageSquare size={24} />
            <h3>Get Opinions</h3>
            <p>Receive detailed opinions with treatment recommendations</p>
          </div>
          <div className="step-arrow"><ArrowRight size={24} /></div>
          <div className="step-card glass-card">
            <div className="step-num">4</div>
            <CheckCircle size={24} />
            <h3>Compare & Decide</h3>
            <p>Compare opinions side-by-side and make an informed decision</p>
          </div>
        </div>

        {/* Upload Section */}
        <div className="upload-section glass-card animate-fade-in-up stagger-3">
          <div className="upload-area">
            <div className="upload-icon">
              <Upload size={32} />
            </div>
            <h3>Upload Your Medical Reports</h3>
            <p>Drag & drop or click to upload your reports, scans, and prescriptions</p>
            <p className="upload-formats">Supported: PDF, JPG, PNG, DICOM • Max 20MB per file</p>
            <button className="btn btn-primary" id="upload-reports">
              <Upload size={16} /> Choose Files
            </button>
          </div>
        </div>

        {/* Available Specialists */}
        <div className="specialists-section animate-fade-in-up stagger-4">
          <div className="section-header">
            <h2>Available Specialists</h2>
            <p>Select doctors to review your case and provide their expert opinion</p>
          </div>

          <div className="specialists-grid">
            {specialists.map((doc, i) => (
              <div key={doc.id} className="specialist-card glass-card" style={{ animationDelay: `${i * 0.1}s` }}>
                <div className="spec-header">
                  <img src={doc.image} alt={doc.name} className="spec-img" />
                  <div>
                    <div className="spec-name-row">
                      <h3>{doc.name}</h3>
                      <BadgeCheck size={16} color="#4F46E5" />
                    </div>
                    <p className="spec-specialty">{doc.specialty}</p>
                    <p className="spec-exp">{doc.experience} years experience</p>
                  </div>
                </div>
                <div className="spec-stats">
                  <span><Star size={12} fill="#FBBF24" color="#FBBF24" /> {doc.rating}</span>
                  <span><Clock size={12} /> 24-48 hrs response</span>
                </div>
                <div className="spec-fee">
                  <span>Second Opinion Fee</span>
                  <strong>₹{doc.fee + 500}</strong>
                </div>
                <button className="btn btn-secondary" id={`select-spec-${doc.id}`}>
                  Select Doctor <ChevronRight size={14} />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Trust Signals */}
        <div className="trust-signals animate-fade-in-up stagger-5">
          <div className="trust-item">
            <Shield size={20} />
            <span>100% Confidential</span>
          </div>
          <div className="trust-item">
            <BadgeCheck size={20} />
            <span>Verified Specialists Only</span>
          </div>
          <div className="trust-item">
            <Clock size={20} />
            <span>Response within 48 hours</span>
          </div>
          <div className="trust-item">
            <Brain size={20} />
            <span>Unbiased & Independent</span>
          </div>
        </div>
      </div>

    </div>
  );
}
