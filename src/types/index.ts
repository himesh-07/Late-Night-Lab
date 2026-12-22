export type DemoClock = '11PM' | '1:30AM' | '3:30AM';

export type ScreenId = 'home' | 'menu' | 'assistant' | 'cart' | 'handoff' | 'tracking';

export type FeeConfig = {
  platformFee: number;
  gstRate: number; // Applied on item subtotal (5% restaurant GST)
  cartLimit: number; // Max final total allowed for Cash on Delivery
  paymentMode: 'COD_ONLY';
};

export type DietaryType = 'veg' | 'non-veg';

export type MenuItemCategory = 'Exam Survival Packs' | 'Quick Bites' | 'Mains & Bowls' | 'Drinks';

export interface MenuItem {
  id: string;
  restaurantId: string;
  name: string;
  description: string;
  category: MenuItemCategory;
  price: number;
  dietary: DietaryType;
  isPack: boolean;
  /** Only set for restaurant-approved Exam Survival Packs */
  packIncludes?: string[];
  /** Regular unbundled price to compute honest combo savings */
  regularPrice?: number;
  /** Demo-clock slots where this item is sold out */
  soldOutAt?: DemoClock[];
  soldOutReason?: string;
  prepMinutes: number;
  badge?: string;
  /** Serves count for packs */
  serves?: string;
  /** Search keywords for zero-hallucination assistant matching */
  tags?: string[];
}

export interface Restaurant {
  id: string;
  name: string;
  shortName: string;
  tagline: string;
  cuisines: string[];
  isPureVeg: boolean;
  rating: number;
  ratingCount: string;
  distanceKm: number;
  hoursLabel: string;
  opensNextLabel: string;
  /** Which demo clocks this outlet is actively accepting orders */
  openAt: DemoClock[];
  /** ETA in minutes by demo clock */
  etaByClock: Record<DemoClock, number>;
  deliveryFee: number;
  lastOrderLabel: string;
  gateNote: string;
  accentColor: string;
  accentSoft: string;
  /** Short culinary monogram/label for visual header cards */
  mark: string;
  menu: MenuItem[];
}

export interface RestaurantSummary {
  id: string;
  name: string;
  shortName: string;
  tagline: string;
  cuisines: string[];
  isPureVeg: boolean;
  rating: number;
  ratingCount: string;
  distanceKm: number;
  hoursLabel: string;
  opensNextLabel: string;
  isOpen: boolean;
  etaMinutes: number;
  deliveryFee: number;
  platformFee: number;
  startingPrice: number;
  cheapestPackPrice: number | null;
  availablePackCount: number;
  soldOutCount: number;
  lastOrderLabel: string;
  gateNote: string;
  accentColor: string;
  accentSoft: string;
  mark: string;
  isFastestOpen: boolean;
}

export interface SearchRestaurantsParams {
  clock: DemoClock;
  maxPrice?: number;
  vegOnly?: boolean;
  fastest?: boolean;
  includeClosed?: boolean;
  query?: string;
}

export interface SearchRestaurantsResult {
  clock: DemoClock;
  restaurants: RestaurantSummary[];
  openCount: number;
  closedCount: number;
  totalCount: number;
  closedRestaurants: RestaurantSummary[];
  dataSource: 'demo-mock';
}

export interface MenuResult {
  restaurant: RestaurantSummary;
  packs: MenuItemView[];
  items: MenuItemView[];
  allItems: MenuItemView[];
  dataSource: 'demo-mock';
}

export interface MenuItemView extends MenuItem {
  isSoldOut: boolean;
  /** Estimated final total if ordering just this item solo */
  soloFinalTotal: number;
}

export interface CartLine {
  itemId: string;
  name: string;
  unitPrice: number;
  quantity: number;
  dietary: DietaryType;
  isPack: boolean;
  packIncludes?: string[];
  isSoldOut: boolean;
  soldOutReason?: string;
}

export interface CartBill {
  itemTotal: number;
  deliveryFee: number;
  platformFee: number;
  taxes: number;
  finalTotal: number;
  totalSavings: number;
}

export interface CartSnapshot {
  restaurantId: string | null;
  restaurantName: string | null;
  restaurantIsOpen: boolean;
  restaurantHoursLabel: string | null;
  etaMinutes: number | null;
  items: CartLine[];
  totalItemsCount: number;
  hasSoldOutItems: boolean;
  bill: CartBill;
  paymentMode: 'COD_ONLY';
  cartLimit: number;
  isOverCartLimit: boolean;
  userBudget: number;
  isOverBudget: boolean;
  budgetDelta: number; // positive when over budget
  clock: DemoClock;
  dataSource: 'demo-mock';
}

export type UpdateCartAction =
  | {
      type: 'add';
      restaurantId: string;
      itemId: string;
      quantity?: number;
      forceReplace?: boolean;
    }
  | {
      type: 'decrement';
      restaurantId: string;
      itemId: string;
    }
  | {
      type: 'remove';
      itemId: string;
    }
  | {
      type: 'remove_unavailable';
    }
  | {
      type: 'clear';
    };

export type UpdateCartStatus =
  | 'ok'
  | 'requires_switch'
  | 'sold_out'
  | 'restaurant_closed'
  | 'cart_limit_exceeded'
  | 'not_found';

export interface UpdateCartResult {
  status: UpdateCartStatus;
  message: string;
  cart: CartSnapshot;
  conflict?: {
    currentRestaurantId: string;
    currentRestaurantName: string;
    currentItemCount: number;
    currentFinalTotal: number;
    nextRestaurantId: string;
    nextRestaurantName: string;
    nextItemName: string;
  };
}

export interface HandoffPoint {
  id: string;
  name: string;
  shortName: string;
  landmark: string;
  walkMinutesByBlock: Record<HostelBlock, number>;
  gateStatus: string;
  isRestrictedAfter11: boolean;
  instructions: string[];
  guardNote: string;
  pinLabel: string;
}

export type HostelBlock = 'Block A' | 'Block B' | 'Block C' | 'Girls Wing';

export interface SimulatedTimeSlot {
  id: string;
  label: string;
  windowLabel: string;
  note: string;
  isSimulated: true;
  isRecommended?: boolean;
}

export type OrderStepId = 'placed' | 'accepted' | 'preparing' | 'at_gate' | 'delivered';

export interface OrderStep {
  id: OrderStepId;
  title: string;
  subtitle: string;
  etaHint: string;
}

export interface SimulatedOrder {
  orderId: string;
  restaurantId: string;
  restaurantName: string;
  etaMinutes: number;
  items: CartLine[];
  bill: CartBill;
  paymentMode: 'COD_ONLY';
  handoffPoint: HandoffPoint;
  hostelBlock: HostelBlock;
  timeSlot: SimulatedTimeSlot;
  studentNote: string;
  gateOtp: string;
  isOtpSimulated: true;
  isSlotSimulated: true;
  placedAtClock: DemoClock;
  placedAtLabel: string;
  currentStepIndex: number;
  steps: OrderStep[];
}

export interface AssistantCardItem {
  kind: 'pack' | 'item' | 'restaurant' | 'handoff';
  id: string;
  restaurantId?: string;
  restaurantName?: string;
  title: string;
  subtitle: string;
  price?: number;
  soloFinalTotal?: number;
  etaMinutes?: number;
  dietary?: DietaryType;
  isSoldOut?: boolean;
  isOpen?: boolean;
  badge?: string;
  walkMinutes?: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  clock: DemoClock;
  groundingNote?: string;
  cards?: AssistantCardItem[];
  quickReplies?: string[];
  warning?: string;
  timestampLabel: string;
}
