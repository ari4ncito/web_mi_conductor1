// src/components/common/Toast/PushAlert.jsx
import React, { useEffect } from 'react';

const TYPE_CONFIG = {
  success: {
    background: '#f0fdf4',
    border: '1px solid #bbf7d0',
    color: '#166534',
  },
  error: {
    background: '#fff1f2',
    border: '1px solid #fecdd3',
    color: '#be123c',
  },
  warning: {
    background: '#fffbeb',
    border: '1px solid #fde68a',
    color: '#b45309',
  },
  info: {
    background: '#eff6ff',
    border: '1px solid #dbeafe',
    color: '#1e40af',
  },
};

export function PushAlertItem({ alert, onDismiss }) {
  const { id, type = 'info', title, message, duration = 4500 } = alert;
  const config = TYPE_CONFIG[type] ?? TYPE_CONFIG.info;
  const displayText = message || title || '';

  useEffect(() => {
    if (!duration || duration <= 0) return;
    const dismissTimer = setTimeout(() => {
      onDismiss?.(id);
    }, duration);
    return () => clearTimeout(dismissTimer);
  }, [id, duration, onDismiss]);

  if (!displayText) return null;

  return (
    <div
      role="alert"
      aria-live="assertive"
      className="pointer-events-auto w-full"
      style={{
        padding: '14px 20px',
        borderRadius: 14,
        background: config.background,
        border: config.border,
        color: config.color,
        fontSize: 14,
        fontWeight: 500,
        lineHeight: 1.5,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        boxSizing: 'border-box',
        width: '100%',
      }}
    >
      <div style={{ flex: 1, minWidth: 0 }}>
        {displayText}
      </div>
    </div>
  );
}

/**
 * Contenedor unificado para alertas del sistema (idéntico al banner inline de StatusAlert)
 */
export default function PushAlertContainer({ alerts = [], onDismiss }) {
  if (!alerts || alerts.length === 0) return null;

  return (
    <div
      aria-label="Notificaciones del sistema"
      className="w-full mb-4 flex flex-col gap-2.5"
    >
      {alerts.map((alert) => (
        <PushAlertItem key={alert.id} alert={alert} onDismiss={onDismiss} />
      ))}
    </div>
  );
}
