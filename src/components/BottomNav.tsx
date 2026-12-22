import React from 'react';
import { Home, Navigation, ShoppingBag, Sparkles } from 'lucide-react';
import { ScreenId } from '../types';

interface BottomNavProps {
  activeScreen: ScreenId;
  cartCount: number;
  hasActiveOrder: boolean;
  onNavigate: (screen: ScreenId) => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeScreen,
  cartCount,
  hasActiveOrder,
  onNavigate,
}) => {
  const isHomeActive = activeScreen === 'home' || activeScreen === 'menu';
  const isCartActive = activeScreen === 'cart' || activeScreen === 'handoff';

  return (
    <nav className="bottom-nav" aria-label="Primary navigation">
      <button
        type="button"
        className={`nav-item ${isHomeActive ? 'active' : ''}`}
        onClick={() => onNavigate('home')}
        aria-current={isHomeActive ? 'page' : undefined}
      >
        <span className="nav-icon-wrap">
          <Home size={20} strokeWidth={isHomeActive ? 2.4 : 2} />
        </span>
        <span>Open Now</span>
      </button>

      <button
        type="button"
        className={`nav-item ${activeScreen === 'assistant' ? 'active' : ''}`}
        onClick={() => onNavigate('assistant')}
        aria-current={activeScreen === 'assistant' ? 'page' : undefined}
      >
        <span className="nav-icon-wrap">
          <Sparkles size={20} strokeWidth={activeScreen === 'assistant' ? 2.4 : 2} />
        </span>
        <span>Assistant</span>
      </button>

      <button
        type="button"
        className={`nav-item ${isCartActive ? 'active' : ''}`}
        onClick={() => onNavigate('cart')}
        aria-current={isCartActive ? 'page' : undefined}
      >
        <span className="nav-icon-wrap">
          <ShoppingBag size={20} strokeWidth={isCartActive ? 2.4 : 2} />
          {cartCount > 0 && <span className="nav-badge tabular">{cartCount}</span>}
        </span>
        <span>Cart</span>
      </button>

      <button
        type="button"
        className={`nav-item ${activeScreen === 'tracking' ? 'active' : ''}`}
        onClick={() => onNavigate('tracking')}
        aria-current={activeScreen === 'tracking' ? 'page' : undefined}
      >
        <span className="nav-icon-wrap">
          <Navigation size={20} strokeWidth={activeScreen === 'tracking' ? 2.4 : 2} />
          {hasActiveOrder && <span className="nav-live-dot" aria-hidden="true" />}
        </span>
        <span>Track</span>
      </button>
    </nav>
  );
};
