'use client';
import { useState } from 'react';
import Link from 'next/link';
import {
  Search, Pill, ArrowRight, AlertTriangle, Truck, ShieldCheck, TrendingDown,
  Package, Star, ChevronDown, ChevronUp, Filter, Tag
} from 'lucide-react';
import { medicines } from '../../data/mockData';

export default function PharmacyPage() {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [expandedMedicine, setExpandedMedicine] = useState(null);

  const categories = ['All', ...new Set(medicines.map(m => m.category))];

  const filteredMedicines = medicines.filter(m => {
    if (selectedCategory !== 'All' && m.category !== selectedCategory) return false;
    if (search && !m.name.toLowerCase().includes(search.toLowerCase()) &&
        !m.brand.toLowerCase().includes(search.toLowerCase()) &&
        !m.category.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const totalSavings = medicines.reduce((sum, m) => sum + (m.brandPrice - m.genericPrice), 0);

  return (
    <div className="pharmacy-page">
      <div className="container">
        {/* Header */}
        <div className="page-header animate-fade-in-up">
          <h1>Smart <span className="text-gradient">Pharmacy</span></h1>
          <p>Compare prices, discover generic alternatives, and save up to 85% on your medicines</p>
        </div>

        {/* Savings Banner */}
        <div className="savings-banner glass-card animate-fade-in-up stagger-2">
          <div className="savings-content">
            <TrendingDown size={24} />
            <div>
              <h3>Average Savings with Generics</h3>
              <p>Switch to generic alternatives and save <strong>₹{totalSavings}</strong> on just {medicines.length} medicines!</p>
            </div>
          </div>
          <div className="savings-badges">
            <div className="save-stat">
              <span className="save-num">85%</span>
              <span className="save-label">Max Savings</span>
            </div>
            <div className="save-stat">
              <span className="save-num">Same</span>
              <span className="save-label">Quality</span>
            </div>
            <div className="save-stat">
              <span className="save-num">FDA</span>
              <span className="save-label">Approved</span>
            </div>
          </div>
        </div>

        {/* Search & Filters */}
        <div className="pharmacy-controls animate-fade-in-up stagger-3">
          <div className="input-group" style={{ flex: 1 }}>
            <Search size={18} className="input-icon" />
            <input
              className="input"
              type="text"
              placeholder="Search medicines, brands, categories..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              id="medicine-search"
            />
          </div>
          <div className="category-tags">
            {categories.map(cat => (
              <button
                key={cat}
                className={`tag ${selectedCategory === cat ? 'active' : ''}`}
                onClick={() => setSelectedCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Medicine Cards */}
        <div className="medicines-list">
          {filteredMedicines.map((med, i) => (
            <div key={med.id} className="medicine-card glass-card animate-fade-in-up" style={{ animationDelay: `${i * 0.1}s` }}>
              <div className="med-main">
                <div className="med-info">
                  <div className="med-header">
                    <h3>{med.name}</h3>
                    {med.prescription && (
                      <span className="badge badge-warning">℞ Prescription</span>
                    )}
                  </div>
                  <p className="med-category">
                    <Tag size={12} /> {med.category}
                  </p>
                  <p className="med-manufacturer">{med.manufacturer}</p>
                </div>

                <div className="med-pricing">
                  <div className="price-compare">
                    <div className="price-brand">
                      <span className="price-label">Brand ({med.brand})</span>
                      <span className="price-value brand-price">₹{med.brandPrice}</span>
                    </div>
                    <ArrowRight size={18} className="price-arrow" />
                    <div className="price-generic">
                      <span className="price-label">Generic ({med.generic})</span>
                      <span className="price-value generic-price">₹{med.genericPrice}</span>
                    </div>
                    <div className="savings-badge-card">
                      <TrendingDown size={14} />
                      <span>Save {med.savings}%</span>
                    </div>
                  </div>
                </div>

                <div className="med-actions">
                  <div className="med-delivery">
                    <Truck size={14} />
                    <span>{med.deliveryTime}</span>
                  </div>
                  <div className="med-btns">
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={() => setExpandedMedicine(expandedMedicine === med.id ? null : med.id)}
                    >
                      {expandedMedicine === med.id ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                      Alternatives
                    </button>
                    <button className="btn btn-primary btn-sm" id={`add-cart-${med.id}`}>
                      <Package size={14} /> Add to Cart
                    </button>
                  </div>
                </div>
              </div>

              {/* Expanded: Alternatives & Interactions */}
              {expandedMedicine === med.id && (
                <div className="med-expanded animate-fade-in">
                  <div className="med-alternatives">
                    <h4>All Generic Alternatives</h4>
                    <div className="alt-list">
                      {med.alternatives.map((alt, j) => (
                        <div key={j} className="alt-item">
                          <div className="alt-info">
                            <strong>{alt.name}</strong>
                            <span>{alt.manufacturer}</span>
                          </div>
                          <div className="alt-price">
                            <span className="alt-price-val">₹{alt.price}</span>
                            <span className="alt-savings">Save {Math.round((1 - alt.price / med.brandPrice) * 100)}%</span>
                          </div>
                          <button className="btn btn-secondary btn-sm">Add</button>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="med-interactions">
                    <h4><AlertTriangle size={14} /> Important Information</h4>
                    <ul>
                      {med.interactions.map((int, j) => (
                        <li key={j}>{int}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        {filteredMedicines.length === 0 && (
          <div className="no-results">
            <Pill size={48} />
            <h3>No medicines found</h3>
            <p>Try a different search term</p>
          </div>
        )}
      </div>
    </div>
  );
}
