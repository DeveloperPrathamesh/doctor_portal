'use client';
import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { Bot, Send, User, AlertCircle, ArrowRight, Stethoscope, Clock, Shield, Sparkles } from 'lucide-react';
import { symptoms, doctors } from '../../data/mockData';

const aiResponses = {
  greeting: {
    text: "Hi! I'm your AI Health Navigator 🤖. Tell me your symptoms, and I'll help you find the right specialist. You can describe your symptoms in detail or pick from common ones below.",
    type: 'bot'
  },
  analyzing: { text: "Analyzing your symptoms...", type: 'bot', loading: true },
};

export default function AINavigatorPage() {
  const [messages, setMessages] = useState([aiResponses.greeting]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [diagnosis, setDiagnosis] = useState(null);
  const chatEndRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const handleSend = (text = input) => {
    if (!text.trim()) return;
    const userMsg = { text: text.trim(), type: 'user' };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    // Simulate AI analysis
    setTimeout(() => {
      const matchedSymptom = symptoms.find(s =>
        text.toLowerCase().includes(s.name.toLowerCase())
      );

      const urgency = matchedSymptom?.urgency || 'medium';
      const specialty = matchedSymptom?.suggestedSpecialty || 'General Physician';
      const urgencyMap = {
        low: { emoji: '🟢', label: 'Low', color: '#10B981', desc: 'You can schedule a visit within the next few days.' },
        medium: { emoji: '🟡', label: 'Medium', color: '#F59E0B', desc: 'Consider seeing a doctor within 24-48 hours.' },
        high: { emoji: '🔴', label: 'High', color: '#EF4444', desc: 'Please seek medical attention as soon as possible.' }
      };

      const urgencyInfo = urgencyMap[urgency];
      const matchedDoctors = doctors.filter(d =>
        d.specialty.toLowerCase().includes(specialty.toLowerCase().split(' ')[0]) ||
        d.tags.some(t => t.toLowerCase().includes(text.toLowerCase().split(' ')[0]))
      ).slice(0, 2);

      if (matchedDoctors.length === 0) {
        matchedDoctors.push(doctors[0], doctors[3]);
      }

      setIsTyping(false);
      setDiagnosis({ urgency: urgencyInfo, specialty, doctors: matchedDoctors });

      setMessages(prev => [...prev, {
        text: `Based on your symptoms, I recommend seeing a **${specialty}**.`,
        type: 'bot',
        urgency: urgencyInfo,
        specialty,
        matchedDoctors
      }]);
    }, 2000);
  };

  const quickSymptoms = ['Chest Pain', 'Headache', 'Skin Rash', 'Back Pain', 'Fever', 'Breathing Difficulty'];

  return (
    <div className="ai-page">
      <div className="container">
        <div className="ai-layout">
          {/* Left Info Panel */}
          <div className="ai-info animate-fade-in-up">
            <div className="ai-info-header">
              <div className="ai-icon-big">
                <Bot size={32} />
              </div>
              <h1>AI Health <span className="text-gradient">Navigator</span></h1>
              <p>Describe your symptoms and get instant guidance on which specialist to see.</p>
            </div>

            <div className="ai-features">
              <div className="ai-feature">
                <Sparkles size={18} />
                <div>
                  <strong>Smart Analysis</strong>
                  <span>AI-powered symptom assessment</span>
                </div>
              </div>
              <div className="ai-feature">
                <Shield size={18} />
                <div>
                  <strong>Private & Secure</strong>
                  <span>Your data is never stored</span>
                </div>
              </div>
              <div className="ai-feature">
                <Clock size={18} />
                <div>
                  <strong>Under 2 Minutes</strong>
                  <span>Get recommendations fast</span>
                </div>
              </div>
              <div className="ai-feature">
                <Stethoscope size={18} />
                <div>
                  <strong>Doctor Matching</strong>
                  <span>Directly book recommended specialists</span>
                </div>
              </div>
            </div>

            <div className="ai-disclaimer">
              <AlertCircle size={14} />
              <span>This is not a medical diagnosis. Always consult a qualified healthcare professional for medical advice.</span>
            </div>
          </div>

          {/* Chat Panel */}
          <div className="ai-chat-panel glass-card animate-fade-in-up stagger-2">
            {/* Chat Messages */}
            <div className="ai-chat-messages">
              {messages.map((msg, i) => (
                <div key={i} className={`chat-msg ${msg.type === 'bot' ? 'bot' : 'user'}`}>
                  {msg.type === 'bot' && (
                    <div className="msg-avatar bot-avatar"><Bot size={16} /></div>
                  )}
                  <div className="msg-content">
                    <p>{msg.text}</p>

                    {/* Urgency Assessment */}
                    {msg.urgency && (
                      <div className="urgency-card" style={{ borderLeftColor: msg.urgency.color }}>
                        <div className="urgency-header">
                          <span className="urgency-emoji">{msg.urgency.emoji}</span>
                          <strong>Urgency: {msg.urgency.label}</strong>
                        </div>
                        <p>{msg.urgency.desc}</p>
                        <p className="recommended-spec">
                          Recommended Specialist: <strong>{msg.specialty}</strong>
                        </p>
                      </div>
                    )}

                    {/* Matched Doctors */}
                    {msg.matchedDoctors && msg.matchedDoctors.length > 0 && (
                      <div className="matched-doctors">
                        <p className="match-title">Recommended Doctors:</p>
                        {msg.matchedDoctors.map(doc => (
                          <Link href={`/doctors/${doc.id}`} key={doc.id} className="match-doctor-card">
                            <img src={doc.image} alt={doc.name} />
                            <div className="match-doc-info">
                              <strong>{doc.name}</strong>
                              <span>{doc.specialty} • {doc.experience} yrs • ₹{doc.fee}</span>
                              <span className="match-rating">⭐ {doc.rating} ({doc.verifiedReviews} reviews)</span>
                            </div>
                            <ArrowRight size={16} />
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                  {msg.type === 'user' && (
                    <div className="msg-avatar user-avatar"><User size={16} /></div>
                  )}
                </div>
              ))}

              {isTyping && (
                <div className="chat-msg bot">
                  <div className="msg-avatar bot-avatar"><Bot size={16} /></div>
                  <div className="msg-content">
                    <div className="typing-indicator">
                      <span></span><span></span><span></span>
                    </div>
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Quick Symptoms */}
            {messages.length <= 1 && (
              <div className="quick-symptoms">
                <p>Common symptoms:</p>
                <div className="quick-symptom-list">
                  {quickSymptoms.map(s => (
                    <button key={s} className="tag" onClick={() => handleSend(s)}>{s}</button>
                  ))}
                </div>
              </div>
            )}

            {/* Chat Input */}
            <div className="ai-chat-input">
              <input
                type="text"
                placeholder="Describe your symptoms..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                id="symptom-input"
              />
              <button className="send-btn" onClick={() => handleSend()} disabled={!input.trim()} id="send-symptom">
                <Send size={18} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
