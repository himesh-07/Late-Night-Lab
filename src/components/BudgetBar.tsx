import React from 'react';
import { Wallet } from 'lucide-react';

interface BudgetBarProps {
  budget: number;
  onChange: (value: number) => void;
  compact?: boolean;
}

const BUDGET_PRESETS = [150, 200, 250, 350, 500, 1000];

export const BudgetBar: React.FC<BudgetBarProps> = ({ budget, onChange, compact = false }) => {
  return (
    <div className="budget-card">
      <div className="budget-top">
        <span className="budget-label">
          <Wallet size={13} color="#FC5200" aria-hidden="true" />
          My night budget
        </span>
        <span
          className="tabular"
          style={{ fontSize: 12.5, fontWeight: 800, color: 'var(--orange)' }}
        >
          ₹{budget} max total
        </span>
      </div>

      <div className="budget-chips" role="group" aria-label="Select night budget">
        {BUDGET_PRESETS.map((preset) => (
          <button
            key={preset}
            type="button"
            className={`budget-chip tabular ${budget === preset ? 'active' : ''}`}
            onClick={() => onChange(preset)}
            aria-pressed={budget === preset}
          >
            ₹{preset}
          </button>
        ))}
      </div>

      {!compact && (
        <span style={{ fontSize: 10.5, color: 'var(--ink-muted)' }}>
          Checked against your <strong>final bill</strong> (delivery + platform fee + 5% GST).
        </span>
      )}
    </div>
  );
};
