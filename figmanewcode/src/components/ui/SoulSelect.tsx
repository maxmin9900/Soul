import { useState, useRef, useEffect } from 'react';
import { useApp } from '../../context/AppContext';

export interface SelectOption {
  value: string;
  label: string;
  labelFa?: string;
  disabled?: boolean;
}

interface SoulSelectProps {
  value: string;
  onChange: (v: string) => void;
  options: SelectOption[];
  placeholder?: string;
  placeholderFa?: string;
  disabled?: boolean;
  error?: boolean;
  searchable?: boolean;
  small?: boolean;
}

export function SoulSelect({
  value, onChange, options,
  placeholder = '—', placeholderFa,
  disabled, error, searchable, small,
}: SoulSelectProps) {
  const { language, dir } = useApp();
  const fa = language === 'fa';
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const rootRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function handler(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
        setSearch('');
      }
    }
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => {
    if (open && searchable) {
      setTimeout(() => searchRef.current?.focus(), 0);
    }
  }, [open, searchable]);

  const selected = options.find(o => o.value === value);
  const displayLabel = selected
    ? (fa && selected.labelFa ? selected.labelFa : selected.label)
    : (fa ? (placeholderFa ?? placeholder) : placeholder);
  const isPlaceholder = !selected;

  const filtered = searchable && search
    ? options.filter(o => {
        const lbl = fa && o.labelFa ? o.labelFa : o.label;
        return lbl.toLowerCase().includes(search.toLowerCase());
      })
    : options;

  const py = small ? '5px' : '8px';
  const fs = small ? 12 : 13;

  return (
    <div ref={rootRef} style={{ position: 'relative', width: '100%', direction: dir }}>
      {/* Trigger */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setOpen(o => !o)}
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: `${py} 12px`,
          borderRadius: 10,
          fontSize: fs,
          background: 'var(--soul-elevated)',
          border: `1px solid ${error ? '#dc2626' : open ? 'var(--soul-primary)' : 'var(--soul-border)'}`,
          color: isPlaceholder ? 'var(--soul-text-muted)' : 'var(--soul-text)',
          cursor: disabled ? 'not-allowed' : 'pointer',
          opacity: disabled ? 0.5 : 1,
          outline: 'none',
          textAlign: dir === 'rtl' ? 'right' : 'left',
          boxShadow: open ? '0 0 0 3px color-mix(in srgb, var(--soul-primary) 15%, transparent)' : 'none',
          transition: 'border-color 0.15s, box-shadow 0.15s',
          boxSizing: 'border-box',
        }}
      >
        <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {displayLabel}
        </span>
        <svg
          width="12" height="12" viewBox="0 0 24 24" fill="none"
          stroke="currentColor" strokeWidth="2.5"
          style={{
            flexShrink: 0,
            color: 'var(--soul-text-muted)',
            transform: open ? 'rotate(180deg)' : 'none',
            transition: 'transform 0.15s',
          }}
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>

      {/* Panel */}
      {open && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 4px)',
            left: 0, right: 0,
            background: 'var(--soul-card)',
            border: '1px solid var(--soul-border)',
            borderRadius: 12,
            boxShadow: '0 12px 40px rgba(0,0,0,0.28), 0 2px 8px rgba(0,0,0,0.12)',
            zIndex: 300,
            maxHeight: 240,
            display: 'flex',
            flexDirection: 'column',
            backdropFilter: 'blur(20px)',
            overflow: 'hidden',
          }}
        >
          {searchable && (
            <div style={{ padding: '8px 8px 4px', borderBottom: '1px solid var(--soul-border)' }}>
              <input
                ref={searchRef}
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder={fa ? 'جستجو…' : 'Search…'}
                style={{
                  width: '100%', padding: '6px 10px', borderRadius: 8, fontSize: 12,
                  background: 'var(--soul-elevated)', border: '1px solid var(--soul-border)',
                  color: 'var(--soul-text)', outline: 'none', boxSizing: 'border-box',
                  direction: dir as 'ltr' | 'rtl',
                }}
              />
            </div>
          )}
          <div style={{ overflowY: 'auto', padding: 4 }}>
            {filtered.length === 0 ? (
              <div style={{ padding: '12px', fontSize: 12, color: 'var(--soul-text-muted)', textAlign: 'center' }}>
                {fa ? 'موردی یافت نشد' : 'No options'}
              </div>
            ) : filtered.map(o => {
              const label = fa && o.labelFa ? o.labelFa : o.label;
              const isSel = o.value === value;
              return (
                <OptionRow
                  key={o.value}
                  label={label}
                  selected={isSel}
                  disabled={!!o.disabled}
                  dir={dir}
                  fs={fs}
                  onClick={() => { if (!o.disabled) { onChange(o.value); setOpen(false); setSearch(''); } }}
                />
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function OptionRow({ label, selected, disabled, dir, fs, onClick }: {
  label: string; selected: boolean; disabled: boolean;
  dir: string; fs: number; onClick: () => void;
}) {
  const [hovered, setHovered] = useState(false);
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        width: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '7px 12px',
        borderRadius: 8,
        fontSize: fs,
        fontWeight: selected ? 500 : 400,
        background: selected
          ? 'color-mix(in srgb, var(--soul-primary) 12%, transparent)'
          : hovered ? 'var(--soul-elevated)' : 'transparent',
        color: selected ? 'var(--soul-primary)' : disabled ? 'var(--soul-text-muted)' : 'var(--soul-text)',
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.4 : 1,
        border: 'none',
        textAlign: dir === 'rtl' ? 'right' : 'left',
        direction: dir as 'ltr' | 'rtl',
        transition: 'background 0.1s',
        boxSizing: 'border-box',
      }}
    >
      <span>{label}</span>
      {selected && (
        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
          style={{ flexShrink: 0, color: 'var(--soul-primary)' }}>
          <path d="M20 6L9 17l-5-5" />
        </svg>
      )}
    </button>
  );
}
