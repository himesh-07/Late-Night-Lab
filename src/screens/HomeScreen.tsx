import React, { useEffect, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clock,
  Moon,
  Sparkles,
  Star,
  X,
  Zap,
} from 'lucide-react';
import { DemoClock, SearchRestaurantsResult } from '../types';
import { searchRestaurants } from '../data/dataLayer';
import { DEMO_CLOCK_META } from '../data/mockOutlets';
import { FoodGlyph } from '../components/FoodGlyph';
import { BudgetBar } from '../components/BudgetBar';

interface HomeScreenProps {
  clock: DemoClock;
  budget: number;
  onBudgetChange: (next: number) => void;
  onClockChange: (next: DemoClock) => void;
  onOpenMenu: (restaurantId: string) => void;
  onOpenAssistant: (prefillPrompt?: string) => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  clock,
  budget,
  onBudgetChange,
  onClockChange,
  onOpenMenu,
  onOpenAssistant,
}) => {
  const [under150, setUnder150] = useState(false);
  const [fastest, setFastest] = useState(false);
  const [vegOnly, setVegOnly] = useState(false);
  const [showClosedHours, setShowClosedHours] = useState(false);
  const [result, setResult] = useState<SearchRestaurantsResult | null>(null);

  useEffect(() => {
    let active = true;
    searchRestaurants({
      clock,
      maxPrice: under150 ? 150 : undefined,
      fastest,
      vegOnly,
    }).then((res) => {
      if (active) setResult(res);
    });
    return () => {
      active = false;
    };
  }, [clock, under150, fastest, vegOnly]);

  const clockMeta = DEMO_CLOCK_META[clock];
  const openCount = result?.openCount ?? 0;
  const fastestEta =
    result && result.restaurants.length > 0
      ? Math.min(...result.restaurants.map((r) => r.etaMinutes))
      : null;

  const hasActiveFilters = under150 || fastest || vegOnly;

  const resetFilters = () => {
    setUnder150(false);
    setFastest(false);
    setVegOnly(false);
  };

  return (
    <div className="screen">
      {/* Night Context Hero */}
      <section
        className={`hero-card ${openCount === 0 ? 'closed-state' : ''}`}
        aria-label="Current availability status"
      >
        <span className={`hero-status ${openCount === 0 ? 'closed' : ''}`}>
          <span className="hero-status-dot" aria-hidden="true" />
          {openCount === 0
            ? `0 outlets open · ${clockMeta.label}`
            : `${openCount} of ${result?.totalCount ?? 6} outlets open right now`}
        </span>

        <h1 className="hero-title">
          {openCount === 0
            ? 'All kitchens closed at this hour.'
            : 'Exam at 9? Eat what’s really open.'}
        </h1>

        <p className="hero-sub">
          {openCount === 0
            ? `At ${clockMeta.label}, every demo outlet has shut its kitchen. Switch the Demo Clock below or preview reopening hours.`
            : `${clockMeta.contextNote}. Only live accepting outlets shown — no dead listings, upfront COD totals.`}
        </p>

        <div className="hero-cta-row">
          <button
            type="button"
            className="hero-ask-btn"
            onClick={() => onOpenAssistant('What is open now under ₹150?')}
          >
            <Sparkles size={15} />
            Ask: Open under ₹150?
          </button>

          {fastestEta !== null && openCount > 0 && (
            <button
              type="button"
              className="hero-quick-stat tabular"
              onClick={() => setFastest((v) => !v)}
              aria-pressed={fastest}
              title="Toggle Fastest filter"
            >
              <strong>{fastestEta} min</strong>
              <span>{fastest ? 'Fastest on' : 'fastest ETA'}</span>
            </button>
          )}
        </div>
      </section>

      {/* Handle true zero-outlets-open state (3:30 AM) */}
      {result && result.openCount === 0 ? (
        <section className="empty-state" role="status">
          <div className="empty-icon navy">
            <Moon size={26} />
          </div>
          <h3>No outlets open right now</h3>
          <p>
            Every demo outlet is closed at <strong>{clockMeta.label}</strong>. No orders can
            be placed until kitchens reopen.
          </p>

          <div className="empty-actions">
            <button
              type="button"
              className="btn-primary"
              style={{ width: 'auto', padding: '10px 16px', fontSize: 13 }}
              onClick={() => onClockChange('1:30AM')}
            >
              Jump to 1:30 AM (4 open)
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => onClockChange('11PM')}
            >
              11:00 PM (6 open)
            </button>
          </div>

          <div style={{ width: '100%', textAlign: 'left', marginTop: 8 }}>
            <p
              style={{
                margin: '0 0 6px',
                fontSize: 11,
                fontWeight: 800,
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
                color: 'var(--ink-muted)',
              }}
            >
              Next opening times (Demo data)
            </p>
            <div className="closed-summary-list">
              {result.closedRestaurants.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  className="closed-row"
                  onClick={() => onOpenMenu(r.id)}
                >
                  <strong style={{ color: 'var(--navy)' }}>{r.name}</strong>
                  <span>Opens {r.opensNextLabel} · View</span>
                </button>
              ))}
            </div>
          </div>
        </section>
      ) : (
        <>
          {/* Filter chips */}
          <div className="filter-row" role="group" aria-label="Filter open outlets">
            <button
              type="button"
              className={`filter-pill ${under150 ? 'active' : ''}`}
              onClick={() => setUnder150((v) => !v)}
              aria-pressed={under150}
            >
              Under ₹150
            </button>

            <button
              type="button"
              className={`filter-pill ${fastest ? 'active' : ''}`}
              onClick={() => setFastest((v) => !v)}
              aria-pressed={fastest}
            >
              <Zap size={13} strokeWidth={2.5} />
              Fastest
            </button>

            <button
              type="button"
              className={`filter-pill veg-pill ${vegOnly ? 'active' : ''}`}
              onClick={() => setVegOnly((v) => !v)}
              aria-pressed={vegOnly}
              title="Show Pure Veg outlets only"
            >
              <FoodGlyph dietary="veg" />
              Veg
            </button>

            {hasActiveFilters && (
              <button
                type="button"
                className="btn-clear-pill orange"
                onClick={resetFilters}
                aria-label="Clear all filters"
              >
                <X size={12} strokeWidth={2.5} />
                Clear
              </button>
            )}
          </div>

          {/* Budget selector */}
          <BudgetBar budget={budget} onChange={onBudgetChange} compact />

          {/* Section heading */}
          <div className="section-heading">
            <h2>
              Open right now
              <span
                className="demo-chip soft tabular"
                style={{ fontSize: 10, padding: '2px 7px' }}
              >
                {result?.restaurants.length ?? 0}
              </span>
            </h2>
            <span className="sub">
              {fastest ? 'Sorted by fastest ETA' : `Live at ${clockMeta.label}`}
            </span>
          </div>

          {/* Open outlet list OR empty filter state */}
          {result && result.restaurants.length === 0 ? (
            <section className="empty-state">
              <div className="empty-icon">
                <Clock size={24} />
              </div>
              <h3>No open outlet matches those filters</h3>
              <p>
                Try turning off one filter — all {result.openCount} open outlets at{' '}
                {clockMeta.label} are still accepting orders.
              </p>
              <div className="empty-actions">
                <button type="button" className="btn-primary" style={{ width: 'auto', padding: '10px 16px', fontSize: 13 }} onClick={resetFilters}>
                  Reset filters
                </button>
              </div>
            </section>
          ) : (
            <div className="outlet-list">
              {result?.restaurants.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  className="outlet-card"
                  onClick={() => onOpenMenu(r.id)}
                >
                  <div className="outlet-top">
                    <div
                      className="outlet-avatar tabular"
                      style={{
                        background: r.accentSoft,
                        color: r.accentColor,
                        border: `1.5px solid ${r.accentColor}28`,
                      }}
                    >
                      <span>{r.mark}</span>
                      <span className="eta-mini">{r.etaMinutes}m</span>
                    </div>

                    <div className="outlet-info">
                      <div className="outlet-title-row">
                        <h3 className="outlet-name">{r.name}</h3>
                        <span className="rating-badge tabular">
                          <Star size={10} fill="currentColor" strokeWidth={0} />
                          {r.rating.toFixed(1)}
                        </span>
                      </div>
                      <p className="outlet-cuisines">
                        {r.cuisines.join(' · ')} · {r.distanceKm} km
                      </p>
                      <div className="outlet-meta-row tabular">
                        <span className={`meta-pill ${r.isFastestOpen ? 'fastest' : ''}`}>
                          {r.isFastestOpen ? <Zap size={10} strokeWidth={2.8} /> : <Clock size={10} />}
                          {r.etaMinutes} min{r.isFastestOpen ? ' · Fastest' : ''}
                        </span>
                        <span className="meta-pill">Starts ₹{r.startingPrice}</span>
                        {r.isPureVeg && <span className="meta-pill veg">Pure Veg</span>}
                      </div>
                    </div>
                  </div>

                  <div className="outlet-footer">
                    <span className="outlet-pack-hint tabular">
                      <Sparkles size={12} />
                      {r.availablePackCount} Exam {r.availablePackCount === 1 ? 'Pack' : 'Packs'}
                      {r.cheapestPackPrice ? ` from ₹${r.cheapestPackPrice}` : ''}
                    </span>
                    <span
                      className="outlet-fee-hint tabular"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }}
                    >
                      ₹{r.deliveryFee} delivery · Menu
                      <ChevronRight size={13} />
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* Subtle verification drawer for closed outlets (NOT rendered as open cards) */}
          {result && result.closedCount > 0 && (
            <div>
              <button
                type="button"
                className="closed-toggle"
                onClick={() => setShowClosedHours((v) => !v)}
                aria-expanded={showClosedHours}
              >
                <span>
                  {result.closedCount} {result.closedCount === 1 ? 'outlet' : 'outlets'} closed at{' '}
                  {clockMeta.label} (hidden above)
                </span>
                {showClosedHours ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
              </button>
              {showClosedHours && (
                <div className="closed-summary-list">
                  {result.closedRestaurants.map((r) => (
                    <div key={r.id} className="closed-row">
                      <button
                        type="button"
                        className="closed-row-btn"
                        onClick={() => onOpenMenu(r.id)}
                      >
                        <strong style={{ color: 'var(--navy)' }}>{r.name}</strong> ·{' '}
                        {r.hoursLabel}
                      </button>
                      <button
                        type="button"
                        style={{
                          fontSize: 11,
                          fontWeight: 800,
                          color: 'var(--orange)',
                          whiteSpace: 'nowrap',
                        }}
                        onClick={() => onClockChange('11PM')}
                      >
                        Try 11 PM
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}

      <p className="inline-footnote">
        <strong>Demo data</strong> · 6 mock campus outlets served via a single MCP-ready
        data layer. Cash on Delivery only · ₹1,000 cart cap.
      </p>
    </div>
  );
};
