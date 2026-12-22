/**
 * Single MCP-ready data layer for Late Night Lab.
 *
 * Future Swiggy Food MCP integration (via a backend proxy — never expose keys in browser):
 *   - searchRestaurants(...)  -> MCP tool `restaurants.search`
 *   - getMenu(...)            -> MCP tool `menu.get`
 *   - updateCart(...)         -> MCP tool `cart.update`
 *   - getCart(...)            -> MCP tool `cart.get`
 *
 * Right now every call resolves against local mock DEMO DATA (`mockOutlets.ts`),
 * keeping all pricing, availability, sold-out checks, cart rules, and order simulation
 * in ONE place so UI components and the Night Assistant never invent values.
 */

import {
  CartBill,
  CartLine,
  CartSnapshot,
  DemoClock,
  HandoffPoint,
  HostelBlock,
  MenuItem,
  MenuItemView,
  MenuResult,
  OrderStep,
  Restaurant,
  RestaurantSummary,
  SearchRestaurantsParams,
  SearchRestaurantsResult,
  SimulatedOrder,
  SimulatedTimeSlot,
  UpdateCartAction,
  UpdateCartResult,
} from '../types';
import { DEMO_CLOCK_META, FEE_CONFIG, HANDOFF_POINTS, MOCK_RESTAURANTS } from './mockOutlets';

export interface McpAdapterConfig {
  mode: 'demo-mock' | 'swiggy-food-mcp';
  backendBaseUrl?: string;
}

export const DATA_LAYER_CONFIG: McpAdapterConfig = {
  mode: 'demo-mock',
  backendBaseUrl: undefined,
};

interface InternalCartState {
  restaurantId: string | null;
  items: Array<{ itemId: string; quantity: number }>;
}

interface InternalStore {
  clock: DemoClock;
  hostelBlock: HostelBlock;
  userBudget: number;
  cart: InternalCartState;
  activeOrder: SimulatedOrder | null;
}

const DEFAULT_STORE: InternalStore = {
  clock: '1:30AM', // Matches the core demo flow starting at 1:30 AM
  hostelBlock: 'Block B',
  userBudget: 250,
  cart: {
    restaurantId: null,
    items: [],
  },
  activeOrder: null,
};

let store: InternalStore = structuredClone(DEFAULT_STORE);

const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((cb) => cb());
}

export function subscribeDataLayer(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

function findRestaurant(restaurantId: string): Restaurant | undefined {
  return MOCK_RESTAURANTS.find((r) => r.id === restaurantId);
}

function findMenuItem(restaurant: Restaurant, itemId: string): MenuItem | undefined {
  return restaurant.menu.find((m) => m.id === itemId);
}

function isItemSoldOut(item: MenuItem, clock: DemoClock): boolean {
  return Boolean(item.soldOutAt?.includes(clock));
}

export function computeBill(
  itemTotal: number,
  deliveryFee: number,
  totalSavings = 0
): CartBill {
  if (itemTotal <= 0) {
    return {
      itemTotal: 0,
      deliveryFee: 0,
      platformFee: 0,
      taxes: 0,
      finalTotal: 0,
      totalSavings: 0,
    };
  }
  const platformFee = FEE_CONFIG.platformFee;
  const taxes = Math.round(itemTotal * FEE_CONFIG.gstRate);
  const finalTotal = itemTotal + deliveryFee + platformFee + taxes;
  return {
    itemTotal,
    deliveryFee,
    platformFee,
    taxes,
    finalTotal,
    totalSavings,
  };
}

function buildRestaurantSummary(
  restaurant: Restaurant,
  clock: DemoClock,
  fastestOpenEta: number | null
): RestaurantSummary {
  const isOpen = restaurant.openAt.includes(clock);
  const etaMinutes = isOpen ? restaurant.etaByClock[clock] : 0;

  // Single source of truth: compute starting price from actual available items (fallback to all items)
  const availableItems = restaurant.menu.filter((m) => !isItemSoldOut(m, clock));
  const pool = availableItems.length > 0 ? availableItems : restaurant.menu;
  const startingPrice = Math.min(...pool.map((m) => m.price));

  const availablePacks = availableItems.filter((m) => m.isPack);
  const cheapestPackPrice =
    availablePacks.length > 0 ? Math.min(...availablePacks.map((m) => m.price)) : null;

  const soldOutCount = restaurant.menu.filter((m) => isItemSoldOut(m, clock)).length;

  return {
    id: restaurant.id,
    name: restaurant.name,
    shortName: restaurant.shortName,
    tagline: restaurant.tagline,
    cuisines: restaurant.cuisines,
    isPureVeg: restaurant.isPureVeg,
    rating: restaurant.rating,
    ratingCount: restaurant.ratingCount,
    distanceKm: restaurant.distanceKm,
    hoursLabel: restaurant.hoursLabel,
    opensNextLabel: restaurant.opensNextLabel,
    isOpen,
    etaMinutes,
    deliveryFee: restaurant.deliveryFee,
    platformFee: FEE_CONFIG.platformFee,
    startingPrice,
    cheapestPackPrice,
    availablePackCount: availablePacks.length,
    soldOutCount,
    lastOrderLabel: restaurant.lastOrderLabel,
    gateNote: restaurant.gateNote,
    accentColor: restaurant.accentColor,
    accentSoft: restaurant.accentSoft,
    mark: restaurant.mark,
    isFastestOpen: isOpen && fastestOpenEta !== null && etaMinutes === fastestOpenEta,
  };
}

function buildCartSnapshot(clock: DemoClock = store.clock): CartSnapshot {
  const restaurant = store.cart.restaurantId
    ? findRestaurant(store.cart.restaurantId)
    : undefined;

  if (!restaurant || store.cart.items.length === 0) {
    return {
      restaurantId: null,
      restaurantName: null,
      restaurantIsOpen: false,
      restaurantHoursLabel: null,
      etaMinutes: null,
      items: [],
      totalItemsCount: 0,
      hasSoldOutItems: false,
      bill: computeBill(0, 0, 0),
      paymentMode: FEE_CONFIG.paymentMode,
      cartLimit: FEE_CONFIG.cartLimit,
      isOverCartLimit: false,
      userBudget: store.userBudget,
      isOverBudget: false,
      budgetDelta: 0,
      clock,
      dataSource: 'demo-mock',
    };
  }

  const lines: CartLine[] = [];
  let itemTotal = 0;
  let totalSavings = 0;
  let totalItemsCount = 0;

  for (const entry of store.cart.items) {
    const item = findMenuItem(restaurant, entry.itemId);
    if (!item) continue;
    const soldOut = isItemSoldOut(item, clock);
    lines.push({
      itemId: item.id,
      name: item.name,
      unitPrice: item.price,
      quantity: entry.quantity,
      dietary: item.dietary,
      isPack: item.isPack,
      packIncludes: item.packIncludes,
      isSoldOut: soldOut,
      soldOutReason: soldOut
        ? item.soldOutReason ?? 'Currently sold out at this time.'
        : undefined,
    });
    totalItemsCount += entry.quantity;
    if (!soldOut) {
      itemTotal += item.price * entry.quantity;
      if (item.regularPrice && item.regularPrice > item.price) {
        totalSavings += (item.regularPrice - item.price) * entry.quantity;
      }
    }
  }

  const bill = computeBill(itemTotal, restaurant.deliveryFee, totalSavings);
  const budgetDelta = bill.finalTotal - store.userBudget;

  return {
    restaurantId: restaurant.id,
    restaurantName: restaurant.name,
    restaurantIsOpen: restaurant.openAt.includes(clock),
    restaurantHoursLabel: restaurant.hoursLabel,
    etaMinutes: restaurant.openAt.includes(clock) ? restaurant.etaByClock[clock] : null,
    items: lines,
    totalItemsCount,
    hasSoldOutItems: lines.some((l) => l.isSoldOut),
    bill,
    paymentMode: FEE_CONFIG.paymentMode,
    cartLimit: FEE_CONFIG.cartLimit,
    isOverCartLimit: bill.finalTotal > FEE_CONFIG.cartLimit,
    userBudget: store.userBudget,
    isOverBudget: bill.finalTotal > 0 && budgetDelta > 0,
    budgetDelta: budgetDelta > 0 ? budgetDelta : 0,
    clock,
    dataSource: 'demo-mock',
  };
}

function formatMinutesAsTime(totalMinutes: number): string {
  const normalized = ((totalMinutes % 1440) + 1440) % 1440;
  const hour24 = Math.floor(normalized / 60);
  const minute = normalized % 60;
  const period = hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${hour12}:${String(minute).padStart(2, '0')} ${period}`;
}

// ---------------------------------------------------------------------------
// Core 4 MCP-ready functions
// ---------------------------------------------------------------------------

/**
 * 1) searchRestaurants — maps later to Swiggy Food MCP `restaurants.search`
 */
export async function searchRestaurants(
  params: SearchRestaurantsParams
): Promise<SearchRestaurantsResult> {
  const { clock, maxPrice, vegOnly, fastest, includeClosed = false, query } = params;

  const openEtas = MOCK_RESTAURANTS.filter((r) => r.openAt.includes(clock)).map(
    (r) => r.etaByClock[clock]
  );
  const fastestOpenEta = openEtas.length > 0 ? Math.min(...openEtas) : null;

  const allSummaries = MOCK_RESTAURANTS.map((r) =>
    buildRestaurantSummary(r, clock, fastestOpenEta)
  );
  const openSummaries = allSummaries.filter((r) => r.isOpen);
  const closedSummaries = allSummaries.filter((r) => !r.isOpen);

  let results = includeClosed ? [...allSummaries] : [...openSummaries];

  if (vegOnly) {
    results = results.filter((r) => r.isPureVeg);
  }

  if (typeof maxPrice === 'number') {
    results = results.filter((r) => r.startingPrice <= maxPrice);
  }

  if (query && query.trim().length > 0) {
    const q = query.trim().toLowerCase();
    results = results.filter((summary) => {
      const full = findRestaurant(summary.id);
      if (!full) return false;
      const hay = [
        full.name,
        full.tagline,
        ...full.cuisines,
        ...full.menu.map((m) => m.name),
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }

  if (fastest) {
    results.sort((a, b) => {
      if (a.isOpen !== b.isOpen) return a.isOpen ? -1 : 1;
      return a.etaMinutes - b.etaMinutes || a.startingPrice - b.startingPrice;
    });
  } else {
    results.sort((a, b) => {
      if (a.isOpen !== b.isOpen) return a.isOpen ? -1 : 1;
      return b.rating - a.rating || a.etaMinutes - b.etaMinutes;
    });
  }

  return {
    clock,
    restaurants: results,
    openCount: openSummaries.length,
    closedCount: closedSummaries.length,
    totalCount: allSummaries.length,
    closedRestaurants: closedSummaries,
    dataSource: 'demo-mock',
  };
}

/**
 * 2) getMenu — maps later to Swiggy Food MCP `menu.get`
 */
export async function getMenu(
  restaurantId: string,
  clock: DemoClock = store.clock
): Promise<MenuResult | null> {
  const restaurant = findRestaurant(restaurantId);
  if (!restaurant) return null;

  const openEtas = MOCK_RESTAURANTS.filter((r) => r.openAt.includes(clock)).map(
    (r) => r.etaByClock[clock]
  );
  const fastestOpenEta = openEtas.length > 0 ? Math.min(...openEtas) : null;
  const summary = buildRestaurantSummary(restaurant, clock, fastestOpenEta);

  const allItems: MenuItemView[] = restaurant.menu.map((item) => {
    const soldOut = isItemSoldOut(item, clock);
    const soloBill = computeBill(item.price, restaurant.deliveryFee, 0);
    return {
      ...item,
      isSoldOut: soldOut,
      soloFinalTotal: soloBill.finalTotal,
    };
  });

  return {
    restaurant: summary,
    packs: allItems.filter((i) => i.isPack),
    items: allItems.filter((i) => !i.isPack),
    allItems,
    dataSource: 'demo-mock',
  };
}

/**
 * 3) getCart — maps later to Swiggy Food MCP `cart.get`
 */
export async function getCart(clock: DemoClock = store.clock): Promise<CartSnapshot> {
  return buildCartSnapshot(clock);
}

/**
 * 4) updateCart — maps later to Swiggy Food MCP `cart.update`
 */
export async function updateCart(
  action: UpdateCartAction,
  clock: DemoClock = store.clock
): Promise<UpdateCartResult> {
  if (action.type === 'clear') {
    store.cart = { restaurantId: null, items: [] };
    notify();
    return {
      status: 'ok',
      message: 'Cart cleared.',
      cart: buildCartSnapshot(clock),
    };
  }

  if (action.type === 'remove_unavailable') {
    if (!store.cart.restaurantId) {
      return { status: 'ok', message: 'Cart is empty.', cart: buildCartSnapshot(clock) };
    }
    const currentRest = findRestaurant(store.cart.restaurantId);
    if (!currentRest) {
      store.cart = { restaurantId: null, items: [] };
    } else if (!currentRest.openAt.includes(clock)) {
      store.cart = { restaurantId: null, items: [] };
    } else {
      store.cart.items = store.cart.items.filter((entry) => {
        const item = findMenuItem(currentRest, entry.itemId);
        return item && !isItemSoldOut(item, clock);
      });
      if (store.cart.items.length === 0) {
        store.cart.restaurantId = null;
      }
    }
    notify();
    return {
      status: 'ok',
      message: 'Removed unavailable items.',
      cart: buildCartSnapshot(clock),
    };
  }

  if (action.type === 'remove') {
    store.cart.items = store.cart.items.filter((entry) => entry.itemId !== action.itemId);
    if (store.cart.items.length === 0) {
      store.cart.restaurantId = null;
    }
    notify();
    return {
      status: 'ok',
      message: 'Item removed from cart.',
      cart: buildCartSnapshot(clock),
    };
  }

  if (action.type === 'decrement') {
    if (store.cart.restaurantId !== action.restaurantId) {
      return {
        status: 'not_found',
        message: 'Item is not in the current cart.',
        cart: buildCartSnapshot(clock),
      };
    }
    const idx = store.cart.items.findIndex((i) => i.itemId === action.itemId);
    if (idx === -1) {
      return {
        status: 'not_found',
        message: 'Item is not in the current cart.',
        cart: buildCartSnapshot(clock),
      };
    }
    store.cart.items[idx].quantity -= 1;
    if (store.cart.items[idx].quantity <= 0) {
      store.cart.items.splice(idx, 1);
    }
    if (store.cart.items.length === 0) {
      store.cart.restaurantId = null;
    }
    notify();
    return {
      status: 'ok',
      message: 'Updated quantity.',
      cart: buildCartSnapshot(clock),
    };
  }

  // action.type === 'add'
  const restaurant = findRestaurant(action.restaurantId);
  if (!restaurant) {
    return {
      status: 'not_found',
      message: 'Outlet not found in demo data.',
      cart: buildCartSnapshot(clock),
    };
  }

  if (!restaurant.openAt.includes(clock)) {
    return {
      status: 'restaurant_closed',
      message: `${restaurant.name} is closed at ${DEMO_CLOCK_META[clock].label}. Opens ${restaurant.opensNextLabel}.`,
      cart: buildCartSnapshot(clock),
    };
  }

  const item = findMenuItem(restaurant, action.itemId);
  if (!item) {
    return {
      status: 'not_found',
      message: 'Menu item not found.',
      cart: buildCartSnapshot(clock),
    };
  }

  if (isItemSoldOut(item, clock)) {
    return {
      status: 'sold_out',
      message: item.soldOutReason ?? `${item.name} is currently sold out.`,
      cart: buildCartSnapshot(clock),
    };
  }

  const qtyToAdd = action.quantity ?? 1;

  // Handle switching restaurant clears the cart
  if (
    store.cart.restaurantId &&
    store.cart.restaurantId !== restaurant.id &&
    store.cart.items.length > 0 &&
    !action.forceReplace
  ) {
    const currentSnap = buildCartSnapshot(clock);
    return {
      status: 'requires_switch',
      message: `Switching to ${restaurant.name} clears your ${currentSnap.restaurantName} cart.`,
      cart: currentSnap,
      conflict: {
        currentRestaurantId: store.cart.restaurantId,
        currentRestaurantName: currentSnap.restaurantName ?? 'previous outlet',
        currentItemCount: currentSnap.totalItemsCount,
        currentFinalTotal: currentSnap.bill.finalTotal,
        nextRestaurantId: restaurant.id,
        nextRestaurantName: restaurant.name,
        nextItemName: item.name,
      },
    };
  }

  // Simulate prospective cart to enforce hard Rs 1,000 COD limit
  const baseItems =
    action.forceReplace || store.cart.restaurantId !== restaurant.id
      ? []
      : store.cart.items.map((entry) => ({ ...entry }));

  const existing = baseItems.find((entry) => entry.itemId === item.id);
  if (existing) {
    existing.quantity += qtyToAdd;
  } else {
    baseItems.push({ itemId: item.id, quantity: qtyToAdd });
  }

  let prospectiveItemTotal = 0;
  for (const entry of baseItems) {
    const m = findMenuItem(restaurant, entry.itemId);
    if (m && !isItemSoldOut(m, clock)) {
      prospectiveItemTotal += m.price * entry.quantity;
    }
  }
  const prospectiveBill = computeBill(prospectiveItemTotal, restaurant.deliveryFee, 0);

  if (prospectiveBill.finalTotal > FEE_CONFIG.cartLimit) {
    return {
      status: 'cart_limit_exceeded',
      message: `COD cart limit is ₹${FEE_CONFIG.cartLimit} (final total would be ₹${prospectiveBill.finalTotal}). Remove an item first.`,
      cart: buildCartSnapshot(clock),
    };
  }

  store.cart = {
    restaurantId: restaurant.id,
    items: baseItems,
  };
  notify();

  return {
    status: 'ok',
    message: `Added ${item.name} to cart.`,
    cart: buildCartSnapshot(clock),
  };
}

// ---------------------------------------------------------------------------
// App-level demo state helpers (all kept inside the single data layer)
// ---------------------------------------------------------------------------

export function getDemoClock(): DemoClock {
  return store.clock;
}

export function setDemoClock(clock: DemoClock): DemoClock {
  store.clock = clock;
  notify();
  return store.clock;
}

export function getUserBudget(): number {
  return store.userBudget;
}

export function setUserBudget(budget: number): number {
  store.userBudget = Math.max(100, Math.min(FEE_CONFIG.cartLimit, Math.round(budget)));
  notify();
  return store.userBudget;
}

export function getHostelBlock(): HostelBlock {
  return store.hostelBlock;
}

export function setHostelBlock(block: HostelBlock): HostelBlock {
  store.hostelBlock = block;
  notify();
  return store.hostelBlock;
}

export function getHandoffPoints(): HandoffPoint[] {
  return HANDOFF_POINTS;
}

export function getSimulatedTimeSlots(
  clock: DemoClock,
  etaMinutes: number
): SimulatedTimeSlot[] {
  const baseMin = DEMO_CLOCK_META[clock].minutesFromMidnight + Math.max(15, etaMinutes);
  const slotWidth = 12;
  const roundedStart = Math.ceil(baseMin / 5) * 5;

  return [
    {
      id: 'slot-asap',
      label: 'Earliest arrival',
      windowLabel: `${formatMinutesAsTime(roundedStart)} – ${formatMinutesAsTime(
        roundedStart + slotWidth
      )}`,
      note: 'Fastest guard-desk handover window',
      isSimulated: true,
      isRecommended: true,
    },
    {
      id: 'slot-next',
      label: 'Short study break',
      windowLabel: `${formatMinutesAsTime(roundedStart + 15)} – ${formatMinutesAsTime(
        roundedStart + 15 + slotWidth
      )}`,
      note: 'Finish one more chapter before walking down',
      isSimulated: true,
    },
    {
      id: 'slot-later',
      label: 'Later window',
      windowLabel: `${formatMinutesAsTime(roundedStart + 35)} – ${formatMinutesAsTime(
        roundedStart + 35 + slotWidth
      )}`,
      note: 'Low queue at main gate after 2 AM',
      isSimulated: true,
    },
  ];
}

function generateOrderSteps(handoffName: string, etaMinutes: number): OrderStep[] {
  return [
    {
      id: 'placed',
      title: 'Order confirmed (COD)',
      subtitle: 'No online payment taken — pay cash at handover.',
      etaHint: 'Just now',
    },
    {
      id: 'accepted',
      title: 'Accepted by kitchen',
      subtitle: 'Outlet confirmed stock & midnight packaging.',
      etaHint: '1–2 min',
    },
    {
      id: 'preparing',
      title: 'Preparing your order',
      subtitle: 'Freshly packed with heat seal for hostel walk.',
      etaHint: `${Math.max(6, Math.round(etaMinutes * 0.45))} min`,
    },
    {
      id: 'at_gate',
      title: `Rider at ${handoffName}`,
      subtitle: 'Share the simulated 4-digit Gate OTP to collect.',
      etaHint: `${etaMinutes} min`,
    },
    {
      id: 'delivered',
      title: 'Handed over · Study well!',
      subtitle: 'Cash collected & OTP verified. Good luck for the 9 AM exam.',
      etaHint: 'Done',
    },
  ];
}

export function createSimulatedOrder(params: {
  handoffPointId: string;
  timeSlot: SimulatedTimeSlot;
  studentNote: string;
}): SimulatedOrder | null {
  const snap = buildCartSnapshot(store.clock);
  if (
    !snap.restaurantId ||
    !snap.restaurantName ||
    snap.items.length === 0 ||
    !snap.restaurantIsOpen ||
    snap.hasSoldOutItems ||
    snap.isOverCartLimit
  ) {
    return null;
  }

  const handoffPoint =
    HANDOFF_POINTS.find((hp) => hp.id === params.handoffPointId) ?? HANDOFF_POINTS[0];
  const etaMinutes = snap.etaMinutes ?? 20;

  // Deterministic-feeling random 4-digit simulated OTP (avoid leading 0 ambiguity)
  const gateOtp = String(1000 + Math.floor(Math.random() * 9000));
  const orderId = `LNL-${String(240 + Math.floor(Math.random() * 750))}`;

  const order: SimulatedOrder = {
    orderId,
    restaurantId: snap.restaurantId,
    restaurantName: snap.restaurantName,
    etaMinutes,
    items: snap.items,
    bill: snap.bill,
    paymentMode: 'COD_ONLY',
    handoffPoint,
    hostelBlock: store.hostelBlock,
    timeSlot: { ...params.timeSlot, isSimulated: true },
    studentNote: params.studentNote.trim(),
    gateOtp,
    isOtpSimulated: true,
    isSlotSimulated: true,
    placedAtClock: store.clock,
    placedAtLabel: DEMO_CLOCK_META[store.clock].label,
    currentStepIndex: 1, // Start at "Accepted by kitchen" so live demo feels responsive
    steps: generateOrderSteps(handoffPoint.shortName, etaMinutes),
  };

  store.activeOrder = order;
  store.cart = { restaurantId: null, items: [] };
  notify();
  return order;
}

export function getActiveOrder(): SimulatedOrder | null {
  return store.activeOrder;
}

export function advanceSimulatedOrder(): SimulatedOrder | null {
  if (!store.activeOrder) return null;
  if (store.activeOrder.currentStepIndex < store.activeOrder.steps.length - 1) {
    store.activeOrder = {
      ...store.activeOrder,
      currentStepIndex: store.activeOrder.currentStepIndex + 1,
    };
    notify();
  }
  return store.activeOrder;
}

export function setSimulatedOrderStep(stepIndex: number): SimulatedOrder | null {
  if (!store.activeOrder) return null;
  const clamped = Math.max(0, Math.min(store.activeOrder.steps.length - 1, stepIndex));
  store.activeOrder = {
    ...store.activeOrder,
    currentStepIndex: clamped,
  };
  notify();
  return store.activeOrder;
}

export function resetSimulatedOrder(): void {
  store.activeOrder = null;
  notify();
}
