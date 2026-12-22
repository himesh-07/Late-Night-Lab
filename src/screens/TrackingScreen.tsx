import React, { useState } from 'react';
import {
  Banknote,
  Check,
  ChevronRight,
  Copy,
  MapPin,
  Navigation,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { SimulatedOrder } from '../types';

interface TrackingScreenProps {
  order: SimulatedOrder | null;
  hasCartItems: boolean;
  onAdvanceStep: () => void;
  onJumpToStep: (stepIndex: number) => void;
  onResetOrder: () => void;
  onGoHome: () => void;
  onGoCart: () => void;
  onNotify: (message: string, tone?: 'default' | 'error' | 'success') => void;
}

export const TrackingScreen: React.FC<TrackingScreenProps> = ({
  order,
  hasCartItems,
  onAdvanceStep,
  onJumpToStep,
  onResetOrder,
  onGoHome,
  onGoCart,
  onNotify,
}) => {
  const [copied, setCopied] = useState(false);

  if (!order) {
    return (
      <div className="screen">
        <div className="empty-state" style={{ marginTop: 18 }}>
          <div className="empty-icon navy">
            <Navigation size={24} />
          </div>
          <h3>No active order to track</h3>
          <p>
            Once you pick an Exam Survival Pack and choose a hostel gate handoff, your live
            order steps and <strong>Simulated</strong> Gate OTP appear here.
          </p>
          <div className="empty-actions">
            {hasCartItems ? (
              <button
                type="button"
                className="btn-primary"
                style={{ width: 'auto', padding: '10px 16px', fontSize: 13 }}
                onClick={onGoCart}
              >
                Finish cart checkout
              </button>
            ) : (
              <button
                type="button"
                className="btn-primary"
                style={{ width: 'auto', padding: '10px 16px', fontSize: 13 }}
                onClick={onGoHome}
              >
                Explore open outlets
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const isCompleted = order.currentStepIndex >= order.steps.length - 1;
  const activeStep = order.steps[order.currentStepIndex];

  const handleCopyOtp = async () => {
    try {
      await navigator.clipboard.writeText(order.gateOtp);
      setCopied(true);
      onNotify(`Copied simulated OTP ${order.gateOtp}`, 'success');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      try {
        const helper = document.createElement('textarea');
        helper.value = order.gateOtp;
        helper.setAttribute('readonly', '');
        helper.style.position = 'fixed';
        helper.style.opacity = '0';
        document.body.appendChild(helper);
        helper.select();
        const ok = document.execCommand('copy');
        document.body.removeChild(helper);
        if (ok) {
          setCopied(true);
          onNotify(`Copied simulated OTP ${order.gateOtp}`, 'success');
          setTimeout(() => setCopied(false), 1800);
          return;
        }
      } catch {
        // Fall through to honest manual-copy notice
      }
      onNotify(`Simulated OTP: ${order.gateOtp} (copy manually)`);
    }
  };

  return (
    <div className="screen">
      {/* Simulated Gate OTP Hero Card */}
      <section className="otp-hero" aria-label="Simulated gate OTP">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <span className="mono" style={{ fontSize: 11.5, color: 'var(--ink-secondary)', fontWeight: 600 }}>
            {order.orderId} · {order.placedAtLabel}
          </span>
          <span className="demo-chip simulated">Simulated Gate OTP</span>
        </div>

        <h1 style={{ margin: '10px 0 3px', fontSize: 18, fontWeight: 800, color: 'var(--navy)' }}>
          {isCompleted ? 'Order handed over!' : activeStep.title}
        </h1>
        <p style={{ margin: 0, fontSize: 12, color: 'var(--ink-muted)' }}>
          {order.restaurantName} → {order.handoffPoint.name}
        </p>

        <div className="otp-digits" aria-label={`Simulated gate OTP ${order.gateOtp}`}>
          {order.gateOtp.split('').map((digit, idx) => (
            <span key={idx} className="otp-digit">
              {digit}
            </span>
          ))}
        </div>

        <div style={{ display: 'flex', justifyContent: 'center', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="otp-copy-btn"
            onClick={() => void handleCopyOtp()}
          >
            {copied ? <Check size={13} color="#15803D" /> : <Copy size={13} />}
            {copied ? 'Copied OTP' : 'Copy OTP'}
          </button>

          <button
            type="button"
            className="btn-clear-pill"
            style={{ padding: '7px 12px', fontSize: 12 }}
            onClick={onResetOrder}
          >
            <Trash2 size={12} />
            Clear order
          </button>
        </div>

        <p style={{ margin: '10px 0 0', fontSize: 10.5, color: 'var(--ink-muted)' }}>
          Share this <strong>Simulated</strong> OTP with the rider at the gate grill only.
        </p>
      </section>

      {/* Demo step advancer */}
      {!isCompleted ? (
        <button
          type="button"
          className="btn-primary"
          style={{ padding: '11px 16px', fontSize: 13.5 }}
          onClick={onAdvanceStep}
        >
          Simulate next status step
          <ChevronRight size={16} />
        </button>
      ) : (
        <div className="notice-banner veg">
          <ShieldCheck size={16} />
          <div>
            <strong>Demo flow complete!</strong> You walked through 1:30 AM discovery →
            grounded assistant → Exam Survival Pack → exact COD bill → gate handoff →
            simulated OTP tracking.
            <div style={{ marginTop: 7 }}>
              <button
                type="button"
                className="btn-secondary"
                style={{ padding: '5px 10px', fontSize: 11.5 }}
                onClick={onResetOrder}
              >
                <RefreshCw size={12} />
                Start fresh demo
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Vertical Order Status Stepper */}
      <section className="card">
        <div className="section-heading" style={{ marginBottom: 12 }}>
          <h2>Order status</h2>
          <span className="demo-chip soft" style={{ fontSize: 9.5 }}>
            Step {order.currentStepIndex + 1} of {order.steps.length}
          </span>
        </div>

        <div className="stepper">
          {order.steps.map((step, idx) => {
            const isDone = idx < order.currentStepIndex || isCompleted;
            const isActive = idx === order.currentStepIndex && !isCompleted;
            const isPending = idx > order.currentStepIndex;
            return (
              <button
                key={step.id}
                type="button"
                className={`step-row ${isPending ? 'pending' : ''}`}
                onClick={() => onJumpToStep(idx)}
                aria-current={isActive ? 'step' : undefined}
              >
                <div className="step-rail">
                  <span
                    className={`step-node ${isDone ? 'done' : isActive ? 'active' : ''}`}
                    aria-hidden="true"
                  >
                    {isDone && <Check size={12} strokeWidth={3} />}
                  </span>
                  {idx < order.steps.length - 1 && (
                    <span className={`step-line ${isDone ? 'done' : ''}`} />
                  )}
                </div>

                <div className="step-content">
                  <div className="step-title-row">
                    <span className="step-title">{step.title}</span>
                    <span
                      className="tabular"
                      style={{
                        fontSize: 10.5,
                        fontWeight: 700,
                        color: isActive ? 'var(--orange)' : 'var(--ink-muted)',
                      }}
                    >
                      {step.etaHint}
                    </span>
                  </div>
                  <div className="step-sub">{step.subtitle}</div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Handoff & Simulated Slot Summary */}
      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div className="section-heading">
          <h2>
            <MapPin size={14} color="#FC5200" />
            Gate handoff
          </h2>
          <span className="demo-chip simulated">Simulated slot</span>
        </div>

        <div style={{ fontSize: 13.5, fontWeight: 800, color: 'var(--navy)' }}>
          {order.handoffPoint.name}
        </div>
        <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
          {order.handoffPoint.landmark} ·{' '}
          {order.handoffPoint.walkMinutesByBlock[order.hostelBlock]} min walk from{' '}
          {order.hostelBlock}
        </div>

        <div
          className="meta-pill tabular"
          style={{ alignSelf: 'flex-start', padding: '5px 9px', fontSize: 12 }}
        >
          Slot: {order.timeSlot.windowLabel} ({order.timeSlot.label})
        </div>

        {order.studentNote && (
          <div style={{ fontSize: 11.5, color: 'var(--ink-secondary)', background: 'var(--cream)', padding: '7px 10px', borderRadius: 8 }}>
            Your note: “{order.studentNote}”
          </div>
        )}
      </section>

      {/* COD Amount & Item Summary */}
      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div className="section-heading">
          <h2>
            <Banknote size={15} color="#15803D" />
            Keep cash ready (COD)
          </h2>
          <span className="tabular" style={{ fontSize: 15, fontWeight: 800, color: 'var(--navy)' }}>
            ₹{order.bill.finalTotal}
          </span>
        </div>

        {order.items.map((item) => (
          <div
            key={item.itemId}
            className="tabular"
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: 12.5,
              color: 'var(--ink-secondary)',
            }}
          >
            <span>
              {item.quantity} × {item.name}
            </span>
            <span>₹{item.unitPrice * item.quantity}</span>
          </div>
        ))}

        <div
          className="tabular"
          style={{
            borderTop: '1px dashed var(--border)',
            paddingTop: 6,
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: 11.5,
            color: 'var(--ink-muted)',
          }}
        >
          <span>Delivery ₹{order.bill.deliveryFee} · Platform ₹{order.bill.platformFee} · GST ₹{order.bill.taxes}</span>
          <span>COD only</span>
        </div>
      </section>

      <p className="inline-footnote">
        <strong>Demo data</strong> · Time slot &amp; Gate OTP are <strong>Simulated</strong>.
        No real delivery partner dispatched.
      </p>
    </div>
  );
};
