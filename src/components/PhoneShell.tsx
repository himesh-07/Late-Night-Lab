import React from 'react';
import { Check, Moon, ShieldCheck } from 'lucide-react';
import { DemoClock, ScreenId } from '../types';
import { DEMO_CLOCK_META } from '../data/mockOutlets';

interface PhoneShellProps {
  children: React.ReactNode;
  activeScreen: ScreenId;
  clock: DemoClock;
  visitedScreens: Set<ScreenId>;
  hasActiveOrder: boolean;
  onJumpScreen: (screen: ScreenId) => void;
  onSetClock: (clock: DemoClock) => void;
}

const FLOW_STEPS: Array<{ id: ScreenId; label: string; hint: string }> = [
  { id: 'home', label: '1:30 AM · Open Now', hint: 'Real availability + filters' },
  { id: 'assistant', label: 'Ask Night Assistant', hint: 'Strictly grounded answers' },
  { id: 'menu', label: 'Pick Exam Survival Pack', hint: 'Restaurant-approved combo' },
  { id: 'cart', label: 'See Final Price (COD)', hint: 'Fees, GST, budget & ₹1,000 cap' },
  { id: 'handoff', label: 'Choose Gate Handoff', hint: 'Pickup point & simulated slot' },
  { id: 'tracking', label: 'Track + Gate OTP', hint: 'Status stepper & simulated OTP' },
];

export const PhoneShell: React.FC<PhoneShellProps> = ({
  children,
  activeScreen,
  clock,
  visitedScreens,
  hasActiveOrder,
  onJumpScreen,
  onSetClock,
}) => {
  return (
    <div className="showcase-bg">
      <aside className="companion-panel" aria-label="Prototype overview and demo guide">
        <span className="companion-eyebrow">
          <Moon size={12} strokeWidth={2.5} />
          Swiggy Food for Thought 2.0
        </span>

        <h1 className="companion-title">
          Late Night <span>Lab</span>
        </h1>

        <p className="companion-desc">
          Mobile-first prototype for hostel students studying past midnight — verified
          open outlets, upfront final pricing, zero-hallucination chat, and restricted-gate
          handoff.
        </p>

        <div className="companion-card">
          <p className="companion-card-title">Guided Demo Flow</p>
          <div className="demo-flow-list">
            {FLOW_STEPS.map((step, idx) => {
              const isActive = activeScreen === step.id;
              const isDone =
                visitedScreens.has(step.id) &&
                !isActive &&
                (step.id !== 'tracking' || hasActiveOrder);
              return (
                <button
                  key={step.id}
                  type="button"
                  className={`demo-flow-btn ${isActive ? 'active' : ''} ${
                    isDone ? 'done' : ''
                  }`}
                  onClick={() => {
                    if (step.id === 'home') onSetClock('1:30AM');
                    onJumpScreen(step.id);
                  }}
                >
                  <span className="demo-flow-num">
                    {isDone ? <Check size={12} strokeWidth={3} /> : idx + 1}
                  </span>
                  <span style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                    <span>{step.label}</span>
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 500,
                        color: isActive ? '#c2410c' : 'var(--ink-muted)',
                      }}
                    >
                      {step.hint}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="companion-card">
          <p className="companion-card-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <ShieldCheck size={13} color="#15803D" />
            MCP-Ready Single Data Layer
          </p>
          <div className="mcp-pills">
            <span className="mcp-pill">searchRestaurants()</span>
            <span className="mcp-pill">getMenu()</span>
            <span className="mcp-pill">updateCart()</span>
            <span className="mcp-pill">getCart()</span>
          </div>
          <p className="companion-note">
            Active clock: <strong>{DEMO_CLOCK_META[clock].label}</strong>. All outlets and
            prices are <strong>Demo data</strong>. Time slots and Gate OTP are{' '}
            <strong>Simulated</strong>. No login, COD only.
          </p>
        </div>
      </aside>

      <main className="phone-frame" aria-label="Late Night Lab mobile app">
        {children}
      </main>
    </div>
  );
};
