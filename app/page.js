'use client';
import { useState } from 'react';
import Link from 'next/link';
import {
  Search, MapPin, ArrowRight, Star, Heart, Shield, Brain,
  Sparkles, Baby, HeartPulse, Bone, Smile, Ear, Eye, Activity,
  Stethoscope, UserCheck, Pill, Clock, Video, BadgeCheck,
  Zap, FileText, Phone, Users, TrendingUp, Award, ChevronRight,
  Bot, ShoppingBag, FolderHeart, AlertTriangle
} from 'lucide-react';
import { specialties, platformStats, testimonials, doctors } from '../data/mockData';

const iconMap = {
  Heart, Bone, Sparkles, Baby, HeartPulse, Brain, Smile, Ear, Eye,
  Activity, Stethoscope, UserCheck, Pill, MapPin
};

export default function HomePage() {
  const [searchDoctor, setSearchDoctor] = useState('');
  const [searchLocation, setSearchLocation] = useState('');

  const features = [
    {
      icon: <BadgeCheck size={28} />,
      title: "Verified Reviews Only",
      desc: "Every review linked to a real visit. AI-powered fraud detection eliminates fake ratings.",
      color: "#10B981"
    },
    {
      icon: <Bot size={28} />,
      title: "AI Health Navigator",
      desc: "Smart symptom checker guides you to the right specialist with urgency assessment.",
      color: "#8B5CF6"
    },
    {
      icon: <ShoppingBag size={28} />,
      title: "Smart Pharmacy",
      desc: "Compare medicine prices, discover generic alternatives, and save up to 85%.",
      color: "#F59E0B"
    },
    {
      icon: <FolderHeart size={28} />,
      title: "Health Vault",
      desc: "All your medical records, prescriptions, and lab reports in one secure place.",
      color: "#3B82F6"
    },
    {
      icon: <Users size={28} />,
      title: "Second Opinion",
      desc: "Get opinions from multiple specialists. Compare diagnoses side-by-side.",
      color: "#EC4899"
    },
    {
      icon: <AlertTriangle size={28} />,
      title: "Emergency SOS",
      desc: "One-tap emergency access with live hospital bed availability and ambulance tracking.",
      color: "#EF4444"
    }
  ];

  const statsIcons = { UserCheck, Heart, MapPin, Pill };

  return (
    <div className="home">
      {/* ===== HERO ===== */}
      <section className="hero">
        <div className="hero-bg-shapes">
          <div className="hero-shape shape-1"></div>
          <div className="hero-shape shape-2"></div>
          <div className="hero-shape shape-3"></div>
        </div>
        <div className="container hero-content">
          <div className="hero-text">
            <div className="hero-badge animate-fade-in-up stagger-1">
              <Shield size={14} />
              <span>Trusted by 2M+ Patients</span>
            </div>
            <h1 className="animate-fade-in-up stagger-2">
              Healthcare That's{' '}
              <span className="text-gradient">Transparent,</span>{' '}
              <span className="text-gradient">Trustworthy</span>{' '}
              & Smart
            </h1>
            <p className="hero-subtitle animate-fade-in-up stagger-3">
              Find verified doctors, book instant appointments, compare medicine prices,
              and manage your complete health journey — all in one place.
            </p>

            {/* Search Bar */}
            <div className="hero-search animate-fade-in-up stagger-4">
              <div className="hero-search-box">
                <div className="search-input-group">
                  <MapPin size={18} className="search-icon" />
                  <input
                    type="text"
                    placeholder="Location"
                    value={searchLocation}
                    onChange={(e) => setSearchLocation(e.target.value)}
                    id="search-location"
                  />
                </div>
                <div className="search-divider"></div>
                <div className="search-input-group search-input-main">
                  <Search size={18} className="search-icon" />
                  <input
                    type="text"
                    placeholder="Search doctors, specialties, clinics..."
                    value={searchDoctor}
                    onChange={(e) => setSearchDoctor(e.target.value)}
                    id="search-doctor"
                  />
                </div>
                <Link href="/doctors" className="btn btn-primary search-btn" id="search-submit">
                  <Search size={18} />
                  <span>Search</span>
                </Link>
              </div>
              <div className="hero-quick-links">
                <span>Popular:</span>
                {['Cardiologist', 'Dermatologist', 'Pediatrician', 'Orthopedic'].map(s => (
                  <Link key={s} href="/doctors" className="quick-link">{s}</Link>
                ))}
              </div>
            </div>
          </div>

          <div className="hero-visual animate-fade-in-up stagger-5">
            <div className="hero-card-stack">
              <div className="hero-float-card card-1">
                <div className="float-card-icon" style={{background: 'rgba(16, 185, 129, 0.1)', color: '#10B981'}}>
                  <BadgeCheck size={20} />
                </div>
                <div>
                  <strong>25,000+</strong>
                  <span>Verified Doctors</span>
                </div>
              </div>
              <div className="hero-float-card card-2">
                <div className="float-card-icon" style={{background: 'rgba(79, 70, 229, 0.1)', color: '#4F46E5'}}>
                  <Star size={20} fill="#FBBF24" color="#FBBF24" />
                </div>
                <div>
                  <strong>4.8 / 5</strong>
                  <span>Average Rating</span>
                </div>
              </div>
              <div className="hero-float-card card-3">
                <div className="float-card-icon" style={{background: 'rgba(236, 72, 153, 0.1)', color: '#EC4899'}}>
                  <Video size={20} />
                </div>
                <div>
                  <strong>Video Consult</strong>
                  <span>Available 24/7</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===== STATS BAR ===== */}
      <section className="stats-bar">
        <div className="container">
          <div className="stats-grid">
            {platformStats.map((stat, i) => {
              const Icon = statsIcons[stat.icon];
              return (
                <div key={stat.label} className="stat-item animate-fade-in-up" style={{ animationDelay: `${i * 0.1}s` }}>
                  <div className="stat-icon-wrap">
                    {Icon && <Icon size={22} />}
                  </div>
                  <div>
                    <div className="stat-value">{stat.value}</div>
                    <div className="stat-label">{stat.label}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ===== WHAT MAKES US DIFFERENT ===== */}
      <section className="section features-section">
        <div className="container">
          <div className="section-header">
            <h2>Why HealthBridge?</h2>
            <p>We built the healthcare platform that patients actually deserve — fixing every frustration you've faced.</p>
          </div>
          <div className="features-grid">
            {features.map((feature, i) => (
              <div key={feature.title} className="feature-card glass-card animate-fade-in-up" style={{ animationDelay: `${i * 0.1}s` }}>
                <div className="feature-icon" style={{ background: `${feature.color}15`, color: feature.color }}>
                  {feature.icon}
                </div>
                <h3>{feature.title}</h3>
                <p>{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== BROWSE SPECIALTIES ===== */}
      <section className="section specialties-section">
        <div className="container">
          <div className="section-header">
            <h2>Browse by Specialty</h2>
            <p>Choose from 50+ medical specialties to find the right doctor for your needs.</p>
          </div>
          <div className="specialties-grid">
            {specialties.map((spec, i) => {
              const Icon = iconMap[spec.icon] || Stethoscope;
              return (
                <Link href="/doctors" key={spec.name} className="specialty-card animate-fade-in-up" style={{ animationDelay: `${i * 0.05}s` }} id={`specialty-${spec.name.toLowerCase()}`}>
                  <div className="specialty-icon" style={{ background: `${spec.color}15`, color: spec.color }}>
                    <Icon size={24} />
                  </div>
                  <span className="specialty-name">{spec.name}</span>
                  <span className="specialty-count">{spec.count} doctors</span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* ===== TOP DOCTORS ===== */}
      <section className="section top-doctors-section">
        <div className="container">
          <div className="section-header">
            <h2>Top-Rated Doctors</h2>
            <p>Hand-picked, verified professionals with the highest patient satisfaction.</p>
          </div>
          <div className="top-doctors-grid">
            {doctors.slice(0, 3).map((doc, i) => (
              <Link href={`/doctors/${doc.id}`} key={doc.id} className="top-doctor-card glass-card animate-fade-in-up" style={{ animationDelay: `${i * 0.15}s` }}>
                <div className="top-doctor-img-wrap">
                  <img src={doc.image} alt={doc.name} />
                  {doc.availableToday && <span className="available-badge">Available Today</span>}
                </div>
                <div className="top-doctor-info">
                  <div className="top-doctor-name">
                    <h3>{doc.name}</h3>
                    <BadgeCheck size={16} color="#4F46E5" />
                  </div>
                  <p className="top-doctor-spec">{doc.specialty} • {doc.experience} yrs</p>
                  <div className="top-doctor-rating">
                    <Star size={14} fill="#FBBF24" color="#FBBF24" />
                    <span>{doc.rating}</span>
                    <span className="rating-count">({doc.verifiedReviews} verified reviews)</span>
                  </div>
                  <div className="top-doctor-meta">
                    <span className="top-doctor-fee">₹{doc.fee}</span>
                    <span className="top-doctor-location">
                      <MapPin size={12} />
                      {doc.clinicAddress.split(',')[0]}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
          <div className="section-cta">
            <Link href="/doctors" className="btn btn-secondary btn-lg" id="view-all-doctors">
              View All Doctors <ArrowRight size={18} />
            </Link>
          </div>
        </div>
      </section>

      {/* ===== AI NAVIGATOR CTA ===== */}
      <section className="section ai-cta-section">
        <div className="container">
          <div className="ai-cta-card">
            <div className="ai-cta-content">
              <div className="ai-badge">
                <Bot size={16} />
                <span>Powered by AI</span>
              </div>
              <h2>Not sure which doctor to see?</h2>
              <p>Our AI Health Navigator analyzes your symptoms, assesses urgency, and recommends the right specialist — all in under 2 minutes.</p>
              <Link href="/ai-navigator" className="btn btn-primary btn-lg" id="try-ai-navigator">
                <Bot size={20} />
                Try AI Health Navigator
              </Link>
            </div>
            <div className="ai-cta-visual">
              <div className="ai-chat-preview">
                <div className="ai-msg ai-msg-bot">
                  <Bot size={16} />
                  <span>Hi! Tell me your symptoms and I&apos;ll help you find the right doctor.</span>
                </div>
                <div className="ai-msg ai-msg-user">
                  <span>I&apos;ve been having chest pain and shortness of breath</span>
                </div>
                <div className="ai-msg ai-msg-bot">
                  <Bot size={16} />
                  <span>Based on your symptoms, I recommend seeing a <strong>Cardiologist</strong>. Urgency: <span className="urgency-high">🔴 High</span></span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===== TESTIMONIALS ===== */}
      <section className="section testimonials-section">
        <div className="container">
          <div className="section-header">
            <h2>What Patients Say</h2>
            <p>Real stories from verified patients who experienced the HealthBridge difference.</p>
          </div>
          <div className="testimonials-grid">
            {testimonials.map((t, i) => (
              <div key={t.name} className="testimonial-card glass-card animate-fade-in-up" style={{ animationDelay: `${i * 0.15}s` }}>
                <div className="testimonial-stars">
                  {Array.from({ length: t.rating }, (_, j) => (
                    <Star key={j} size={16} fill="#FBBF24" color="#FBBF24" />
                  ))}
                </div>
                <p className="testimonial-text">&ldquo;{t.text}&rdquo;</p>
                <div className="testimonial-author">
                  <div className="testimonial-avatar">{t.avatar}</div>
                  <div>
                    <strong>{t.name}</strong>
                    <span>{t.location}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== PHARMACY CTA ===== */}
      <section className="section pharmacy-cta-section">
        <div className="container">
          <div className="pharmacy-cta">
            <div className="pharmacy-cta-info">
              <h2>Save up to 85% on medicines</h2>
              <p>Compare brand vs. generic prices, check drug interactions, and get medicines delivered to your doorstep.</p>
              <div className="pharmacy-savings-examples">
                <div className="saving-item">
                  <span className="saving-brand">Lipitor ₹285</span>
                  <ArrowRight size={16} />
                  <span className="saving-generic">Atorva ₹78</span>
                  <span className="saving-pct badge badge-accent">Save 73%</span>
                </div>
                <div className="saving-item">
                  <span className="saving-brand">Amlogard ₹195</span>
                  <ArrowRight size={16} />
                  <span className="saving-generic">Amlopin ₹28</span>
                  <span className="saving-pct badge badge-accent">Save 86%</span>
                </div>
              </div>
              <Link href="/pharmacy" className="btn btn-accent btn-lg" id="explore-pharmacy">
                <Pill size={18} />
                Explore Smart Pharmacy
              </Link>
            </div>
          </div>
        </div>
      </section>

    </div>
  );
}
