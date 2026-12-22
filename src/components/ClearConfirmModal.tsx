import React from 'react';
import { Trash2 } from 'lucide-react';

interface ClearConfirmModalProps {
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'orange' | 'danger';
  onCancel: () => void;
  onConfirm: () => void;
}

export const ClearConfirmModal: React.FC<ClearConfirmModalProps> = ({
  title,
  description,
  confirmLabel = 'Clear',
  cancelLabel = 'Keep',
  tone = 'danger',
  onCancel,
  onConfirm,
}) => {
  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="clear-confirm-title"
      onClick={onCancel}
    >
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-handle" />
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            className="modal-icon-box"
            style={{
              background: tone === 'danger' ? 'var(--danger-bg)' : 'var(--orange-soft)',
              color: tone === 'danger' ? 'var(--danger)' : 'var(--orange)',
            }}
          >
            <Trash2 size={19} />
          </div>
          <div>
            <h3 id="clear-confirm-title" className="modal-title">
              {title}
            </h3>
            <p className="modal-subtitle">Confirm before clearing</p>
          </div>
        </div>

        <p className="modal-body">{description}</p>

        <div className="modal-actions">
          <button type="button" className="btn-secondary" onClick={onCancel}>
            {cancelLabel}
          </button>
          <button
            type="button"
            className={`btn-primary ${tone === 'danger' ? 'btn-danger' : ''}`}
            style={{ padding: '11px 14px', fontSize: 13.5 }}
            onClick={onConfirm}
          >
            <Trash2 size={14} />
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
