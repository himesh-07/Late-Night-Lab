import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import {
  CartSnapshot,
  ChatMessage,
  DemoClock,
  HostelBlock,
  ScreenId,
  SimulatedOrder,
  SimulatedTimeSlot,
  UpdateCartResult,
} from './types';
import {
  advanceSimulatedOrder,
  createSimulatedOrder,
  getActiveOrder,
  getCart,
  getDemoClock,
  getHostelBlock,
  getUserBudget,
  resetSimulatedOrder,
  searchRestaurants,
  setDemoClock,
  setHostelBlock,
  setSimulatedOrderStep,
  setUserBudget,
  subscribeDataLayer,
  updateCart,
} from './data/dataLayer';
import { DEMO_CLOCK_META } from './data/mockOutlets';
import { createWelcomeMessage } from './assistant/nightAssistant';
import { PhoneShell } from './components/PhoneShell';
import { TopBar } from './components/TopBar';
import { BottomNav } from './components/BottomNav';
import { SwitchCartModal } from './components/SwitchCartModal';
import { ClearConfirmModal } from './components/ClearConfirmModal';
import { Toast } from './components/Toast';
import { HomeScreen } from './screens/HomeScreen';
import { MenuScreen } from './screens/MenuScreen';
import { AssistantScreen } from './screens/AssistantScreen';
import { CartScreen } from './screens/CartScreen';
import { HandoffScreen } from './screens/HandoffScreen';
import { TrackingScreen } from './screens/TrackingScreen';

export const App: React.FC = () => {
  const [clock, setClockState] = useState<DemoClock>(() => getDemoClock());
  const [hostelBlock, setBlockState] = useState<HostelBlock>(() => getHostelBlock());
  const [budget, setBudgetState] = useState<number>(() => getUserBudget());
  const [cart, setCart] = useState<CartSnapshot | null>(null);
  const [activeOrder, setActiveOrder] = useState<SimulatedOrder | null>(() => getActiveOrder());

  const [activeScreen, setActiveScreen] = useState<ScreenId>('home');
  const [selectedRestaurantId, setSelectedRestaurantId] = useState<string>('chai-bun-works');
  const [visitedScreens, setVisitedScreens] = useState<Set<ScreenId>>(
    () => new Set<ScreenId>(['home'])
  );

  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    createWelcomeMessage(getDemoClock()),
  ]);
  const [pendingPrompt, setPendingPrompt] = useState<string | null>(null);

  const [switchConflict, setSwitchConflict] = useState<{
    conflict: NonNullable<UpdateCartResult['conflict']>;
    nextItemId: string;
  } | null>(null);

  const [clearDialog, setClearDialog] = useState<
    | null
    | { kind: 'cart' }
    | { kind: 'chat' }
    | { kind: 'order' }
  >(null);

  const [toast, setToast] = useState<{
    message: string;
    tone: 'default' | 'error' | 'success';
  } | null>(null);
  const toastTimer = useRef<number | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const showToast = useCallback(
    (message: string, tone: 'default' | 'error' | 'success' = 'default') => {
      if (toastTimer.current) {
        window.clearTimeout(toastTimer.current);
      }
      setToast({ message, tone });
      toastTimer.current = window.setTimeout(() => setToast(null), 2600);
    },
    []
  );

  const syncFromStore = useCallback(async () => {
    const currentClock = getDemoClock();
    setClockState(currentClock);
    setBlockState(getHostelBlock());
    setBudgetState(getUserBudget());
    setActiveOrder(getActiveOrder());
    const snap = await getCart(currentClock);
    setCart(snap);
  }, []);

  useEffect(() => {
    void syncFromStore();
    return subscribeDataLayer(() => {
      void syncFromStore();
    });
  }, [syncFromStore]);

  const navigate = useCallback((screen: ScreenId) => {
    setActiveScreen(screen);
    setVisitedScreens((prev) => {
      if (prev.has(screen)) return prev;
      const next = new Set(prev);
      next.add(screen);
      return next;
    });
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
  }, []);

  const handleClockChange = useCallback(
    async (nextClock: DemoClock) => {
      if (nextClock === clock) return;
      setDemoClock(nextClock);
      const search = await searchRestaurants({ clock: nextClock });
      const snap = await getCart(nextClock);

      if (snap.items.length > 0 && !snap.restaurantIsOpen) {
        showToast(
          `${DEMO_CLOCK_META[nextClock].label} · ${snap.restaurantName} is now closed!`,
          'error'
        );
      } else if (snap.hasSoldOutItems) {
        showToast(
          `${DEMO_CLOCK_META[nextClock].label} · An item in your cart just sold out.`,
          'error'
        );
      } else {
        showToast(
          `${DEMO_CLOCK_META[nextClock].label} · ${search.openCount} of ${search.totalCount} outlets open`,
          search.openCount === 0 ? 'error' : 'default'
        );
      }
    },
    [clock, showToast]
  );

  const handleBlockChange = useCallback(
    (block: HostelBlock) => {
      setHostelBlock(block);
      showToast(`Pickup walk times set for ${block}`);
    },
    [showToast]
  );

  const handleBudgetChange = useCallback((nextBudget: number) => {
    setUserBudget(nextBudget);
  }, []);

  const handleOpenMenu = useCallback(
    (restaurantId: string) => {
      setSelectedRestaurantId(restaurantId);
      navigate('menu');
    },
    [navigate]
  );

  const handleOpenAssistant = useCallback(
    (prefillPrompt?: string) => {
      if (prefillPrompt) {
        setPendingPrompt(prefillPrompt);
      }
      navigate('assistant');
    },
    [navigate]
  );

  const handleAddItem = useCallback(
    async (restaurantId: string, itemId: string, forceReplace = false) => {
      const res = await updateCart(
        { type: 'add', restaurantId, itemId, forceReplace },
        clock
      );
      if (res.status === 'requires_switch' && res.conflict) {
        setSwitchConflict({ conflict: res.conflict, nextItemId: itemId });
        return;
      }
      if (res.status === 'ok') {
        const budgetNote = res.cart.isOverBudget
          ? ` · ₹${res.cart.budgetDelta} over ₹${res.cart.userBudget} budget`
          : '';
        showToast(
          `${res.message} Bill ₹${res.cart.bill.finalTotal} COD${budgetNote}`,
          res.cart.isOverBudget ? 'default' : 'success'
        );
        return;
      }
      showToast(res.message, 'error');
    },
    [clock, showToast]
  );

  const handleDecrementItem = useCallback(
    async (restaurantId: string, itemId: string) => {
      await updateCart({ type: 'decrement', restaurantId, itemId }, clock);
    },
    [clock]
  );

  const handleRemoveItem = useCallback(
    async (itemId: string) => {
      const res = await updateCart({ type: 'remove', itemId }, clock);
      showToast(res.message);
    },
    [clock, showToast]
  );

  const handleRemoveUnavailable = useCallback(async () => {
    const res = await updateCart({ type: 'remove_unavailable' }, clock);
    showToast(res.message, 'success');
  }, [clock, showToast]);

  const handleClearCart = useCallback(async () => {
    await updateCart({ type: 'clear' }, clock);
    showToast('Cart cleared');
  }, [clock, showToast]);

  const handleRequestClearCart = useCallback(() => {
    setClearDialog({ kind: 'cart' });
  }, []);

  const handleRequestResetChat = useCallback(() => {
    if (messages.length <= 1) {
      setMessages([createWelcomeMessage(clock)]);
      showToast('Chat is already clear');
      return;
    }
    setClearDialog({ kind: 'chat' });
  }, [clock, messages.length, showToast]);

  const handleRequestClearOrder = useCallback(() => {
    setClearDialog({ kind: 'order' });
  }, []);

  const handleConfirmClearDialog = useCallback(async () => {
    if (!clearDialog) return;
    const { kind } = clearDialog;
    setClearDialog(null);
    if (kind === 'cart') {
      await handleClearCart();
    } else if (kind === 'chat') {
      setMessages([createWelcomeMessage(clock)]);
      showToast('Chat cleared');
    } else if (kind === 'order') {
      resetSimulatedOrder();
      showToast('Order cleared — ready for a fresh demo');
      navigate('home');
    }
  }, [clearDialog, clock, handleClearCart, navigate, showToast]);

  const handleConfirmSwitch = useCallback(async () => {
    if (!switchConflict) return;
    const { conflict, nextItemId } = switchConflict;
    setSwitchConflict(null);
    await handleAddItem(conflict.nextRestaurantId, nextItemId, true);
  }, [handleAddItem, switchConflict]);

  const handleConfirmOrder = useCallback(
    (payload: {
      handoffPointId: string;
      timeSlot: SimulatedTimeSlot;
      studentNote: string;
    }) => {
      const created = createSimulatedOrder(payload);
      if (!created) {
        showToast('Could not place order — check cart availability.', 'error');
        return;
      }
      showToast(`Simulated order ${created.orderId} confirmed!`, 'success');
      navigate('tracking');
    },
    [navigate, showToast]
  );

  const handleAdvanceOrder = useCallback(() => {
    const updated = advanceSimulatedOrder();
    if (updated) {
      const step = updated.steps[updated.currentStepIndex];
      showToast(step.title, 'success');
    }
  }, [showToast]);

  const handleJumpOrderStep = useCallback(
    (stepIndex: number) => {
      const updated = setSimulatedOrderStep(stepIndex);
      if (updated) {
        showToast(`Status: ${updated.steps[updated.currentStepIndex].title}`);
      }
    },
    [showToast]
  );

  const showFloatingCart =
    (activeScreen === 'home' || activeScreen === 'menu') &&
    cart !== null &&
    cart.totalItemsCount > 0;

  const cartHasWarning =
    cart !== null && (!cart.restaurantIsOpen || cart.hasSoldOutItems || cart.isOverBudget || cart.isOverCartLimit);

  return (
    <PhoneShell
      activeScreen={activeScreen}
      clock={clock}
      visitedScreens={visitedScreens}
      hasActiveOrder={Boolean(activeOrder)}
      onJumpScreen={navigate}
      onSetClock={(c) => void handleClockChange(c)}
    >
      <TopBar
        clock={clock}
        onClockChange={(c) => void handleClockChange(c)}
        hostelBlock={hostelBlock}
        onBlockChange={handleBlockChange}
        onLogoClick={() => navigate('home')}
      />

      {toast && <Toast message={toast.message} tone={toast.tone} />}

      {activeScreen === 'assistant' ? (
        <div
          style={{
            flex: 1,
            minHeight: 0,
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
          }}
        >
          <AssistantScreen
            clock={clock}
            messages={messages}
            pendingPrompt={pendingPrompt}
            onConsumePendingPrompt={() => setPendingPrompt(null)}
            onAppendMessages={(newMsgs) => setMessages((prev) => [...prev, ...newMsgs])}
            onResetChat={handleRequestResetChat}
            onOpenMenu={handleOpenMenu}
            onAddItem={(restId, itemId) => void handleAddItem(restId, itemId)}
            onGoToCartOrHandoff={() =>
              navigate(cart && cart.items.length > 0 ? 'handoff' : 'cart')
            }
            onNotify={showToast}
          />
        </div>
      ) : (
        <div
          ref={scrollRef}
          className={`phone-scroll ${showFloatingCart ? '' : 'no-sticky-bar'}`}
        >
          {activeScreen === 'home' && (
            <HomeScreen
              clock={clock}
              budget={budget}
              onBudgetChange={handleBudgetChange}
              onClockChange={(c) => void handleClockChange(c)}
              onOpenMenu={handleOpenMenu}
              onOpenAssistant={handleOpenAssistant}
            />
          )}

          {activeScreen === 'menu' && cart && (
            <MenuScreen
              restaurantId={selectedRestaurantId}
              clock={clock}
              cart={cart}
              onBack={() => navigate('home')}
              onClockChange={(c) => void handleClockChange(c)}
              onAddItem={(restId, itemId) => void handleAddItem(restId, itemId)}
              onDecrementItem={(restId, itemId) => void handleDecrementItem(restId, itemId)}
              onNotify={showToast}
            />
          )}

          {activeScreen === 'cart' && cart && (
            <CartScreen
              cart={cart}
              onBudgetChange={handleBudgetChange}
              onAddItem={(restId, itemId) => void handleAddItem(restId, itemId)}
              onDecrementItem={(restId, itemId) => void handleDecrementItem(restId, itemId)}
              onRemoveItem={(itemId) => void handleRemoveItem(itemId)}
              onRemoveUnavailable={() => void handleRemoveUnavailable()}
              onClearCart={handleRequestClearCart}
              onOpenMenu={handleOpenMenu}
              onBrowseHome={() => navigate('home')}
              onAskAssistant={handleOpenAssistant}
              onProceedHandoff={() => navigate('handoff')}
              onNotify={showToast}
            />
          )}

          {activeScreen === 'handoff' && cart && (
            <HandoffScreen
              cart={cart}
              hostelBlock={hostelBlock}
              onBack={() => navigate('cart')}
              onConfirmOrder={handleConfirmOrder}
              onNotify={showToast}
            />
          )}

          {activeScreen === 'tracking' && (
            <TrackingScreen
              order={activeOrder}
              hasCartItems={Boolean(cart && cart.items.length > 0)}
              onAdvanceStep={handleAdvanceOrder}
              onJumpToStep={handleJumpOrderStep}
              onResetOrder={handleRequestClearOrder}
              onGoHome={() => navigate('home')}
              onGoCart={() => navigate('cart')}
              onNotify={showToast}
            />
          )}
        </div>
      )}

      {showFloatingCart && cart && (
        <div
          className={`floating-cart-bar ${cartHasWarning ? 'warn' : ''}`}
          role="region"
          aria-label="Cart summary"
        >
          <div className="floating-cart-meta">
            <div className="floating-cart-title tabular">
              <span>
                {cart.totalItemsCount} {cart.totalItemsCount === 1 ? 'item' : 'items'}
              </span>
              <span>·</span>
              <span>₹{cart.bill.finalTotal} final</span>
            </div>
            <div className="floating-cart-sub">
              {!cart.restaurantIsOpen
                ? `${cart.restaurantName} closed at ${DEMO_CLOCK_META[clock].shortLabel}`
                : cart.hasSoldOutItems
                  ? 'Item sold out — review cart'
                  : cart.isOverCartLimit
                    ? 'Exceeds ₹1,000 COD limit'
                    : cart.isOverBudget
                      ? `₹${cart.budgetDelta} over your ₹${cart.userBudget} budget`
                      : `${cart.restaurantName} · COD`}
            </div>
          </div>

          <button
            type="button"
            className="floating-cart-cta"
            onClick={() => navigate('cart')}
          >
            View Cart
            <ArrowRight size={14} />
          </button>
        </div>
      )}

      <BottomNav
        activeScreen={activeScreen}
        cartCount={cart?.totalItemsCount ?? 0}
        hasActiveOrder={Boolean(activeOrder)}
        onNavigate={navigate}
      />

      {switchConflict && (
        <SwitchCartModal
          conflict={switchConflict.conflict}
          onCancel={() => setSwitchConflict(null)}
          onConfirmSwitch={() => void handleConfirmSwitch()}
        />
      )}

      {clearDialog && (
        <ClearConfirmModal
          title={
            clearDialog.kind === 'cart'
              ? 'Clear your cart?'
              : clearDialog.kind === 'chat'
                ? 'Clear chat history?'
                : 'Clear simulated order?'
          }
          description={
            clearDialog.kind === 'cart' && cart
              ? `Remove all ${cart.totalItemsCount} ${
                  cart.totalItemsCount === 1 ? 'item' : 'items'
                } from ${cart.restaurantName ?? 'this outlet'} (final total ₹${cart.bill.finalTotal}).`
              : clearDialog.kind === 'chat'
                ? `This clears ${messages.length - 1} chat ${
                    messages.length - 1 === 1 ? 'message' : 'messages'
                  } and resets Night Assistant for ${DEMO_CLOCK_META[clock].label}.`
                : 'This clears the current simulated tracking order and Gate OTP so you can start a fresh demo from Open Now.'
          }
          confirmLabel={
            clearDialog.kind === 'cart'
              ? 'Clear cart'
              : clearDialog.kind === 'chat'
                ? 'Clear chat'
                : 'Clear & restart'
          }
          cancelLabel={
            clearDialog.kind === 'cart'
              ? 'Keep items'
              : clearDialog.kind === 'chat'
                ? 'Keep chat'
                : 'Keep tracking'
          }
          tone={clearDialog.kind === 'chat' ? 'orange' : 'danger'}
          onCancel={() => setClearDialog(null)}
          onConfirm={() => void handleConfirmClearDialog()}
        />
      )}
    </PhoneShell>
  );
};

export default App;
