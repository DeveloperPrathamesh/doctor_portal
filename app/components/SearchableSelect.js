'use client';
import { useState, useRef, useEffect, useMemo } from 'react';
import { Search, ChevronDown, Plus, Check } from 'lucide-react';

export default function SearchableSelect({
  id,
  options = [],
  value = '',
  onChange,
  placeholder = 'Search or select...',
  addNewLabel = 'Add',
  invalid = false,
  required = false,
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState(value);
  const wrapRef = useRef(null);

  useEffect(() => {
    setQuery(value || '');
  }, [value]);

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const trimmedQuery = query.trim();

  const filtered = useMemo(() => {
    if (!trimmedQuery) return options;
    const q = trimmedQuery.toLowerCase();
    return options.filter((opt) => opt.toLowerCase().includes(q));
  }, [options, trimmedQuery]);

  const exactMatchExists = useMemo(() => {
    if (!trimmedQuery) return true;
    const q = trimmedQuery.toLowerCase();
    return options.some((opt) => opt.toLowerCase() === q);
  }, [options, trimmedQuery]);

  const selectValue = (nextVal) => {
    setQuery(nextVal);
    onChange(nextVal);
    setOpen(false);
  };

  return (
    <div className="searchable-select" ref={wrapRef}>
      <div className="auth-input-wrap">
        <Search size={15} className="auth-input-icon" />
        <input
          id={id}
          type="text"
          className={`auth-input has-icon has-toggle ${invalid ? 'is-invalid' : ''}`}
          placeholder={placeholder}
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            const val = e.target.value;
            setQuery(val);
            onChange(val);
            setOpen(true);
          }}
          autoComplete="off"
          required={required}
          role="combobox"
          aria-expanded={open}
          aria-autocomplete="list"
        />
        <button
          type="button"
          className="auth-eye-btn"
          onClick={() => setOpen((prev) => !prev)}
          aria-label={open ? 'Close options' : 'Open options'}
        >
          <ChevronDown
            size={16}
            style={{
              transform: open ? 'rotate(180deg)' : 'rotate(0deg)',
              transition: 'transform 150ms ease',
            }}
          />
        </button>
      </div>

      {open && (
        <div className="searchable-menu" role="listbox">
          {filtered.map((opt) => {
            const isSelected = opt.toLowerCase() === (value || '').trim().toLowerCase();
            return (
              <button
                key={opt}
                type="button"
                role="option"
                aria-selected={isSelected}
                className={`searchable-option ${isSelected ? 'selected' : ''}`}
                onClick={() => selectValue(opt)}
              >
                <span>{opt}</span>
                {isSelected && <Check size={14} />}
              </button>
            );
          })}

          {!exactMatchExists && trimmedQuery && (
            <button
              type="button"
              className="searchable-option add-new"
              onClick={() => selectValue(trimmedQuery)}
            >
              <Plus size={14} />
              <span>
                {addNewLabel} &ldquo;{trimmedQuery}&rdquo;
              </span>
            </button>
          )}

          {filtered.length === 0 && !trimmedQuery && (
            <div className="searchable-empty">No options available</div>
          )}
        </div>
      )}
    </div>
  );
}
