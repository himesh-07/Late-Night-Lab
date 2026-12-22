import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Banknote,
  Minus,
  Plus,
  ShoppingBag,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { CartSnapshot } from '../types';
import { DEMO_CLOCK_META } from '../data/mockOutlets';
import { FoodGlyph } from '../components/FoodGlyph';
import { BudgetBar } from '../components/BudgetBar';

interface CartScreenProps {
  cart: CartSnapshot;
  onBudgetChange: (budget: number) => void;
  onAddItem: (restaurantId: string, itemId: string) => void;
  onDecrementItem: (restaurantId: string, itemId: string) => void;
  onRemoveItem: (itemId: string) => void;
  onRemoveUnavailable: () => void;
  onClearCart: () => void;
  onOpenMenu: (restaurantId: string) => void;
  onBrowseHome: () => void;
  onAskAssistant: (prompt: string) => void;
  onProceedHandoff: () => void;
  onNotify: (message: string, tone?: 'default' | 'error' | 'success') => void;
}

export const CartScreen: React.FC<CartScreenProps> = ({
  cart,
  onBudgetChange,
  onAddItem,
  onDecrementItem,
  onRemoveItem,
  onRemoveUnavailable,
  onClearCart,
  onOpenMenu,
  onBrowseHome,
  onAskAssistant,
  onProceedHandoff,
  onNotify,
}) => {
  if (cart.items.length === 0 || !cart.restaurantId) {
    return (
      <div className="screen">
        <div className="empty-state" style={{ marginTop: 18 }}>
          <div className="empty-icon">
            <ShoppingBag size={26} />
          </div>
          <h3>Your cart is empty</h3>
          <p>
            Pick an Exam Survival Pack or snack from an outlet open right now at{' '}
            <strong>{DEMO_CLOCK_META[cart.clock].label}</strong>. No surprise fees — full bill
            shown here.
          </p>
          <div className="empty-actions">
            <button
              type="button"
              className="btn-primary"
              style={{ width: 'auto', padding: '10px 16px', fontSize: 13 }}
              onClick={onBrowseHome}
            >
              Browse open outlets
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => onAskAssistant('What is open now under ₹150?')}
            >
              <Sparkles size={14} color="#FC5200" />
              Ask Assistant
            </button>
          </div>
        </div>
      </div>
    );
  }

  const limitPercent = Math.min(100, Math.round((cart.bill.finalTotal / cart.cartLimit) * 100));
  const canProceed =
    cart.restaurantIsOpen &&
    !cart.hasSoldOutItems &&
    !cart.isOverCartLimit &&
    cart.bill.finalTotal > 0;

  return (
    <div className="screen">
      {/* Header card for active outlet */}
      <div className="card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <div style={{ minWidth: 0 }}>
          <span style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--ink-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            Ordering from (single outlet)
          </span>
          <h1 style={{ margin: '2px 0 0', fontSize: 16, fontWeight: 800, color: 'var(--navy)' }}>
            {cart.restaurantName}
          </h1>
          <span style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>
            {cart.restaurantIsOpen
              ? `Open · ~${cart.etaMinutes} min ETA`
              : `Closed at ${DEMO_CLOCK_META[cart.clock].label} (${cart.restaurantHoursLabel})`}
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6 }}>
          <button
            type="button"
            className="btn-ghost-orange"
            style={{ padding: '5px 10px', fontSize: 11 }}
            onClick={() => onOpenMenu(cart.restaurantId!)}
          >
            + Add more
          </button>
          <button
            type="button"
            className="btn-clear-pill"
            onClick={onClearCart}
          >
            <Trash2 size={11} />
            Clear cart
          </button>
        </div>
      </div>

      {/* Edge case: Restaurant closed after demo clock switched */}
      {!cart.restaurantIsOpen && (
        <div className="notice-banner danger" role="alert">
          <AlertTriangle size={16} />
          <div>
            <strong>{cart.restaurantName} is closed at {DEMO_CLOCK_META[cart.clock].label}.</strong>{' '}
            Switch back to an earlier clock or clear this cart to order from an open outlet.
            <div style={{ marginTop: 7 }}>
              <button
                type="button"
                className="btn-secondary"
                style={{ padding: '5px 10px', fontSize: 11.5, borderColor: 'var(--danger-border)', color: 'var(--danger)' }}
                onClick={onClearCart}
              >
                Clear cart &amp; pick open outlet
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edge case: Item became sold out after demo clock switched */}
      {cart.restaurantIsOpen && cart.hasSoldOutItems && (
        <div className="notice-banner danger" role="alert">
          <AlertTriangle size={16} />
          <div>
            <strong>An item in your cart sold out at {DEMO_CLOCK_META[cart.clock].label}.</strong>{' '}
            Remove unavailable items to continue checkout.
            <div style={{ marginTop: 7 }}>
              <button
                type="button"
                className="btn-secondary"
                style={{ padding: '5px 10px', fontSize: 11.5, borderColor: 'var(--danger-border)', color: 'var(--danger)' }}
                onClick={onRemoveUnavailable}
              >
                Remove unavailable
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cart items */}
      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="section-heading">
          <h2>Items ({cart.totalItemsCount})</h2>
          <span className="demo-chip soft" style={{ fontSize: 9.5 }}>Demo data</span>
        </div>

        {cart.items.map((line) => (
          <div
            key={line.itemId}
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              justifyContent: 'space-between',
              gap: 10,
              paddingBottom: 10,
              borderBottom: '1px dashed var(--border)',
              opacity: line.isSoldOut ? 0.65 : 1,
            }}
          >
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <FoodGlyph dietary={line.dietary} />
                <span
                  style={{
                    fontSize: 13.5,
                    fontWeight: 800,
                    color: line.isSoldOut ? 'var(--danger)' : 'var(--navy)',
                    textDecoration: line.isSoldOut ? 'line-through' : 'none',
                  }}
                >
                  {line.name}
                </span>
              </div>
              {line.isPack && line.packIncludes && (
                <div style={{ fontSize: 11, color: 'var(--ink-muted)', marginTop: 2 }}>
                  {line.packIncludes.join(' + ')}
                </div>
              )}
              {line.isSoldOut ? (
                <span className="sold-out-reason" style={{ marginTop: 4 }}>
                  Sold out · {line.soldOutReason}
                </span>
              ) : (
                <div className="tabular" style={{ fontSize: 12, fontWeight: 700, color: 'var(--ink-secondary)', marginTop: 3 }}>
                  ₹{line.unitPrice} × {line.quantity} = ₹{line.unitPrice * line.quantity}
                </div>
              )}
            </div>

            {line.isSoldOut ? (
              <button
                type="button"
                className="btn-secondary"
                style={{ padding: '6px 9px', fontSize: 11, color: 'var(--danger)' }}
                onClick={() => onRemoveItem(line.itemId)}
              >
                Remove
              </button>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                <div className="qty-stepper" style={{ minWidth: 80, height: 32 }}>
                  <button
                    type="button"
                    onClick={() => onDecrementItem(cart.restaurantId!, line.itemId)}
                    aria-label={`Decrease quantity of ${line.name}`}
                    style={{ width: 24, height: 24 }}
                  >
                    <Minus size={14} strokeWidth={2.6} />
                  </button>
                  <span className="tabular" style={{ fontSize: 12.5 }}>{line.quantity}</span>
                  <button
                    type="button"
                    onClick={() => onAddItem(cart.restaurantId!, line.itemId)}
                    aria-label={`Increase quantity of ${line.name}`}
                    style={{ width: 24, height: 24 }}
                  >
                    <Plus size={14} strokeWidth={2.6} />
                  </button>
                </div>
                <button
                  type="button"
                  className="item-remove-btn"
                  onClick={() => onRemoveItem(line.itemId)}
                  aria-label={`Remove ${line.name}`}
                  title={`Remove ${line.name}`}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            )}
          </div>
        ))}
        <span style={{ fontSize: 11, color: 'var(--ink-muted)' }}>
          Switching to another restaurant clears this cart (you’ll be asked first).
        </span>
      </section>

      {/* Hard Rs 1,000 COD Cart Limit Meter */}
      <div className="limit-meter">
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 800 }}>
          <span>COD cart limit</span>
          <span
            className="tabular"
            style={{
              color: cart.isOverCartLimit
                ? 'var(--danger)'
                : limitPercent >= 80
                  ? 'var(--amber)'
                  : 'var(--veg)',
            }}
          >
            ₹{cart.bill.finalTotal} / ₹{cart.cartLimit}
          </span>
        </div>
        <div className="limit-track" aria-hidden="true">
          <div
            className={`limit-fill ${
              cart.isOverCartLimit ? 'danger' : limitPercent >= 80 ? 'warn' : ''
            }`}
            style={{ width: `${limitPercent}%` }}
          />
        </div>
        <span style={{ fontSize: 11, color: 'var(--ink-muted)' }}>
          Hostel late-night orders cap final bill at ₹{cart.cartLimit} cash.
        </span>
      </div>

      {/* Over ₹1,000 error */}
      {cart.isOverCartLimit && (
        <div className="notice-banner danger" role="alert">
          <AlertTriangle size={16} />
          <div>
            <strong>Exceeds ₹{cart.cartLimit} COD limit.</strong> Remove items to bring final
            total under ₹{cart.cartLimit}.
          </div>
        </div>
      )}

      {/* User Budget Check */}
      <BudgetBar budget={cart.userBudget} onChange={onBudgetChange} compact />

      {cart.isOverBudget && !cart.isOverCartLimit && (
        <div className="notice-banner amber" role="status">
          <AlertTriangle size={16} />
          <div>
            <strong>
              ₹{cart.budgetDelta} above your ₹{cart.userBudget} budget.
            </strong>{' '}
            Item total is ₹{cart.bill.itemTotal}, but delivery + fees + GST bring the final
            bill to <strong>₹{cart.bill.finalTotal}</strong>.
            <div style={{ marginTop: 7, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn-secondary"
                style={{ padding: '5px 10px', fontSize: 11.5 }}
                onClick={() =>
                  onBudgetChange(Math.min(cart.cartLimit, Math.ceil(cart.bill.finalTotal / 50) * 50))
                }
              >
                Raise budget to ₹{Math.min(cart.cartLimit, Math.ceil(cart.bill.finalTotal / 50) * 50)}
              </button>
              <button
                type="button"
                className="btn-ghost-orange"
                style={{ padding: '5px 10px', fontSize: 11.5 }}
                onClick={() =>
                  onAskAssistant(`What is open now under ₹${cart.userBudget} final?`)
                }
              >
                Find cheaper options
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Exact Bill Breakdown */}
      <section className="card" aria-label="Full price breakdown">
        <div className="section-heading" style={{ marginBottom: 6 }}>
          <h2>Final bill breakdown</h2>
          <span className="sub">No hidden fees</span>
        </div>

        <div className="bill-row tabular">
          <span>Item total</span>
          <span>₹{cart.bill.itemTotal}</span>
        </div>
        <div className="bill-row tabular">
          <span>Delivery fee</span>
          <span>₹{cart.bill.deliveryFee}</span>
        </div>
        <div className="bill-row tabular">
          <span>Platform fee</span>
          <span>₹{cart.bill.platformFee}</span>
        </div>
        <div className="bill-row tabular">
          <span>Taxes (5% GST)</span>
          <span>₹{cart.bill.taxes}</span>
        </div>
        {cart.bill.totalSavings > 0 && (
          <div className="bill-row savings tabular">
            <span>Exam Survival Pack savings</span>
            <span>−₹{cart.bill.totalSavings}</span>
          </div>
        )}
        <div className="bill-row total tabular">
          <span>Final total to pay</span>
          <span>₹{cart.bill.finalTotal}</span>
        </div>
      </section>

      {/* Cash on Delivery only lock */}
      <button
        type="button"
        className="cod-lock"
        onClick={() =>
          onNotify(
            `Cash on Delivery only (max ₹${cart.cartLimit} final total). No online payment in this demo.`
          )
        }
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
          <div
            style={{
              width: 34,
              height: 34,
              borderRadius: 10,
              background: 'var(--orange)',
              color: '#fff',
              display: 'grid',
              placeItems: 'center',
              flexShrink: 0,
            }}
          >
            <Banknote size={17} />
          </div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 800, color: 'var(--navy)' }}>
              Cash on Delivery only
            </div>
            <div style={{ fontSize: 11, color: 'var(--ink-muted)' }}>
              No real payments, UPI, or cards in this prototype
            </div>
          </div>
        </div>
        <span className="demo-chip simulated">COD only</span>
      </button>

      <button
        type="button"
        className="btn-primary tabular"
        aria-disabled={!canProceed}
        onClick={() => {
          if (!cart.restaurantIsOpen) {
            onNotify(
              `${cart.restaurantName} is closed at ${DEMO_CLOCK_META[cart.clock].label}. Clear cart or change clock.`,
              'error'
            );
            return;
          }
          if (cart.hasSoldOutItems) {
            onNotify('Remove sold-out items before choosing gate handoff.', 'error');
            return;
          }
          if (cart.isOverCartLimit) {
            onNotify(`Remove items to bring total under ₹${cart.cartLimit} COD cap.`, 'error');
            return;
          }
          onProceedHandoff();
        }}
      >
        Choose Gate Handoff · ₹{cart.bill.finalTotal}
        <ArrowRight size={17} />
      </button>
    </div>
  );
};
