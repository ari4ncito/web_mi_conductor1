import { useEffect } from 'react';

export default function ConfirmStatusModal({
  isOpen,
  title = '¿Cambiar estado?',
  message,
  itemName,
  isCurrentlyActive,
  onConfirm,
  onCancel,
}) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onCancel?.();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onCancel]);

  if (!isOpen) return null;

  const actionLabel = isCurrentlyActive ? 'desactivar' : 'activar';
  const confirmBtnBg = isCurrentlyActive ? '#E76F51' : '#10b981';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-status-title"
      onClick={onCancel}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        backgroundColor: 'rgba(1, 37, 56, 0.45)',
        backdropFilter: 'blur(3px)',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: 380,
          backgroundColor: '#ffffff',
          borderRadius: 16,
          padding: '22px 24px 20px',
          boxShadow: '0 20px 40px -12px rgba(1, 37, 56, 0.28)',
          border: '1px solid rgba(1, 37, 56, 0.08)',
          fontFamily: 'Arial, Helvetica, sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 }}>
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: 10,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              backgroundColor: isCurrentlyActive ? 'rgba(244, 162, 97, 0.16)' : 'rgba(16, 185, 129, 0.14)',
              color: isCurrentlyActive ? '#E76F51' : '#10b981',
            }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
          </div>
          <h3
            id="confirm-status-title"
            style={{
              margin: 0,
              fontSize: 16,
              fontWeight: 700,
              color: '#012538',
            }}
          >
            {title}
          </h3>
        </div>

        <p style={{ margin: '0 0 20px', fontSize: 13.5, lineHeight: 1.5, color: '#475569' }}>
          {message || (
            <>
              ¿Estás seguro de que deseas <strong>{actionLabel}</strong>
              {itemName ? (
                <>
                  {' '}a <strong style={{ color: '#012538' }}>{itemName}</strong>
                </>
              ) : (
                ' este registro'
              )}
              ?
            </>
          )}
        </p>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
          <button
            type="button"
            onClick={onCancel}
            style={{
              padding: '8px 16px',
              borderRadius: 10,
              border: '1px solid #cbd5e1',
              backgroundColor: '#ffffff',
              color: '#334155',
              fontSize: 13,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            style={{
              padding: '8px 16px',
              borderRadius: 10,
              border: 'none',
              backgroundColor: confirmBtnBg,
              color: '#ffffff',
              fontSize: 13,
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Sí, {actionLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
