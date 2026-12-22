import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { UpdateCartResult } from '../types';

interface SwitchCartModalProps {
  conflict: NonNullable<UpdateCartResult['conflict']>;
  onCancel: () => void;
  onConfirmSwitch: () => void;
}

export const SwitchCartModal: React.FC<SwitchCartModalProps> = ({
  conflict,
  onCancel,
  onConfirmSwitch,
}) => {
  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="switch-cart-title"
      onClick={onCancel}
    >
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-handle" />
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            style={{
              width: 40,
              height: 40,
              borderRadius: 12,
              background: 'var(--amber-bg)',
              color: 'var(--amber)',
              display: 'grid',
              placeItems: 'center',
              flexShrink: 0,
            }}
          >
            <AlertTriangle size={20} />
          </div>
          <div>
            <h3
              id="switch-cart-title"
              style={{ margin: 0, fontSize: 16, fontWeight: 800, color: 'var(--navy)' }}
            >
              Replace cart items?
            </h3>
            <p style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--ink-muted)' }}>
              One outlet per late-night delivery
            </p>
          </div>
        </div>

        <p style={{ margin: 0, fontSize: 13.5, color: 'var(--ink-secondary)', lineHeight: 1.5 }}>
          Your cart currently has{' '}
          <strong>
            {conflict.currentItemCount} {conflict.currentItemCount === 1 ? 'item' : 'items'}
          </strong>{' '}
          from <strong>{conflict.currentRestaurantName}</strong> (final total{' '}
          <strong className="tabular">₹{conflict.currentFinalTotal}</strong>). Switching to{' '}
          <strong>{conflict.nextRestaurantName}</strong> to add{' '}
          <strong>{conflict.nextItemName}</strong> will clear your current cart.
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: 10, marginTop: 4 }}>
          <button type="button" className="btn-secondary" onClick={onCancel}>
            Keep current
          </button>
          <button
            type="button"
            className="btn-primary"
            style={{ padding: '11px 14px', fontSize: 13.5 }}
            onClick={onConfirmSwitch}
          >
            Clear &amp; switch
          </button>
        </div>
      </div>
    </div>
  );
};
