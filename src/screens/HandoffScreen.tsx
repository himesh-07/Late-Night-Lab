import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  Clock,
  Footprints,
  MapPin,
  ShieldCheck,
  X,
} from 'lucide-react';
import { CartSnapshot, HostelBlock, SimulatedTimeSlot } from '../types';
import { getHandoffPoints, getSimulatedTimeSlots } from '../data/dataLayer';
import { DEMO_CLOCK_META } from '../data/mockOutlets';

interface HandoffScreenProps {
  cart: CartSnapshot;
  hostelBlock: HostelBlock;
  onBack: () => void;
  onConfirmOrder: (payload: {
    handoffPointId: string;
    timeSlot: SimulatedTimeSlot;
    studentNote: string;
  }) => void;
  onNotify: (message: string, tone?: 'default' | 'error' | 'success') => void;
}

export const HandoffScreen: React.FC<HandoffScreenProps> = ({
  cart,
  hostelBlock,
  onBack,
  onConfirmOrder,
  onNotify,
}) => {
  const points = useMemo(() => getHandoffPoints(), []);
  const sortedPoints = useMemo(
    () =>
      [...points].sort(
        (a, b) => a.walkMinutesByBlock[hostelBlock] - b.walkMinutesByBlock[hostelBlock]
      ),
    [points, hostelBlock]
  );

  const timeSlots = useMemo(
    () => getSimulatedTimeSlots(cart.clock, cart.etaMinutes ?? 20),
    [cart.clock, cart.etaMinutes]
  );

  const [selectedPointId, setSelectedPointId] = useState<string>(sortedPoints[0]?.id ?? points[0].id);
  const [selectedSlotId, setSelectedSlotId] = useState<string>(timeSlots[0].id);
  const [studentNote, setStudentNote] = useState('');

  const selectedPoint = points.find((p) => p.id === selectedPointId) ?? sortedPoints[0];
  const selectedSlot = timeSlots.find((s) => s.id === selectedSlotId) ?? timeSlots[0];

  if (cart.items.length === 0 || !cart.restaurantId) {
    return (
      <div className="screen">
        <div className="empty-state">
          <div className="empty-icon navy">
            <MapPin size={24} />
          </div>
          <h3>No active cart for handoff</h3>
          <p>Add an Exam Survival Pack from Cart or Open Now before selecting a gate slot.</p>
          <button type="button" className="btn-secondary" onClick={onBack}>
            Back to Cart
          </button>
        </div>
      </div>
    );
  }

  const isBlocked =
    !cart.restaurantIsOpen || cart.hasSoldOutItems || cart.isOverCartLimit;

  return (
    <div className="screen">
      <div className="menu-back-bar">
        <button type="button" className="back-btn" onClick={onBack}>
          <ChevronLeft size={16} />
          Back to Cart
        </button>
        <span className="demo-chip simulated tabular">
          COD · ₹{cart.bill.finalTotal}
        </span>
      </div>

      {isBlocked && (
        <div className="notice-banner danger" role="alert">
          <AlertTriangle size={16} />
          <div>
            <strong>
              {!cart.restaurantIsOpen
                ? `${cart.restaurantName} closed at ${DEMO_CLOCK_META[cart.clock].label}.`
                : cart.hasSoldOutItems
                  ? 'An item in your cart sold out at this hour.'
                  : `Cart exceeds ₹${cart.cartLimit} COD limit.`}
            </strong>{' '}
            Go back to Cart to resolve before placing your order.
            <div style={{ marginTop: 6 }}>
              <button
                type="button"
                className="btn-secondary"
                style={{ padding: '5px 10px', fontSize: 11.5 }}
                onClick={onBack}
              >
                Review Cart
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Campus Pickup Map Schematic */}
      <section className="handoff-map" aria-label="Approved hostel pickup points map">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <div>
            <div style={{ fontSize: 10.5, fontWeight: 800, color: 'var(--orange)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Restricted hostel gates · {DEMO_CLOCK_META[cart.clock].label}
            </div>
            <h1 style={{ margin: '3px 0 0', fontSize: 17, fontWeight: 800, color: 'var(--navy)' }}>
              Choose approved pickup point
            </h1>
          </div>
          <span className="demo-chip" style={{ background: 'var(--surface)' }}>
            From {hostelBlock}
          </span>
        </div>

        <div className="handoff-map-grid">
          {sortedPoints.map((hp) => {
            const active = hp.id === selectedPoint.id;
            return (
              <button
                key={hp.id}
                type="button"
                className={`map-node ${active ? 'selected' : ''}`}
                onClick={() => setSelectedPointId(hp.id)}
                aria-pressed={active}
              >
                <strong>
                  <span
                    style={{
                      fontSize: 9.5,
                      fontWeight: 800,
                      padding: '1px 5px',
                      borderRadius: 4,
                      background: active ? 'rgba(255,255,255,0.28)' : 'var(--orange-soft)',
                      color: active ? '#fff' : 'var(--orange)',
                    }}
                  >
                    {hp.pinLabel}
                  </span>
                  {hp.shortName}
                </strong>
                <span className="tabular">{hp.walkMinutesByBlock[hostelBlock]} min walk</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Pickup Point Cards */}
      <section style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div className="section-heading">
          <h2>Approved pickup points</h2>
          <span className="sub">Sorted by walk</span>
        </div>

        {sortedPoints.map((hp) => {
          const active = hp.id === selectedPoint.id;
          return (
            <button
              key={hp.id}
              type="button"
              className={`handoff-option ${active ? 'selected' : ''}`}
              onClick={() => setSelectedPointId(hp.id)}
              aria-pressed={active}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, width: '100%' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                  <MapPin size={15} color={active ? '#FC5200' : '#14213D'} />
                  <strong style={{ fontSize: 13.5, color: 'var(--navy)' }}>{hp.name}</strong>
                </div>
                {active && <CheckCircle2 size={17} color="#FC5200" />}
              </div>

              <span style={{ fontSize: 12, color: 'var(--ink-muted)' }}>{hp.landmark}</span>

              <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 6, marginTop: 2 }}>
                <span className="meta-pill tabular">
                  <Footprints size={11} />
                  {hp.walkMinutesByBlock[hostelBlock]} min from {hostelBlock}
                </span>
                <span className="meta-pill" style={{ background: hp.isRestrictedAfter11 ? 'var(--amber-bg)' : 'var(--veg-bg)', color: hp.isRestrictedAfter11 ? 'var(--amber)' : 'var(--veg)' }}>
                  {hp.gateStatus}
                </span>
              </div>
            </button>
          );
        })}
      </section>

      {/* Pickup Instructions for Selected Point */}
      <section className="card" style={{ borderColor: 'var(--orange-border)', background: '#fffaf4' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 6 }}>
          <ShieldCheck size={16} color="#15803D" />
          <h2 style={{ margin: 0, fontSize: 14, fontWeight: 800, color: 'var(--navy)' }}>
            Handover instructions · {selectedPoint.shortName}
          </h2>
        </div>

        <ol className="instruction-list">
          {selectedPoint.instructions.map((step, i) => (
            <li key={i}>{step}</li>
          ))}
        </ol>

        <p style={{ margin: '8px 0 0', fontSize: 11.5, fontWeight: 700, color: 'var(--ink-secondary)' }}>
          Guard note: {selectedPoint.guardNote}
        </p>
      </section>

      {/* Simulated Time Slot Picker */}
      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
        <div className="section-heading">
          <h2>
            <Clock size={14} color="#FC5200" />
            Pick handoff time slot
          </h2>
          <span className="demo-chip simulated">Simulated</span>
        </div>

        <div className="slot-grid">
          {timeSlots.map((slot) => {
            const active = slot.id === selectedSlot.id;
            return (
              <button
                key={slot.id}
                type="button"
                className={`slot-btn ${active ? 'selected' : ''}`}
                onClick={() => setSelectedSlotId(slot.id)}
                aria-pressed={active}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <strong className="tabular" style={{ fontSize: 13.5, color: 'var(--navy)' }}>
                      {slot.windowLabel}
                    </strong>
                    {slot.isRecommended && (
                      <span className="demo-chip soft" style={{ fontSize: 9, color: 'var(--orange)', background: '#fff' }}>
                        Fastest
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--ink-muted)', marginTop: 2 }}>
                    {slot.label} · {slot.note}
                  </div>
                </div>
                <CheckCircle2
                  size={18}
                  color={active ? '#FC5200' : '#d5c7b8'}
                />
              </button>
            );
          })}
        </div>

        <span style={{ fontSize: 11, color: 'var(--ink-muted)' }}>
          Time slots are <strong>Simulated</strong> from your Demo Clock ({DEMO_CLOCK_META[cart.clock].label}) + outlet ETA.
        </span>
      </section>

      {/* Optional quick note — no login or phone required */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <label
            htmlFor="handoff-note"
            style={{ fontSize: 12.5, fontWeight: 800, color: 'var(--navy)' }}
          >
            Optional handover note (no login needed)
          </label>
          {studentNote.length > 0 && (
            <button
              type="button"
              className="btn-clear-pill"
              onClick={() => setStudentNote('')}
              aria-label="Clear handover note"
            >
              <X size={11} />
              Clear
            </button>
          )}
        </div>
        <textarea
          id="handoff-note"
          rows={2}
          maxLength={120}
          className="note-input"
          placeholder="e.g. Wearing navy hoodie, walking from Block B reading hall"
          value={studentNote}
          onChange={(e) => setStudentNote(e.target.value)}
        />
      </div>

      <button
        type="button"
        className="btn-primary tabular"
        aria-disabled={isBlocked}
        onClick={() => {
          if (isBlocked) {
            onNotify('Check Cart — availability or ₹1,000 limit changed.', 'error');
            return;
          }
          onConfirmOrder({
            handoffPointId: selectedPoint.id,
            timeSlot: selectedSlot,
            studentNote,
          });
        }}
      >
        Place COD Order · ₹{cart.bill.finalTotal}
      </button>

      <p className="inline-footnote">
        Prototype simulation · No real order or payment is sent. You’ll get a{' '}
        <strong>Simulated</strong> Gate OTP next.
      </p>
    </div>
  );
};
