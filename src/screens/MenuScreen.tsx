import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ChevronLeft,
  Clock,
  Minus,
  Plus,
  ShieldCheck,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { CartSnapshot, DemoClock, MenuItemCategory, MenuItemView, MenuResult } from '../types';
import { getMenu } from '../data/dataLayer';
import { DEMO_CLOCK_META } from '../data/mockOutlets';
import { FoodGlyph } from '../components/FoodGlyph';

interface MenuScreenProps {
  restaurantId: string;
  clock: DemoClock;
  cart: CartSnapshot;
  onBack: () => void;
  onClockChange: (next: DemoClock) => void;
  onAddItem: (restaurantId: string, itemId: string) => void;
  onDecrementItem: (restaurantId: string, itemId: string) => void;
  onNotify: (message: string, tone?: 'default' | 'error' | 'success') => void;
}

const REGULAR_CATEGORIES: MenuItemCategory[] = ['Quick Bites', 'Mains & Bowls', 'Drinks'];

export const MenuScreen: React.FC<MenuScreenProps> = ({
  restaurantId,
  clock,
  cart,
  onBack,
  onClockChange,
  onAddItem,
  onDecrementItem,
  onNotify,
}) => {
  const [menu, setMenu] = useState<MenuResult | null>(null);
  const [vegOnly, setVegOnly] = useState(false);

  useEffect(() => {
    let active = true;
    getMenu(restaurantId, clock).then((res) => {
      if (active) setMenu(res);
    });
    return () => {
      active = false;
    };
  }, [restaurantId, clock]);

  if (!menu) {
    return (
      <div className="screen">
        <div className="empty-state">
          <h3>Loading outlet menu…</h3>
        </div>
      </div>
    );
  }

  const { restaurant } = menu;
  const getQtyInCart = (itemId: string): number => {
    if (cart.restaurantId !== restaurant.id) return 0;
    return cart.items.find((i) => i.itemId === itemId)?.quantity ?? 0;
  };

  const filteredPacks = vegOnly ? menu.packs.filter((p) => p.dietary === 'veg') : menu.packs;
  const filteredRegular = vegOnly ? menu.items.filter((i) => i.dietary === 'veg') : menu.items;

  const renderControl = (item: MenuItemView) => {
    const qty = getQtyInCart(item.id);
    if (!restaurant.isOpen) {
      return (
        <button
          type="button"
          className="add-btn sold-out-btn"
          aria-disabled="true"
          onClick={() =>
            onNotify(
              `${restaurant.name} is closed at ${DEMO_CLOCK_META[clock].label}. Switch to 11 PM to order.`,
              'error'
            )
          }
        >
          Closed
        </button>
      );
    }
    if (item.isSoldOut) {
      return (
        <button
          type="button"
          className="add-btn sold-out-btn"
          aria-disabled="true"
          onClick={() =>
            onNotify(
              item.soldOutReason ?? `${item.name} is sold out right now.`,
              'error'
            )
          }
        >
          Sold out
        </button>
      );
    }
    if (qty > 0) {
      return (
        <div className="qty-stepper" aria-label={`Quantity of ${item.name}`}>
          <button
            type="button"
            onClick={() => onDecrementItem(restaurant.id, item.id)}
            aria-label={`Remove one ${item.name}`}
          >
            <Minus size={15} strokeWidth={2.6} />
          </button>
          <span className="tabular">{qty}</span>
          <button
            type="button"
            onClick={() => onAddItem(restaurant.id, item.id)}
            aria-label={`Add one more ${item.name}`}
          >
            <Plus size={15} strokeWidth={2.6} />
          </button>
        </div>
      );
    }
    return (
      <button
        type="button"
        className="add-btn"
        onClick={() => onAddItem(restaurant.id, item.id)}
      >
        <Plus size={14} strokeWidth={2.6} />
        ADD
      </button>
    );
  };

  return (
    <div className="screen">
      <div className="menu-back-bar">
        <button type="button" className="back-btn" onClick={onBack}>
          <ChevronLeft size={16} />
          Open Now
        </button>

        {!restaurant.isPureVeg && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button
              type="button"
              className={`filter-pill veg-pill ${vegOnly ? 'active' : ''}`}
              style={{ padding: '6px 11px', fontSize: 11.5 }}
              onClick={() => setVegOnly((v) => !v)}
              aria-pressed={vegOnly}
            >
              <FoodGlyph dietary="veg" />
              Veg only
            </button>
            {vegOnly && (
              <button
                type="button"
                className="btn-clear-pill"
                onClick={() => setVegOnly(false)}
                aria-label="Clear veg filter"
              >
                <X size={12} />
                Clear
              </button>
            )}
          </div>
        )}
      </div>

      {/* Restaurant Header Card */}
      <section className="menu-hero">
        <div className="menu-hero-top">
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
              <span
                className="demo-chip soft"
                style={{
                  color: restaurant.isOpen ? 'var(--veg)' : 'var(--danger)',
                  background: restaurant.isOpen ? 'var(--veg-bg)' : 'var(--danger-bg)',
                  borderColor: restaurant.isOpen ? 'var(--veg-border)' : 'var(--danger-border)',
                }}
              >
                {restaurant.isOpen ? 'Accepting orders' : `Closed at ${DEMO_CLOCK_META[clock].label}`}
              </span>
              {restaurant.isPureVeg && <span className="meta-pill veg">Pure Veg</span>}
            </div>
            <h1>{restaurant.name}</h1>
            <p className="tagline">{restaurant.tagline}</p>
          </div>
          <span className="rating-badge tabular" style={{ fontSize: 12.5, padding: '4px 8px' }}>
            <Star size={12} fill="currentColor" strokeWidth={0} />
            {restaurant.rating.toFixed(1)}
          </span>
        </div>

        <div className="menu-stat-grid tabular">
          <div className="menu-stat">
            <strong>{restaurant.isOpen ? `${restaurant.etaMinutes} min` : 'Closed'}</strong>
            <span>ETA now</span>
          </div>
          <div className="menu-stat">
            <strong>₹{restaurant.deliveryFee}</strong>
            <span>Delivery fee</span>
          </div>
          <div className="menu-stat">
            <strong>₹{restaurant.startingPrice}+</strong>
            <span>Starts at</span>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            fontSize: 11.5,
            color: 'var(--ink-secondary)',
          }}
        >
          <Clock size={12} color="#FC5200" />
          <span>
            {restaurant.hoursLabel} · {restaurant.lastOrderLabel}
          </span>
        </div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            fontSize: 11.5,
            color: 'var(--ink-muted)',
          }}
        >
          <ShieldCheck size={12} color="#15803D" />
          <span>{restaurant.gateNote}</span>
        </div>
      </section>

      {/* Closed Banner if demo clock moved past closing time */}
      {!restaurant.isOpen && (
        <div className="notice-banner danger" role="alert">
          <AlertCircle size={16} />
          <div>
            <strong>{restaurant.name} is closed at {DEMO_CLOCK_META[clock].label}.</strong> Opens{' '}
            {restaurant.opensNextLabel}. Ordering is disabled right now.
            <div style={{ marginTop: 6, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn-secondary"
                style={{ padding: '5px 10px', fontSize: 11.5 }}
                onClick={onBack}
              >
                See open outlets
              </button>
              <button
                type="button"
                className="btn-ghost-orange"
                style={{ padding: '5px 10px', fontSize: 11.5 }}
                onClick={() => onClockChange('11PM')}
              >
                Switch to 11 PM
              </button>
            </div>
          </div>
        </div>
      )}

      {vegOnly && filteredPacks.length === 0 && filteredRegular.length === 0 && (
        <section className="empty-state">
          <h3>No veg items on this menu</h3>
          <p>Clear the Veg only filter to see all available items at {restaurant.name}.</p>
          <button
            type="button"
            className="btn-primary"
            style={{ width: 'auto', padding: '10px 16px', fontSize: 13 }}
            onClick={() => setVegOnly(false)}
          >
            Clear veg filter
          </button>
        </section>
      )}

      {/* Exam Survival Packs */}
      {filteredPacks.length > 0 && (
        <section style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="section-heading">
            <h2>
              <Sparkles size={15} color="#FC5200" />
              Exam Survival Packs
            </h2>
            <span className="demo-chip soft" style={{ fontSize: 9.5 }}>
              Restaurant-approved
            </span>
          </div>

          {filteredPacks.map((pack) => {
            const savings =
              pack.regularPrice && pack.regularPrice > pack.price
                ? pack.regularPrice - pack.price
                : 0;
            return (
              <article
                key={pack.id}
                className={`pack-card ${pack.isSoldOut ? 'sold-out' : ''}`}
              >
                <div className="pack-header">
                  <div style={{ minWidth: 0 }}>
                    <span className="pack-kicker">
                      Sample combo · {pack.serves ?? 'Serves 1'}
                      {pack.badge ? ` · ${pack.badge}` : ''}
                    </span>
                    <div className="pack-title-row">
                      <FoodGlyph dietary={pack.dietary} />
                      <h3 className="pack-title">{pack.name}</h3>
                    </div>
                  </div>
                </div>

                <p className="menu-item-desc" style={{ margin: 0 }}>
                  {pack.description}
                </p>

                {pack.packIncludes && (
                  <div className="pack-includes">
                    {pack.packIncludes.map((inc) => (
                      <span key={inc} className="pack-include-chip">
                        + {inc}
                      </span>
                    ))}
                  </div>
                )}

                {pack.isSoldOut && pack.soldOutReason && (
                  <span className="sold-out-reason">{pack.soldOutReason}</span>
                )}

                <div className="pack-bottom">
                  <div className="price-stack tabular">
                    <div className="price-main-row">
                      <span className="price-now">₹{pack.price}</span>
                      {savings > 0 && (
                        <>
                          <span className="price-strike">₹{pack.regularPrice}</span>
                          <span className="price-save">Save ₹{savings}</span>
                        </>
                      )}
                    </div>
                    <span className="price-final-hint">
                      Est. ₹{pack.soloFinalTotal} final solo (incl. fees &amp; GST)
                    </span>
                  </div>
                  {renderControl(pack)}
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* Regular Menu Categories */}
      {REGULAR_CATEGORIES.map((category) => {
        const itemsInCat = filteredRegular.filter((i) => i.category === category);
        if (itemsInCat.length === 0) return null;
        return (
          <section key={category} style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            <div className="section-heading">
              <h2>{category}</h2>
              <span className="sub tabular">{itemsInCat.length} items</span>
            </div>

            {itemsInCat.map((item) => (
              <article
                key={item.id}
                className={`menu-item-card ${item.isSoldOut ? 'sold-out' : ''}`}
              >
                <div className="menu-item-left">
                  <FoodGlyph dietary={item.dietary} label />
                  <h3 className="menu-item-name">{item.name}</h3>
                  <p className="menu-item-desc">{item.description}</p>
                  <div
                    className="tabular"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      fontSize: 13.5,
                      fontWeight: 800,
                      color: 'var(--navy)',
                    }}
                  >
                    <span>₹{item.price}</span>
                    <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--ink-muted)' }}>
                      ~{item.prepMinutes}m prep · est. ₹{item.soloFinalTotal} final
                    </span>
                  </div>
                  {item.isSoldOut && (
                    <span className="sold-out-reason">
                      Sold out · {item.soldOutReason ?? 'Unavailable right now.'}
                    </span>
                  )}
                </div>

                <div style={{ paddingTop: 14 }}>{renderControl(item)}</div>
              </article>
            ))}
          </section>
        );
      })}

      <p className="inline-footnote">
        <strong>Demo data</strong> · Exam Survival Packs are sample combos approved for
        prototype display. Exact bill shown in Cart.
      </p>
    </div>
  );
};
