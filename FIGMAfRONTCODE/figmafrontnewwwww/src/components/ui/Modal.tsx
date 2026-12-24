import { ReactNode, useEffect } from 'react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg';
}

export function Modal({ open, onClose, title, children, footer, size = 'md' }: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const widths = { sm: 380, md: 480, lg: 600 };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        className="flex flex-col rounded-2xl overflow-hidden animate-fade-in w-full"
        style={{
          maxWidth: widths[size],
          background: 'var(--soul-card)',
          border: '1px solid var(--soul-border-strong)',
          boxShadow: '0 24px 64px rgba(0,0,0,0.5)',
        }}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-5 py-4"
          style={{ borderBottom: '1px solid var(--soul-border)' }}
        >
          <h2 className="text-sm font-semibold" style={{ color: 'var(--soul-text)' }}>{title}</h2>
          <button
            onClick={onClose}
            className="flex items-center justify-center w-6 h-6 rounded-lg transition-colors"
            style={{ color: 'var(--soul-text-muted)', background: 'var(--soul-surface)' }}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="p-5 overflow-y-auto" style={{ maxHeight: '70vh' }}>
          {children}
        </div>

        {/* Footer */}
        {footer && (
          <div
            className="flex items-center justify-end gap-2 px-5 py-3"
            style={{ borderTop: '1px solid var(--soul-border)' }}
          >
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Form elements ─────────────────────────────────────────────────────────

interface FieldProps {
  label: string;
  required?: boolean;
  error?: string;
  children: ReactNode;
}

export function Field({ label, required, error, children }: FieldProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-xs font-medium" style={{ color: 'var(--soul-text-secondary)' }}>
        {label}{required && <span style={{ color: 'var(--soul-error)' }}> *</span>}
      </label>
      {children}
      {error && <span className="text-xs" style={{ color: 'var(--soul-error)' }}>{error}</span>}
    </div>
  );
}

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: boolean;
}

export function Input({ error, style, ...props }: InputProps) {
  return (
    <input
      {...props}
      style={{
        background: 'var(--soul-surface)',
        border: `1px solid ${error ? 'var(--soul-error)' : 'var(--soul-border)'}`,
        borderRadius: 'var(--soul-radius)',
        color: 'var(--soul-text)',
        padding: '8px 12px',
        fontSize: 13,
        outline: 'none',
        width: '100%',
        ...style,
      }}
      onFocus={e => { e.currentTarget.style.borderColor = error ? 'var(--soul-error)' : 'var(--soul-primary)'; }}
      onBlur={e => { e.currentTarget.style.borderColor = error ? 'var(--soul-error)' : 'var(--soul-border)'; }}
    />
  );
}

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  children: ReactNode;
}

export function Select({ children, style, ...props }: SelectProps) {
  return (
    <select
      {...props}
      style={{
        background: 'var(--soul-surface)',
        border: '1px solid var(--soul-border)',
        borderRadius: 'var(--soul-radius)',
        color: 'var(--soul-text)',
        padding: '8px 12px',
        fontSize: 13,
        outline: 'none',
        width: '100%',
        cursor: 'pointer',
        ...style,
      }}
    >
      {children}
    </select>
  );
}

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {}

export function Textarea({ style, ...props }: TextareaProps) {
  return (
    <textarea
      {...props}
      rows={4}
      style={{
        background: 'var(--soul-surface)',
        border: '1px solid var(--soul-border)',
        borderRadius: 'var(--soul-radius)',
        color: 'var(--soul-text)',
        padding: '8px 12px',
        fontSize: 13,
        outline: 'none',
        width: '100%',
        resize: 'vertical',
        fontFamily: 'inherit',
        ...style,
      }}
      onFocus={e => { e.currentTarget.style.borderColor = 'var(--soul-primary)'; }}
      onBlur={e => { e.currentTarget.style.borderColor = 'var(--soul-border)'; }}
    />
  );
}

// ─── Buttons ─────────────────────────────────────────────────────────────────

interface BtnProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'sm' | 'md';
}

export function Btn({ variant = 'primary', size = 'md', children, style, ...props }: BtnProps) {
  const bg = {
    primary: 'var(--soul-primary)',
    secondary: 'var(--soul-surface)',
    danger: 'rgba(239,68,68,0.12)',
    ghost: 'transparent',
  }[variant];

  const color = {
    primary: '#fff',
    secondary: 'var(--soul-text-secondary)',
    danger: 'var(--soul-error)',
    ghost: 'var(--soul-text-secondary)',
  }[variant];

  const border = {
    primary: 'none',
    secondary: '1px solid var(--soul-border)',
    danger: '1px solid rgba(239,68,68,0.2)',
    ghost: 'none',
  }[variant];

  const py = size === 'sm' ? '6px' : '8px';
  const px = size === 'sm' ? '12px' : '16px';

  return (
    <button
      {...props}
      style={{
        background: bg, color, border,
        borderRadius: 'var(--soul-radius)',
        padding: `${py} ${px}`,
        fontSize: size === 'sm' ? 12 : 13,
        fontWeight: 500,
        cursor: props.disabled ? 'not-allowed' : 'pointer',
        opacity: props.disabled ? 0.5 : 1,
        transition: 'opacity 0.15s',
        ...style,
      }}
    >
      {children}
    </button>
  );
}

// ─── Confirm dialog ──────────────────────────────────────────────────────────

interface ConfirmModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
}

export function ConfirmModal({ open, onClose, onConfirm, title, message, confirmLabel = 'Confirm', danger = false }: ConfirmModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      size="sm"
      footer={
        <>
          <Btn variant="secondary" onClick={onClose}>Cancel</Btn>
          <Btn variant={danger ? 'danger' : 'primary'} onClick={() => { onConfirm(); onClose(); }}>
            {confirmLabel}
          </Btn>
        </>
      }
    >
      <p className="text-sm" style={{ color: 'var(--soul-text-secondary)' }}>{message}</p>
    </Modal>
  );
}

// ─── Error banner ─────────────────────────────────────────────────────────────

export function ErrorBanner({ message, onDismiss }: { message: string; onDismiss: () => void }) {
  return (
    <div
      className="flex items-center gap-3 px-4 py-3 rounded-lg animate-fade-in"
      style={{ background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.25)', color: 'var(--soul-error)' }}
    >
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" /><line x1="15" y1="9" x2="9" y2="15" /><line x1="9" y1="9" x2="15" y2="15" />
      </svg>
      <span className="text-xs flex-1">{message}</span>
      <button onClick={onDismiss} className="text-sm">×</button>
    </div>
  );
}

// ─── Empty state ──────────────────────────────────────────────────────────────

export function EmptyState({ icon, title, description, action }: { icon?: ReactNode; title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
      {icon && (
        <div className="flex items-center justify-center w-12 h-12 rounded-xl" style={{ background: 'var(--soul-surface)', border: '1px solid var(--soul-border)' }}>
          {icon}
        </div>
      )}
      <div className="flex flex-col gap-1">
        <p className="text-sm font-medium" style={{ color: 'var(--soul-text)' }}>{title}</p>
        {description && <p className="text-xs" style={{ color: 'var(--soul-text-muted)' }}>{description}</p>}
      </div>
      {action}
    </div>
  );
}
