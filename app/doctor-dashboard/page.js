'use client';
import { useState } from 'react';
import Link from 'next/link';
import {
  Users, Calendar, Clock, CheckCircle, AlertCircle,
  FileText, Pill, Stethoscope, Plus, Search, ChevronRight,
  TrendingUp, IndianRupee, ShieldCheck, BadgeCheck, Bell,
  Phone, MessageSquare, Send, Sparkles, Check, X, RotateCcw,
  Activity, ArrowUpRight, BarChart3, Star, Download, Printer
} from 'lucide-react';
import { doctors, medicines, healthRecords } from '../../data/mockData';

export default function DoctorDashboardPage() {
  const doctor = doctors[0]; // Dr. Priya Sharma
  const [activeTab, setActiveTab] = useState('queue');
  const [queueFilter, setQueueFilter] = useState('all');
  const [activePatient, setActivePatient] = useState({
    id: 'PT-1042',
    name: 'Arun Verma',
    age: 48,
    gender: 'Male',
    phone: '+91 98451 23456',
    bloodGroup: 'B+',
    allergies: ['Penicillin', 'Sulfa drugs'],
    bp: '138/88 mmHg',
    pulse: '76 bpm',
    weight: '74 kg',
    hba1c: '6.7%',
    visitType: 'In-Person',
    token: 4,
    time: '04:30 PM',
    status: 'In Consultation',
    complaint: 'Routine follow-up for hypertension and mild chest heaviness on exertion.',
    otpVerified: true
  });

  // Mock Queue
  const [queue, setQueue] = useState([
    {
      id: 'PT-1042', token: 4, name: 'Arun Verma', age: 48, gender: 'M',
      time: '04:30 PM', type: 'In-Person', status: 'in-consult',
      complaint: 'Hypertension review & mild chest heaviness', otpVerified: true
    },
    {
      id: 'PT-1044', token: 6, name: 'Kavita Sundaram', age: 58, gender: 'F',
      time: '05:30 PM', type: 'In-Person', status: 'waiting',
      complaint: 'Post-angioplasty 6-month checkup & lipid profile review', otpVerified: true
    },
    {
      id: 'PT-1045', token: 7, name: 'Rohan Gupta', age: 42, gender: 'M',
      time: '06:00 PM', type: 'In-Person', status: 'waiting',
      complaint: 'ECG anomaly detected in executive health check', otpVerified: false
    },
    {
      id: 'PT-1040', token: 2, name: 'Sunil Rao', age: 62, gender: 'M',
      time: '03:30 PM', type: 'In-Person', status: 'completed',
      complaint: 'ECG regular, medication renewed for 3 months', otpVerified: true
    }
  ]);

  // Rx Medicines State
  const [rxList, setRxList] = useState([
    {
      id: 1,
      name: 'Atorvastatin (Atorva 10mg)',
      salt: 'Atorvastatin Calcium 10mg',
      dosage: '1-0-0',
      duration: '30 Days',
      instruction: 'After Dinner',
      genericAvailable: true,
      genericName: 'Jan Aushadhi Atorvastatin 10mg',
      useGeneric: true,
      savings: '₹380 saved'
    },
    {
      id: 2,
      name: 'Telmisartan (Telma 40mg)',
      salt: 'Telmisartan 40mg',
      dosage: '1-0-0',
      duration: '30 Days',
      instruction: 'Morning after breakfast',
      genericAvailable: true,
      genericName: 'Jan Aushadhi Telmisartan 40mg',
      useGeneric: true,
      savings: '₹290 saved'
    }
  ]);

  const [newMedName, setNewMedName] = useState('');
  const [newDosage, setNewDosage] = useState('1-0-1');
  const [newDuration, setNewDuration] = useState('15 Days');
  const [clinicalNotes, setClinicalNotes] = useState('Advised low sodium diet, 30 mins brisk walking daily. Repeat Lipid Profile & Serum Creatinine in 60 days.');
  const [rxIssued, setRxIssued] = useState(false);

  const addMedicine = () => {
    if (!newMedName.trim()) return;
    setRxList(prev => [
      ...prev,
      {
        id: Date.now(),
        name: newMedName,
        salt: 'Active pharmaceutical molecule',
        dosage: newDosage,
        duration: newDuration,
        instruction: 'After Food',
        genericAvailable: true,
        genericName: `Generic ${newMedName}`,
        useGeneric: true,
        savings: '₹180 saved'
      }
    ]);
    setNewMedName('');
  };

  const removeMed = (id) => {
    setRxList(prev => prev.filter(m => m.id !== id));
  };

  const toggleGeneric = (id) => {
    setRxList(prev => prev.map(m => m.id === id ? { ...m, useGeneric: !m.useGeneric } : m));
  };

  const handleIssueRx = () => {
    setRxIssued(true);
    setTimeout(() => {
      alert(`✅ Prescription signed & sent to ${activePatient.name}'s WhatsApp (+91 98451 23456) and saved in their Health Vault!`);
      setRxIssued(false);
    }, 1200);
  };

  // Slots & Availability State
  const [slotSessions, setSlotSessions] = useState({
    morning: doctor.slots.morning.map(time => ({ time, active: true })),
    afternoon: doctor.slots.afternoon.map(time => ({ time, active: true })),
    evening: doctor.slots.evening.map(time => ({ time, active: true })),
  });
  const [addingSession, setAddingSession] = useState(null);
  const [newSlotTime, setNewSlotTime] = useState('11:30');
  const [showEmergencyModal, setShowEmergencyModal] = useState(false);
  const [emergencyDate, setEmergencyDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split('T')[0];
  });
  const [emergencySession, setEmergencySession] = useState('Afternoon');
  const [emergencyReason, setEmergencyReason] = useState('');
  const [emergencyBlocks, setEmergencyBlocks] = useState([]);
  const [fees, setFees] = useState({
    consultation: doctor.fee,
    followUp: doctor.followUpFee,
  });
  const [scheduleNotice, setScheduleNotice] = useState('');

  const showNotice = (msg) => {
    setScheduleNotice(msg);
    setTimeout(() => setScheduleNotice(''), 3500);
  };

  const toggleSlot = (sessionKey, time) => {
    setSlotSessions(prev => ({
      ...prev,
      [sessionKey]: prev[sessionKey].map(s =>
        s.time === time ? { ...s, active: !s.active } : s
      ),
    }));
  };

  const formatTime12h = (hhmm) => {
    const [hStr, mStr] = hhmm.split(':');
    let h = parseInt(hStr, 10);
    const suffix = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return `${String(h).padStart(2, '0')}:${mStr} ${suffix}`;
  };

  const handleAddSlot = (sessionKey) => {
    if (!newSlotTime) return;
    const formatted = formatTime12h(newSlotTime);
    const exists = slotSessions[sessionKey].some(s => s.time === formatted);
    if (exists) {
      showNotice(`Slot ${formatted} already exists in ${sessionKey} session.`);
      return;
    }
    setSlotSessions(prev => ({
      ...prev,
      [sessionKey]: [...prev[sessionKey], { time: formatted, active: true }],
    }));
    setAddingSession(null);
    showNotice(`Added ${formatted} to ${sessionKey} session.`);
  };

  const handleApplyEmergencyBlock = (e) => {
    e.preventDefault();
    if (!emergencyDate) return;
    const block = {
      id: Date.now(),
      date: emergencyDate,
      session: emergencySession,
      reason: emergencyReason.trim() || 'Emergency / Unavailable',
    };
    setEmergencyBlocks(prev => [block, ...prev]);
    setEmergencyReason('');
    setShowEmergencyModal(false);
    showNotice(`Emergency block added for ${block.date} (${block.session}).`);
  };

  const removeEmergencyBlock = (id) => {
    setEmergencyBlocks(prev => prev.filter(b => b.id !== id));
    showNotice('Emergency block removed.');
  };

  const filteredQueue = queue.filter(p => {
    if (queueFilter === 'all') return true;
    if (queueFilter === 'waiting') return p.status === 'waiting' || p.status === 'in-consult';
    if (queueFilter === 'completed') return p.status === 'completed';
    return p.status === queueFilter;
  });

  return (
    <div className="doctor-portal">
      <div className="container">
        {/* Top Doctor Profile & Clinic Banner */}
        <div className="doctor-portal-header glass-card animate-fade-in-up">
          <div className="doc-main-info">
            <div className="doc-avatar-wrap">
              <img src={doctor.image} alt={doctor.name} className="doc-dashboard-avatar" />
              <span className="doc-online-dot" title="Online & In Session"></span>
            </div>
            <div className="doc-text-info">
              <div className="doc-name-badge">
                <h1>{doctor.name}</h1>
                <span className="doc-reg-badge"><BadgeCheck size={14} /> Reg: KMC-48291 (Verified)</span>
                <span className="clinic-type-badge">Cardiology OPD</span>
              </div>
              <p className="doc-clinic-name">
                <Stethoscope size={14} /> {doctor.clinic} • {doctor.clinicAddress}
              </p>
              <div className="doc-badges-row">
                <span className="doc-pill-tag">OPD Active: 09:00 AM - 07:00 PM</span>
                <span className="doc-pill-tag green-tag">0% Platform Commission Model</span>
              </div>
            </div>
          </div>

          <div className="doc-header-actions">
            <button className="btn btn-secondary btn-sm" onClick={() => alert('Break scheduled for 15 minutes. Front desk notified.')}>
              <Clock size={14} /> Take 15m Break
            </button>
            <button className="btn btn-primary btn-sm" onClick={() => alert('New walk-in patient token generated: Token #8')}>
              <Plus size={14} /> Issue Walk-in Token
            </button>
          </div>
        </div>

        {/* Doctor Stat Metric Cards */}
        <div className="doctor-stats-grid animate-fade-in-up stagger-1">
          <div className="doc-stat-card glass-card">
            <div className="stat-icon-circle blue-icon"><Users size={22} /></div>
            <div>
              <span className="stat-card-title">Today's Patients</span>
              <strong className="stat-card-number">{queue.length}</strong>
              <span className="stat-card-sub">In-Person Consultations</span>
            </div>
          </div>

          <div className="doc-stat-card glass-card highlight-revenue">
            <div className="stat-icon-circle emerald-icon"><IndianRupee size={22} /></div>
            <div>
              <span className="stat-card-title">Today's Revenue (100% Kept)</span>
              <strong className="stat-card-number">₹11,200</strong>
              <span className="stat-card-sub text-success">₹0 cut taken • Zero Commission</span>
            </div>
          </div>

          <div className="doc-stat-card glass-card">
            <div className="stat-icon-circle amber-icon"><Clock size={22} /></div>
            <div>
              <span className="stat-card-title">Avg Consultation</span>
              <strong className="stat-card-number">14 mins</strong>
              <span className="stat-card-sub">Wait Time: ~12 mins</span>
            </div>
          </div>

          <div className="doc-stat-card glass-card">
            <div className="stat-icon-circle purple-icon"><Star size={22} /></div>
            <div>
              <span className="stat-card-title">Verified Trust Score</span>
              <strong className="stat-card-number">4.9 ⭐</strong>
              <span className="stat-card-sub">812 OTP-verified reviews</span>
            </div>
          </div>
        </div>

        {/* Main Navigation Tabs */}
        <div className="doc-tabs-bar animate-fade-in-up stagger-2">
          <button
            className={`doc-tab ${activeTab === 'queue' ? 'active' : ''}`}
            onClick={() => setActiveTab('queue')}
          >
            <Users size={16} /> Live OPD Queue ({queue.filter(q => q.status !== 'completed').length})
          </button>
          <button
            className={`doc-tab ${activeTab === 'consultation' ? 'active' : ''}`}
            onClick={() => setActiveTab('consultation')}
          >
            <Stethoscope size={16} /> Smart Clinical Workspace & Rx
          </button>
          <button
            className={`doc-tab ${activeTab === 'schedule' ? 'active' : ''}`}
            onClick={() => setActiveTab('schedule')}
          >
            <Calendar size={16} /> Slots & Availability
          </button>
          <button
            className={`doc-tab ${activeTab === 'analytics' ? 'active' : ''}`}
            onClick={() => setActiveTab('analytics')}
          >
            <BarChart3 size={16} /> Zero-Commission Analytics
          </button>
          <button
            className={`doc-tab ${activeTab === 'reviews' ? 'active' : ''}`}
            onClick={() => setActiveTab('reviews')}
          >
            <ShieldCheck size={16} /> Verified Reviews Hub
          </button>
        </div>

        {/* TAB 1: LIVE OPD QUEUE */}
        {activeTab === 'queue' && (
          <div className="doc-tab-content animate-fade-in">
            <div className="queue-controls-bar">
              <div className="queue-filter-pills">
                <button className={`tag ${queueFilter === 'all' ? 'active' : ''}`} onClick={() => setQueueFilter('all')}>
                  All ({queue.length})
                </button>
                <button className={`tag ${queueFilter === 'waiting' ? 'active' : ''}`} onClick={() => setQueueFilter('waiting')}>
                  Active Queue ({queue.filter(p => p.status !== 'completed').length})
                </button>
                <button className={`tag ${queueFilter === 'completed' ? 'active' : ''}`} onClick={() => setQueueFilter('completed')}>
                  Completed ({queue.filter(p => p.status === 'completed').length})
                </button>
              </div>

              <div className="queue-legend">
                <span className="legend-item"><span className="dot dot-green"></span> In Session</span>
                <span className="legend-item"><span className="dot dot-amber"></span> In Waiting Lobby</span>
              </div>
            </div>

            <div className="queue-table-container glass-card">
              <table className="queue-table">
                <thead>
                  <tr>
                    <th>Token #</th>
                    <th>Patient Name</th>
                    <th>Appointment</th>
                    <th>Consultation Mode</th>
                    <th>Chief Complaint</th>
                    <th>Visit Verification</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredQueue.map((patient) => (
                    <tr key={patient.id} className={`queue-row ${patient.status === 'in-consult' ? 'active-consult-row' : ''}`}>
                      <td>
                        <span className="token-badge">#{patient.token}</span>
                      </td>
                      <td>
                        <div className="patient-name-cell">
                          <strong>{patient.name}</strong>
                          <span>{patient.age}y, {patient.gender} • ID: {patient.id}</span>
                        </div>
                      </td>
                      <td>
                        <div className="time-cell">
                          <Clock size={13} /> {patient.time}
                        </div>
                      </td>
                      <td>
                        <span className="badge badge-info">
                          <Stethoscope size={11} /> {patient.type}
                        </span>
                      </td>
                      <td className="complaint-cell">
                        {patient.complaint}
                      </td>
                      <td>
                        {patient.otpVerified ? (
                          <span className="verified-otp-badge" title="Checked in via 4-digit OTP at front desk">
                            <CheckCircle size={13} /> OTP Verified
                          </span>
                        ) : (
                          <span className="unverified-otp-badge">
                            <Clock size={13} /> Pending OTP
                          </span>
                        )}
                      </td>
                      <td>
                        {patient.status === 'in-consult' && <span className="status-pill status-in-consult">In Consultation</span>}
                        {patient.status === 'waiting' && <span className="status-pill status-waiting">Waiting in Lobby</span>}
                        {patient.status === 'completed' && <span className="status-pill status-completed">Completed</span>}
                      </td>
                      <td>
                        <div className="queue-action-btns">
                          {patient.status === 'completed' ? (
                            <button
                              className="btn btn-secondary btn-sm"
                              onClick={() => {
                                setActivePatient({ ...activePatient, name: patient.name, token: patient.token, complaint: patient.complaint, visitType: patient.type });
                                setActiveTab('consultation');
                              }}
                            >
                              <FileText size={13} /> View Rx
                            </button>
                          ) : (
                            <button
                              className="btn btn-primary btn-sm"
                              onClick={() => {
                                setActivePatient({ ...activePatient, name: patient.name, token: patient.token, complaint: patient.complaint, visitType: patient.type });
                                setActiveTab('consultation');
                              }}
                            >
                              <Stethoscope size={13} /> Open Workspace
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: SMART CLINICAL WORKSPACE & DIGITAL RX PAD */}
        {activeTab === 'consultation' && (
          <div className="doc-tab-content animate-fade-in">
            {/* Consultation Header Banner */}
            <div className="consultation-banner glass-card">
              <div className="patient-active-summary">
                <div className="patient-avatar-large">{activePatient.name.charAt(0)}</div>
                <div>
                  <div className="patient-header-row">
                    <h2>{activePatient.name}</h2>
                    <span className="token-badge">Token #{activePatient.token}</span>
                    <span className="badge badge-info">{activePatient.visitType}</span>
                    <span className="verified-otp-badge"><CheckCircle size={12} /> Checked-in with OTP</span>
                  </div>
                  <p className="patient-sub-vitals">
                    {activePatient.age} yrs • {activePatient.gender} • Blood Group: <strong>{activePatient.bloodGroup}</strong> • Phone: {activePatient.phone}
                  </p>
                </div>
              </div>

              <div className="patient-live-vitals">
                <div className="vital-box">
                  <span className="vital-label">Blood Pressure</span>
                  <strong className="vital-val alert-vital">{activePatient.bp}</strong>
                </div>
                <div className="vital-box">
                  <span className="vital-label">Pulse</span>
                  <strong className="vital-val">{activePatient.pulse}</strong>
                </div>
                <div className="vital-box">
                  <span className="vital-label">HbA1c</span>
                  <strong className="vital-val">{activePatient.hba1c}</strong>
                </div>
                <div className="vital-box">
                  <span className="vital-label">Known Allergies</span>
                  <strong className="vital-val text-danger">Penicillin</strong>
                </div>
              </div>
            </div>

            {/* Split Screen Workspace */}
            <div className="workspace-split-layout">
              {/* Left Column: Longitudinal EHR & Past History */}
              <div className="workspace-left-ehr glass-card">
                <div className="ehr-section-title">
                  <Activity size={18} />
                  <h3>Longitudinal EHR & Lab Biomarkers</h3>
                </div>

                {/* Trend Chart Mock */}
                <div className="biomarker-trend-card">
                  <div className="trend-header">
                    <span>Blood Pressure & Lipid Trend (Last 12 Months)</span>
                    <span className="trend-badge"><TrendingUp size={12} /> Improving with Therapy</span>
                  </div>
                  <div className="trend-bars">
                    <div className="trend-bar-col">
                      <div className="trend-bar-fill" style={{ height: '85%' }}></div>
                      <span>Nov 25</span>
                    </div>
                    <div className="trend-bar-col">
                      <div className="trend-bar-fill" style={{ height: '70%' }}></div>
                      <span>Feb 26</span>
                    </div>
                    <div className="trend-bar-col">
                      <div className="trend-bar-fill" style={{ height: '55%' }}></div>
                      <span>Jun 26</span>
                    </div>
                    <div className="trend-bar-col">
                      <div className="trend-bar-fill active-bar" style={{ height: '42%' }}></div>
                      <span>Today</span>
                    </div>
                  </div>
                </div>

                {/* Past Prescriptions & Tests */}
                <div className="ehr-history-list">
                  <h4>Previous Medical Records in Health Vault</h4>
                  <div className="history-item">
                    <div className="history-icon"><FileText size={16} /></div>
                    <div className="history-info">
                      <strong>Lipid Profile & Serum Electrolytes</strong>
                      <span>Sep 8, 2026 • SRL Diagnostics • Total Cholesterol: 215 mg/dL</span>
                    </div>
                    <button className="btn btn-ghost btn-sm"><Download size={13} /></button>
                  </div>
                  <div className="history-item">
                    <div className="history-icon"><FileText size={16} /></div>
                    <div className="history-info">
                      <strong>ECG 12-Lead Summary</strong>
                      <span>Aug 14, 2026 • Normal Sinus Rhythm</span>
                    </div>
                    <button className="btn btn-ghost btn-sm"><Download size={13} /></button>
                  </div>
                </div>
              </div>

              {/* Right Column: Intelligent Digital Rx Pad */}
              <div className="workspace-right-rx glass-card">
                <div className="rx-pad-header">
                  <div className="rx-pad-title">
                    <Pill size={18} />
                    <h3>Intelligent Digital Rx Pad (Molecule Engine)</h3>
                  </div>
                  <span className="generic-auto-badge">
                    <Sparkles size={12} /> Generic Savings Optimizer Active
                  </span>
                </div>

                {/* Chief Diagnosis Input */}
                <div className="rx-input-group">
                  <label>Provisional Diagnosis / Clinical Assessment</label>
                  <input
                    type="text"
                    className="input"
                    defaultValue="Essential Hypertension (Grade 1) with Hyperlipidemia"
                  />
                </div>

                {/* Prescribed Medications Table */}
                <div className="rx-medicines-section">
                  <label>Prescribed Medicines ({rxList.length})</label>
                  <div className="rx-items-list">
                    {rxList.map(item => (
                      <div key={item.id} className="rx-item-card">
                        <div className="rx-item-top">
                          <div>
                            <strong>{item.name}</strong>
                            <span className="rx-salt-name">{item.salt}</span>
                          </div>
                          <div className="rx-item-dosage-badges">
                            <span className="dosage-pill">{item.dosage}</span>
                            <span className="duration-pill">{item.duration}</span>
                            <button className="btn-remove-med" onClick={() => removeMed(item.id)}><X size={14} /></button>
                          </div>
                        </div>

                        {/* Generic Alternative Switch */}
                        <div className="rx-generic-banner">
                          <div className="generic-desc">
                            <CheckCircle size={14} color="#059669" />
                            <span>Generic Equivalent: <strong>{item.genericName}</strong> ({item.savings})</span>
                          </div>
                          <label className="toggle-label">
                            <input
                              type="checkbox"
                              checked={item.useGeneric}
                              onChange={() => toggleGeneric(item.id)}
                            />
                            <span>Prescribe Generic</span>
                          </label>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Add Medicine Bar */}
                  <div className="add-med-row">
                    <input
                      type="text"
                      className="input"
                      placeholder="Type brand or salt (e.g. Amlodipine 5mg, Rosuvastatin)..."
                      value={newMedName}
                      onChange={(e) => setNewMedName(e.target.value)}
                    />
                    <select
                      className="sort-select"
                      value={newDosage}
                      onChange={(e) => setNewDosage(e.target.value)}
                    >
                      <option value="1-0-0">1-0-0 (Morning)</option>
                      <option value="0-0-1">0-0-1 (Night)</option>
                      <option value="1-0-1">1-0-1 (Twice)</option>
                      <option value="1-1-1">1-1-1 (Thrice)</option>
                    </select>
                    <select
                      className="sort-select"
                      value={newDuration}
                      onChange={(e) => setNewDuration(e.target.value)}
                    >
                      <option value="7 Days">7 Days</option>
                      <option value="15 Days">15 Days</option>
                      <option value="30 Days">30 Days</option>
                      <option value="90 Days">90 Days</option>
                    </select>
                    <button className="btn btn-secondary btn-sm" onClick={addMedicine}>
                      <Plus size={14} /> Add
                    </button>
                  </div>
                </div>

                {/* Drug-Drug Allergy Safety Shield Alert */}
                <div className="drug-safety-shield">
                  <ShieldCheck size={16} />
                  <span>AI Safety Engine: 0 Contraindications Detected with Patient's Penicillin Allergy.</span>
                </div>

                {/* Doctor Advice & Clinical Instructions */}
                <div className="rx-input-group">
                  <label>Dietary & Lifestyle Advice</label>
                  <textarea
                    className="input"
                    rows={2}
                    value={clinicalNotes}
                    onChange={(e) => setClinicalNotes(e.target.value)}
                  />
                </div>

                {/* Follow up interval */}
                <div className="followup-interval-row">
                  <div className="interval-label">
                    <Clock size={15} />
                    <span>Automated WhatsApp Recall Reminder:</span>
                  </div>
                  <select className="sort-select">
                    <option>Review after 15 Days</option>
                    <option>Review after 30 Days</option>
                    <option>Review after 3 Months</option>
                  </select>
                </div>

                {/* Sign & Issue Footer */}
                <div className="rx-footer-actions">
                  <button className="btn btn-secondary" onClick={() => window.print()}>
                    <Printer size={15} /> Print Copy
                  </button>
                  <button
                    className="btn btn-primary btn-lg"
                    onClick={handleIssueRx}
                    disabled={rxIssued}
                  >
                    {rxIssued ? (
                      <><Clock size={16} /> Signing & Sending...</>
                    ) : (
                      <><Send size={16} /> Sign & Send Rx via WhatsApp + Vault</>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: SLOTS & AVAILABILITY */}
        {activeTab === 'schedule' && (
          <div className="doc-tab-content animate-fade-in">
            <div className="schedule-layout glass-card">
              <div className="schedule-header">
                <div>
                  <h3>Manage Consultation Timings & Slot Availability</h3>
                  <p>Click any time slot to turn it ON/OFF. Changes sync immediately to patient search.</p>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setShowEmergencyModal(true)}
                >
                  <AlertCircle size={14} /> Block Emergency Hours
                </button>
              </div>

              {scheduleNotice && (
                <div className="schedule-notice animate-fade-in">
                  <CheckCircle size={15} />
                  <span>{scheduleNotice}</span>
                </div>
              )}

              <div className="slots-editor-grid">
                {[
                  { key: 'morning', title: '🌅 Morning Session (09:00 AM - 12:00 PM)', defaultTime: '11:30' },
                  { key: 'afternoon', title: '☀️ Afternoon Session (02:00 PM - 04:00 PM)', defaultTime: '15:45' },
                  { key: 'evening', title: '🌙 Evening Session (05:00 PM - 07:30 PM)', defaultTime: '19:30' },
                ].map(session => (
                  <div key={session.key} className="slot-time-block">
                    <h4>{session.title}</h4>
                    <div className="slots-pill-group">
                      {slotSessions[session.key].map(slot => (
                        <button
                          key={slot.time}
                          type="button"
                          className={`slot-chip ${slot.active ? 'active' : 'inactive'}`}
                          onClick={() => toggleSlot(session.key, slot.time)}
                          title={slot.active ? 'Click to disable this slot' : 'Click to enable this slot'}
                        >
                          {slot.time} {slot.active ? <Check size={12} /> : <X size={12} />}
                        </button>
                      ))}

                      {addingSession === session.key ? (
                        <div className="add-slot-inline">
                          <input
                            type="time"
                            className="slot-time-input"
                            value={newSlotTime}
                            onChange={(e) => setNewSlotTime(e.target.value)}
                          />
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => handleAddSlot(session.key)}
                          >
                            Add
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => setAddingSession(null)}
                          >
                            <X size={14} />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          className="slot-chip add-slot"
                          onClick={() => {
                            setNewSlotTime(session.defaultTime);
                            setAddingSession(session.key);
                          }}
                        >
                          + Add Slot
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Active Emergency Blocks List */}
              {emergencyBlocks.length > 0 && (
                <div className="emergency-blocks-section">
                  <h4><AlertCircle size={15} /> Active Emergency Blocks ({emergencyBlocks.length})</h4>
                  <div className="emergency-blocks-list">
                    {emergencyBlocks.map(block => (
                      <div key={block.id} className="emergency-block-item">
                        <div className="emergency-block-info">
                          <strong>{block.date} — {block.session}</strong>
                          <span>{block.reason}</span>
                        </div>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => removeEmergencyBlock(block.id)}
                          title="Remove block"
                        >
                          <X size={14} /> Unblock
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Fee Configuration */}
              <div className="fee-config-section">
                <h4>Clinic Consultation Fee Structure</h4>
                <div className="fee-inputs-row">
                  <div className="fee-field">
                    <label>First Consultation Fee (₹)</label>
                    <input
                      type="number"
                      className="input"
                      value={fees.consultation}
                      onChange={(e) => setFees(prev => ({ ...prev, consultation: e.target.value }))}
                    />
                  </div>
                  <div className="fee-field">
                    <label>Follow-up Visit Fee (₹)</label>
                    <input
                      type="number"
                      className="input"
                      value={fees.followUp}
                      onChange={(e) => setFees(prev => ({ ...prev, followUp: e.target.value }))}
                    />
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => showNotice('Fee structure updated successfully!')}
                  >
                    Save Changes
                  </button>
                </div>
              </div>
            </div>

            {/* Block Emergency Hours Modal */}
            {showEmergencyModal && (
              <div className="modal-overlay" onClick={() => setShowEmergencyModal(false)}>
                <div className="modal-container emergency-block-modal glass-card" onClick={(e) => e.stopPropagation()}>
                  <div className="modal-header">
                    <div className="modal-title-row">
                      <div className="modal-icon-badge" style={{ background: 'rgba(239, 68, 68, 0.12)', color: '#EF4444' }}>
                        <AlertCircle size={20} />
                      </div>
                      <div>
                        <h2>Block Emergency Hours</h2>
                        <p className="modal-subtitle">Patients won&apos;t be able to book during this window</p>
                      </div>
                    </div>
                    <button type="button" className="modal-close-btn" onClick={() => setShowEmergencyModal(false)}>
                      <X size={20} />
                    </button>
                  </div>

                  <form className="emergency-block-form" onSubmit={handleApplyEmergencyBlock}>
                    <div className="rx-input-group">
                      <label>Select Date</label>
                      <input
                        type="date"
                        className="input"
                        value={emergencyDate}
                        onChange={(e) => setEmergencyDate(e.target.value)}
                        required
                      />
                    </div>
                    <div className="rx-input-group">
                      <label>Session to Block</label>
                      <select
                        className="input"
                        value={emergencySession}
                        onChange={(e) => setEmergencySession(e.target.value)}
                      >
                        <option value="Morning">Morning (09:00 AM - 12:00 PM)</option>
                        <option value="Afternoon">Afternoon (02:00 PM - 04:00 PM)</option>
                        <option value="Evening">Evening (05:00 PM - 07:30 PM)</option>
                        <option value="Full Day">Full Day</option>
                      </select>
                    </div>
                    <div className="rx-input-group">
                      <label>Reason (optional)</label>
                      <input
                        type="text"
                        className="input"
                        placeholder="e.g., Emergency surgery, hospital duty..."
                        value={emergencyReason}
                        onChange={(e) => setEmergencyReason(e.target.value)}
                      />
                    </div>
                    <div className="emergency-modal-actions">
                      <button type="button" className="btn btn-secondary" onClick={() => setShowEmergencyModal(false)}>
                        Cancel
                      </button>
                      <button type="submit" className="btn btn-primary">
                        Apply Emergency Block
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: ZERO-COMMISSION FINANCIALS */}
        {activeTab === 'analytics' && (
          <div className="doc-tab-content animate-fade-in">
            <div className="analytics-overview-grid">
              <div className="analytics-card glass-card">
                <span className="card-label">Monthly Gross Consultation Revenue</span>
                <strong className="card-big-num">₹2,48,000</strong>
                <span className="card-sub text-success">100% Direct Payout to Clinic Bank Account</span>
              </div>

              <div className="analytics-card glass-card highlight-savings">
                <span className="card-label">Money Saved vs Practo's 25% Cut</span>
                <strong className="card-big-num text-success">₹62,000</strong>
                <span className="card-sub">Saved this month with HealthBridge 0% Commission Policy!</span>
              </div>

              <div className="analytics-card glass-card">
                <span className="card-label">Patient Retention Rate</span>
                <strong className="card-big-num">82%</strong>
                <span className="card-sub">Zero competitor cross-selling or patient poaching</span>
              </div>
            </div>

            {/* Payout Settlements Table */}
            <div className="payouts-table-card glass-card">
              <h3>Recent Instant Bank Settlements</h3>
              <table className="queue-table">
                <thead>
                  <tr>
                    <th>Settlement ID</th>
                    <th>Date</th>
                    <th>Consultations</th>
                    <th>Gross Amount</th>
                    <th>Platform Fee</th>
                    <th>Net Settled</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td><strong>#SETT-98421</strong></td>
                    <td>Sep 16, 2026</td>
                    <td>14 Consultations</td>
                    <td>₹11,200</td>
                    <td>₹0 (0%)</td>
                    <td className="text-success font-bold">₹11,200</td>
                    <td><span className="status-pill status-completed">Settled (IMPS)</span></td>
                  </tr>
                  <tr>
                    <td><strong>#SETT-98420</strong></td>
                    <td>Sep 15, 2026</td>
                    <td>16 Consultations</td>
                    <td>₹12,800</td>
                    <td>₹0 (0%)</td>
                    <td className="text-success font-bold">₹12,800</td>
                    <td><span className="status-pill status-completed">Settled (IMPS)</span></td>
                  </tr>
                  <tr>
                    <td><strong>#SETT-98419</strong></td>
                    <td>Sep 14, 2026</td>
                    <td>12 Consultations</td>
                    <td>₹9,600</td>
                    <td>₹0 (0%)</td>
                    <td className="text-success font-bold">₹9,600</td>
                    <td><span className="status-pill status-completed">Settled (IMPS)</span></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 5: 100% VERIFIED REVIEWS HUB */}
        {activeTab === 'reviews' && (
          <div className="doc-tab-content animate-fade-in">
            <div className="reviews-hub-header glass-card">
              <div>
                <h3>100% OTP-Verified Patient Reviews</h3>
                <p>Every single review is linked to a completed clinical visit token. Zero unverified slander or fake competitor astroturfing.</p>
              </div>
              <div className="reputation-score-badge">
                <strong>4.9 / 5.0</strong>
                <span>812 Total Verified Reviews</span>
              </div>
            </div>

            <div className="doctor-reviews-list">
              <div className="doctor-review-card glass-card">
                <div className="review-top-row">
                  <div className="reviewer-info">
                    <strong>Ramesh K. (Verified Visit)</strong>
                    <span className="otp-pill"><CheckCircle size={12} /> Visit Token #2 • Aug 28, 2026</span>
                  </div>
                  <div className="star-rating">⭐⭐⭐⭐⭐ 5.0</div>
                </div>
                <p className="review-comment">
                  "Dr. Priya explained my angiography results with utmost clarity. She gave me generic alternatives for my cardiac medicines which reduced my monthly prescription bill by ₹1,400! Very compassionate and punctual."
                </p>
                <div className="doctor-reply-box">
                  <strong>Dr. Priya Sharma's Response:</strong>
                  <p>"Thank you Ramesh. Glad to know your recovery is going strong. Make sure to stay regular with your walking routine."</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
