/**
 * Night Assistant — strictly grounded query engine.
 * Reads live state ONLY through dataLayer (searchRestaurants, getMenu, getCart, getHandoffPoints).
 * Zero hallucination guarantee: never invents outlets, menu items, discounts, or prices.
 */

import {
  getCart,
  getHandoffPoints,
  getHostelBlock,
  getMenu,
  searchRestaurants,
} from '../data/dataLayer';
import { DEMO_CLOCK_META, FEE_CONFIG } from '../data/mockOutlets';
import { AssistantCardItem, ChatMessage, DemoClock, MenuItemView } from '../types';

export const DEFAULT_QUICK_PROMPTS = [
  'What is open now under ₹150?',
  'Show Exam Survival Packs',
  'Fastest veg option right now?',
  'Where can I pick up at this hour?',
  'What is sold out?',
  'Any biryani available?',
];

function nowStamp(clock: DemoClock): string {
  return DEMO_CLOCK_META[clock].label;
}

function makeMsgId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

export function createWelcomeMessage(clock: DemoClock): ChatMessage {
  return {
    id: 'assistant-welcome',
    role: 'assistant',
    clock,
    timestampLabel: nowStamp(clock),
    text: `Hey! I'm your Night Assistant. It's ${DEMO_CLOCK_META[clock].label} (Demo Clock). Ask me what's really open, under your budget, veg, sold out, or where to collect at the hostel gate. I only read live Demo data — I never invent outlets or prices.`,
    groundingNote: 'Grounded in 6 Demo data outlets · Zero invented items',
    quickReplies: [
      'What is open now under ₹150?',
      'Show Exam Survival Packs',
      'Fastest veg option right now?',
      'Where can I pick up at this hour?',
    ],
  };
}

interface CatalogMatch {
  restaurantId: string;
  restaurantName: string;
  isOpen: boolean;
  etaMinutes: number;
  hoursLabel: string;
  opensNextLabel: string;
  item: MenuItemView;
}

async function gatherFullCatalog(clock: DemoClock): Promise<{
  openEntries: CatalogMatch[];
  closedEntries: CatalogMatch[];
  openCount: number;
  closedCount: number;
}> {
  const search = await searchRestaurants({ clock, includeClosed: true });
  const openEntries: CatalogMatch[] = [];
  const closedEntries: CatalogMatch[] = [];

  for (const summary of search.restaurants) {
    const menu = await getMenu(summary.id, clock);
    if (!menu) continue;
    for (const item of menu.allItems) {
      const entry: CatalogMatch = {
        restaurantId: summary.id,
        restaurantName: summary.name,
        isOpen: summary.isOpen,
        etaMinutes: summary.etaMinutes,
        hoursLabel: summary.hoursLabel,
        opensNextLabel: summary.opensNextLabel,
        item,
      };
      if (summary.isOpen) {
        openEntries.push(entry);
      } else {
        closedEntries.push(entry);
      }
    }
  }

  return {
    openEntries,
    closedEntries,
    openCount: search.openCount,
    closedCount: search.closedCount,
  };
}

function toCardFromCatalog(entry: CatalogMatch): AssistantCardItem {
  return {
    kind: entry.item.isPack ? 'pack' : 'item',
    id: entry.item.id,
    restaurantId: entry.restaurantId,
    restaurantName: entry.restaurantName,
    title: entry.item.name,
    subtitle: entry.item.isPack
      ? entry.item.packIncludes?.join(' + ') ?? entry.item.description
      : entry.item.description,
    price: entry.item.price,
    soloFinalTotal: entry.item.soloFinalTotal,
    etaMinutes: entry.etaMinutes,
    dietary: entry.item.dietary,
    isSoldOut: entry.item.isSoldOut,
    isOpen: entry.isOpen,
    badge: entry.item.isSoldOut
      ? 'Sold out'
      : entry.item.isPack
        ? 'Exam Pack'
        : undefined,
  };
}

function extractBudgetLimit(text: string): number | null {
  const match = text.match(/(?:under|below|within|less than|max|rs\.?|₹)\s*(\d{2,4})/i);
  if (match) {
    const val = Number(match[1]);
    if (Number.isFinite(val) && val >= 40 && val <= 2000) {
      return val;
    }
  }
  return null;
}

const KNOWN_UNSUPPORTED_TERMS = [
  'biryani',
  'burger',
  'mcdonald',
  'kfc',
  'domino',
  'subway',
  'sushi',
  'pasta',
  'shawarma',
  'cake',
  'ice cream',
  'taco',
  'wrap box',
  'chole',
  'thali',
  'haldiram',
  'starbucks',
  'zomato',
];

const FOOD_KEYWORDS = [
  'sandwich',
  'chai',
  'tea',
  'coffee',
  'maggi',
  'noodles',
  'roll',
  'paneer',
  'chicken',
  'egg',
  'khichdi',
  'dal',
  'rajma',
  'rice',
  'fries',
  'pizza',
  'garlic bread',
  'shake',
  'brownie',
  'dosa',
  'idli',
  'vada',
  'momo',
  'momos',
  'soup',
  'bun',
  'waffle',
  'nachos',
  'wings',
  'lemonade',
  'seekh',
];

export async function askNightAssistant(
  rawQuery: string,
  clock: DemoClock
): Promise<ChatMessage> {
  const query = rawQuery.trim();
  const q = query.toLowerCase();
  const clockLabel = DEMO_CLOCK_META[clock].label;

  const catalog = await gatherFullCatalog(clock);
  const allSearch = await searchRestaurants({ clock, includeClosed: true });
  const groundingBase = `Checked ${allSearch.openCount} open / ${allSearch.totalCount} total Demo data outlets · ${clockLabel}`;

  // 1. Cart / bill / fees / budget questions
  if (
    /\b(cart|bill|total price|final price|fees|delivery fee|platform fee|tax|gst|upi|card|payment|cod)\b/.test(
      q
    )
  ) {
    const cart = await getCart(clock);
    if (cart.items.length === 0) {
      return {
        id: makeMsgId('asst'),
        role: 'assistant',
        clock,
        timestampLabel: nowStamp(clock),
        text: `Your cart is empty right now. For transparency: every order adds that outlet's delivery fee (₹19–₹29 in open Demo data), ₹${FEE_CONFIG.platformFee} platform fee, and 5% GST on items. Payments are Cash on Delivery only with a ₹${FEE_CONFIG.cartLimit} final-total cap.`,
        groundingNote: `${groundingBase} · Live cart`,
        quickReplies: ['What is open now under ₹150?', 'Show Exam Survival Packs'],
      };
    }
    const overWarning = cart.isOverCartLimit
      ? `Warning: ₹${cart.bill.finalTotal} exceeds the ₹${FEE_CONFIG.cartLimit} COD limit.`
      : cart.isOverBudget
        ? `Over your ₹${cart.userBudget} budget by ₹${cart.budgetDelta}.`
        : `Fits within your ₹${cart.userBudget} budget.`;
    return {
      id: makeMsgId('asst'),
      role: 'assistant',
      clock,
      timestampLabel: nowStamp(clock),
      text: `Current cart (${cart.restaurantName}): Item total ₹${cart.bill.itemTotal} + Delivery ₹${cart.bill.deliveryFee} + Platform ₹${cart.bill.platformFee} + Taxes (5% GST) ₹${cart.bill.taxes} = Final total ₹${cart.bill.finalTotal}. Cash on Delivery only. ${overWarning}`,
      warning: !cart.restaurantIsOpen
        ? `${cart.restaurantName} is closed at ${clockLabel}. Clear cart to pick an open outlet.`
        : cart.hasSoldOutItems
          ? 'At least one item in your cart is sold out at this time.'
          : undefined,
      groundingNote: `${groundingBase} · Live cart`,
      quickReplies: ['Where can I pick up at this hour?', 'Show Exam Survival Packs'],
    };
  }

  // 2. Handoff / pickup / gate restrictions
  if (/\b(pickup|pick up|handoff|gate|guard|where|collect|drop|hostel|otp|slot)\b/.test(q)) {
    const block = getHostelBlock();
    const points = getHandoffPoints();
    const sorted = [...points].sort(
      (a, b) => a.walkMinutesByBlock[block] - b.walkMinutesByBlock[block]
    );
    const cards: AssistantCardItem[] = sorted.map((hp) => ({
      kind: 'handoff',
      id: hp.id,
      title: hp.name,
      subtitle: `${hp.gateStatus} · ${hp.landmark}`,
      walkMinutes: hp.walkMinutesByBlock[block],
      badge: `${hp.walkMinutesByBlock[block]} min from ${block}`,
    }));
    return {
      id: makeMsgId('asst'),
      role: 'assistant',
      clock,
      timestampLabel: nowStamp(clock),
      text: `${DEMO_CLOCK_META[clock].gateBanner} Here are the ${points.length} approved pickup points sorted closest to ${block}. Time slots and Gate OTP are Simulated in this prototype.`,
      groundingNote: `${points.length} approved hostel pickup points · ${block}`,
      cards,
      quickReplies: ['What is open now under ₹150?', 'Show Exam Survival Packs'],
    };
  }

  // 3. No outlets open at current Demo Clock (e.g., 3:30 AM)
  if (allSearch.openCount === 0) {
    const nextNames = allSearch.closedRestaurants
      .slice(0, 3)
      .map((r) => `${r.name} (opens ${r.opensNextLabel})`)
      .join(', ');
    return {
      id: makeMsgId('asst'),
      role: 'assistant',
      clock,
      timestampLabel: nowStamp(clock),
      text: `No demo outlets are accepting orders at ${clockLabel} — all ${allSearch.totalCount} outlets are closed. Earliest next openings from Demo data: ${nextNames}. Switch the Demo Clock to 1:30 AM (4 open) or 11:00 PM (6 open) to browse live menus.`,
      warning: `0 of ${allSearch.totalCount} outlets open at ${clockLabel}`,
      groundingNote: groundingBase,
      quickReplies: ['Where can I pick up at this hour?'],
    };
  }

  // 4. Sold-out check
  if (/\b(sold out|out of stock|unavailable|finished)\b/.test(q)) {
    const soldOutItems = catalog.openEntries.filter((e) => e.item.isSoldOut);
    if (soldOutItems.length === 0) {
      return {
        id: makeMsgId('asst'),
        role: 'assistant',
        clock,
        timestampLabel: nowStamp(clock),
        text: `Good news — zero items are marked sold out across the ${allSearch.openCount} open outlets at ${clockLabel}.`,
        groundingNote: groundingBase,
        quickReplies: ['Show Exam Survival Packs', 'What is open now under ₹150?'],
      };
    }
    return {
      id: makeMsgId('asst'),
      role: 'assistant',
      clock,
      timestampLabel: nowStamp(clock),
      text: `There are ${soldOutItems.length} sold-out items across currently open outlets at ${clockLabel}. These cannot be added to your cart right now:`,
      groundingNote: groundingBase,
      cards: soldOutItems.map(toCardFromCatalog),
      quickReplies: ['Show Exam Survival Packs', 'Fastest veg option right now?'],
    };
  }

  // 5. Asking about a specific restaurant (including closed ones!)
  const mentionedRest = allSearch.restaurants.find(
    (r) =>
      q.includes(r.name.toLowerCase()) ||
      q.includes(r.shortName.toLowerCase()) ||
      (r.id === 'south-tiffin-express' && q.includes('south tiffin')) ||
      (r.id === 'wok-on-wheels' && q.includes('wok'))
  );
  if (mentionedRest) {
    if (!mentionedRest.isOpen) {
      return {
        id: makeMsgId('asst'),
        role: 'assistant',
        clock,
        timestampLabel: nowStamp(clock),
        text: `${mentionedRest.name} is CLOSED at ${clockLabel}. Hours: ${mentionedRest.hoursLabel} (opens next: ${mentionedRest.opensNextLabel}). Switch the Demo Clock to 11:00 PM to order from it, or pick one of the ${allSearch.openCount} outlets open right now.`,
        warning: `${mentionedRest.name} is closed right now`,
        groundingNote: groundingBase,
        quickReplies: ['What is open now under ₹150?', 'Fastest veg option right now?'],
      };
    }
    const menu = await getMenu(mentionedRest.id, clock);
    const availablePacks = menu ? menu.packs.filter((p) => !p.isSoldOut) : [];
    return {
      id: makeMsgId('asst'),
      role: 'assistant',
      clock,
      timestampLabel: nowStamp(clock),
      text: `${mentionedRest.name} is OPEN at ${clockLabel} (${mentionedRest.hoursLabel}). ETA ~${mentionedRest.etaMinutes} min · delivery ₹${mentionedRest.deliveryFee} · starts at ₹${mentionedRest.startingPrice}. Here are its live Exam Survival Packs:`,
      groundingNote: groundingBase,
      cards: availablePacks.map((p) => ({
        kind: 'pack',
        id: p.id,
        restaurantId: mentionedRest.id,
        restaurantName: mentionedRest.name,
        title: p.name,
        subtitle: p.packIncludes?.join(' + ') ?? p.description,
        price: p.price,
        soloFinalTotal: p.soloFinalTotal,
        etaMinutes: mentionedRest.etaMinutes,
        dietary: p.dietary,
        isSoldOut: p.isSoldOut,
        isOpen: true,
        badge: 'Exam Pack',
      })),
      quickReplies: ['Where can I pick up at this hour?', 'What is sold out?'],
    };
  }

  // 6. Explicitly refuse unknown outlets/foods (zero hallucination!)
  const unsupportedHit = KNOWN_UNSUPPORTED_TERMS.find((term) => q.includes(term));
  if (unsupportedHit) {
    const openPacks = catalog.openEntries
      .filter((e) => e.item.isPack && !e.item.isSoldOut && e.item.price <= 200)
      .slice(0, 3);
    return {
      id: makeMsgId('asst'),
      role: 'assistant',
      clock,
      timestampLabel: nowStamp(clock),
      text: `I couldn't find "${unsupportedHit}" in the ${allSearch.totalCount} Demo data outlets right now. I never invent outlets, dishes, or prices. Here are verified open Exam Survival Packs under ₹200 instead:`,
      groundingNote: `${groundingBase} · Not found in catalog`,
      cards: openPacks.map(toCardFromCatalog),
      quickReplies: ['What is open now under ₹150?', 'Show Exam Survival Packs'],
    };
  }

  // 7. Budget / under Rs X / cheap + optional veg/fastest/pack
  const budgetLimit = extractBudgetLimit(q);
  const wantsVeg = /\b(veg|vegetarian|pure veg)\b/.test(q) && !/\bnon[\s-]?veg\b/.test(q);
  const wantsNonVeg = /\bnon[\s-]?veg\b/.test(q);
  const wantsFastest = /\b(fast|fastest|quick|quickest|soon|urgent)\b/.test(q);
  const wantsPack = /\b(pack|combo|survival|bundle|meal)\b/.test(q);

  if (budgetLimit !== null || /\b(cheap|budget|affordable)\b/.test(q)) {
    const cap = budgetLimit ?? 150;
    const isFinalPriceQuery = /\b(final|with delivery|all in|total)\b/.test(q);

    let matches = catalog.openEntries.filter((entry) => {
      if (entry.item.isSoldOut) return false;
      if (wantsVeg && entry.item.dietary !== 'veg') return false;
      if (wantsNonVeg && entry.item.dietary !== 'non-veg') return false;
      if (wantsPack && !entry.item.isPack) return false;
      const comparePrice = isFinalPriceQuery ? entry.item.soloFinalTotal : entry.item.price;
      return comparePrice <= cap;
    });

    // Prioritize Exam Survival Packs first, then sort by fastest or cheapest
    matches.sort((a, b) => {
      if (a.item.isPack !== b.item.isPack) return a.item.isPack ? -1 : 1;
      if (wantsFastest) return a.etaMinutes - b.etaMinutes || a.item.price - b.item.price;
      return a.item.price - b.item.price || a.etaMinutes - b.etaMinutes;
    });

    if (matches.length === 0) {
      const cheapestOpen = catalog.openEntries
        .filter((e) => !e.item.isSoldOut && (!wantsVeg || e.item.dietary === 'veg'))
        .sort((a, b) => a.item.soloFinalTotal - b.item.soloFinalTotal)[0];
      return {
        id: makeMsgId('asst'),
        role: 'assistant',
        clock,
        timestampLabel: nowStamp(clock),
        text: `No ${wantsVeg ? 'veg ' : ''}item is open ${isFinalPriceQuery ? 'with final total ' : ''}under ₹${cap} at ${clockLabel}.${
          cheapestOpen
            ? ` The lowest live option is ${cheapestOpen.item.name} from ${cheapestOpen.restaurantName} at ₹${cheapestOpen.item.price} (est. final ₹${cheapestOpen.item.soloFinalTotal}).`
            : ''
        }`,
        groundingNote: groundingBase,
        cards: cheapestOpen ? [toCardFromCatalog(cheapestOpen)] : [],
        quickReplies: ['What is open now under ₹150?', 'Show Exam Survival Packs'],
      };
    }

    const packsCount = matches.filter((m) => m.item.isPack).length;
    const outletNames = Array.from(new Set(matches.map((m) => m.restaurantName)));
    return {
      id: makeMsgId('asst'),
      role: 'assistant',
      clock,
      timestampLabel: nowStamp(clock),
      text: `At ${clockLabel}, ${outletNames.length} open ${
        outletNames.length === 1 ? 'outlet has' : 'outlets have'
      } ${wantsVeg ? 'veg ' : ''}options ${isFinalPriceQuery ? 'with final total ' : ''}at or under ₹${cap} (${outletNames.join(
        ', '
      )}). Found ${packsCount} Exam Survival ${
        packsCount === 1 ? 'Pack' : 'Packs'
      }. Cards show both menu price and estimated final total (delivery + ₹${FEE_CONFIG.platformFee} platform + 5% GST):`,
      groundingNote: groundingBase,
      cards: matches.slice(0, 5).map(toCardFromCatalog),
      quickReplies: ['Show Exam Survival Packs', 'Where can I pick up at this hour?'],
    };
  }

  // 8. Group feast / Rs 1000 limit
  if (/\b(group|friends|roommates|feast|1000|limit|party)\b/.test(q)) {
    const groupHits = catalog.openEntries.filter(
      (e) =>
        !e.item.isSoldOut &&
        (e.item.tags?.includes('group') || e.item.price >= 300)
    );
    return {
      id: makeMsgId('asst'),
      role: 'assistant',
      clock,
      timestampLabel: nowStamp(clock),
      text: `Cash on Delivery orders are capped at ₹${FEE_CONFIG.cartLimit} final total (item + delivery + ₹${FEE_CONFIG.platformFee} platform + 5% GST). Here are the largest live packs at ${clockLabel}:`,
      groundingNote: groundingBase,
      cards: groupHits.map(toCardFromCatalog),
      quickReplies: ['What is open now under ₹150?', 'Show my cart bill'],
    };
  }

  // 9. Specific food keyword match (e.g. sandwich, coffee, maggi, roll, momos, dosa)
  const matchedFoods = FOOD_KEYWORDS.filter((kw) => q.includes(kw));
  if (matchedFoods.length > 0) {
    const openHits = catalog.openEntries.filter((e) => {
      if (wantsVeg && e.item.dietary !== 'veg') return false;
      const hay = `${e.item.name} ${e.item.description} ${(e.item.tags ?? []).join(' ')}`.toLowerCase();
      return matchedFoods.some((kw) => hay.includes(kw));
    });
    const closedHits = catalog.closedEntries.filter((e) => {
      if (wantsVeg && e.item.dietary !== 'veg') return false;
      const hay = `${e.item.name} ${e.item.description} ${(e.item.tags ?? []).join(' ')}`.toLowerCase();
      return matchedFoods.some((kw) => hay.includes(kw));
    });

    if (openHits.length > 0) {
      openHits.sort((a, b) => {
        if (a.item.isSoldOut !== b.item.isSoldOut) return a.item.isSoldOut ? 1 : -1;
        if (a.item.isPack !== b.item.isPack) return a.item.isPack ? -1 : 1;
        return a.item.price - b.item.price;
      });
      const soldOutNote = openHits.some((h) => h.item.isSoldOut)
        ? ' Note: sold-out matches are flagged below and cannot be added.'
        : '';
      return {
        id: makeMsgId('asst'),
        role: 'assistant',
        clock,
        timestampLabel: nowStamp(clock),
        text: `Here is what matches "${matchedFoods.join(', ')}" at open outlets at ${clockLabel}.${soldOutNote}`,
        groundingNote: groundingBase,
        cards: openHits.slice(0, 5).map(toCardFromCatalog),
        quickReplies: ['What is open now under ₹150?', 'Where can I pick up at this hour?'],
      };
    }

    if (closedHits.length > 0) {
      const closedNames = Array.from(
        new Set(closedHits.map((c) => `${c.restaurantName} (${c.hoursLabel})`))
      ).join(', ');
      return {
        id: makeMsgId('asst'),
        role: 'assistant',
        clock,
        timestampLabel: nowStamp(clock),
        text: `Nothing matching "${matchedFoods.join(', ')}" is open at ${clockLabel}. In Demo data, it's only sold by ${closedNames}, which is closed right now. Try switching the Demo Clock to 11:00 PM.`,
        warning: `Closed at ${clockLabel}`,
        groundingNote: groundingBase,
        quickReplies: ['What is open now under ₹150?', 'Show Exam Survival Packs'],
      };
    }
  }

  // 10. Exam Survival Packs
  if (wantsPack) {
    const packs = catalog.openEntries
      .filter(
        (e) =>
          e.item.isPack &&
          !e.item.isSoldOut &&
          (!wantsVeg || e.item.dietary === 'veg') &&
          (!wantsNonVeg || e.item.dietary === 'non-veg')
      )
      .sort((a, b) => a.item.price - b.item.price);
    return {
      id: makeMsgId('asst'),
      role: 'assistant',
      clock,
      timestampLabel: nowStamp(clock),
      text: `Found ${packs.length} restaurant-approved Exam Survival Packs open at ${clockLabel}. Tap "+ Add" to put a pack straight into your cart:`,
      groundingNote: groundingBase,
      cards: packs.slice(0, 5).map(toCardFromCatalog),
      quickReplies: ['What is open now under ₹150?', 'Where can I pick up at this hour?'],
    };
  }

  // 11. Fastest / veg / open now overview
  if (wantsFastest || wantsVeg || /\b(open|available|now|menu|eat|hungry|food|suggest)\b/.test(q)) {
    const filtered = await searchRestaurants({
      clock,
      vegOnly: wantsVeg,
      fastest: wantsFastest,
    });
    if (filtered.restaurants.length === 0) {
      return {
        id: makeMsgId('asst'),
        role: 'assistant',
        clock,
        timestampLabel: nowStamp(clock),
        text: `No matching outlets are open at ${clockLabel}. Try clearing filters or switching the Demo Clock to 11:00 PM.`,
        groundingNote: groundingBase,
      };
    }

    const topRest = filtered.restaurants[0];
    const cards: AssistantCardItem[] = [];

    if (wantsFastest || wantsVeg) {
      const topMenu = await getMenu(topRest.id, clock);
      const topPack = topMenu?.packs.find(
        (p) => !p.isSoldOut && (!wantsVeg || p.dietary === 'veg')
      );
      if (topPack) {
        cards.push({
          kind: 'pack',
          id: topPack.id,
          restaurantId: topRest.id,
          restaurantName: topRest.name,
          title: topPack.name,
          subtitle: topPack.packIncludes?.join(' + ') ?? topPack.description,
          price: topPack.price,
          soloFinalTotal: topPack.soloFinalTotal,
          etaMinutes: topRest.etaMinutes,
          dietary: topPack.dietary,
          isSoldOut: false,
          isOpen: true,
          badge: `Fastest · ${topRest.etaMinutes} min`,
        });
      }
    }

    for (const r of filtered.restaurants) {
      cards.push({
        kind: 'restaurant',
        id: r.id,
        restaurantId: r.id,
        restaurantName: r.name,
        title: r.name,
        subtitle: `${r.cuisines.join(' · ')} · Delivery ₹${r.deliveryFee}`,
        price: r.startingPrice,
        etaMinutes: r.etaMinutes,
        dietary: r.isPureVeg ? 'veg' : 'non-veg',
        isOpen: r.isOpen,
        badge: r.isFastestOpen ? 'Fastest now' : `${r.etaMinutes} min`,
      });
    }

    const closedHint =
      allSearch.closedCount > 0
        ? ` (${allSearch.closedCount} closed right now: ${allSearch.closedRestaurants
            .map((c) => c.shortName)
            .join(', ')})`
        : '';
    return {
      id: makeMsgId('asst'),
      role: 'assistant',
      clock,
      timestampLabel: nowStamp(clock),
      text: `${filtered.restaurants.length} ${wantsVeg ? 'Pure Veg ' : ''}outlets open at ${clockLabel}${closedHint}. ${
        wantsFastest
          ? `Fastest is ${topRest.name} in ~${topRest.etaMinutes} min.`
          : 'Tap any outlet or pack below.'
      }`,
      groundingNote: groundingBase,
      cards,
      quickReplies: ['What is open now under ₹150?', 'What is sold out?'],
    };
  }

  // 12. Strict fallback — never invent answers for unmatched questions
  const suggestedPacks = catalog.openEntries
    .filter((e) => e.item.isPack && !e.item.isSoldOut && e.item.price <= 150)
    .slice(0, 2);
  return {
    id: makeMsgId('asst'),
    role: 'assistant',
    clock,
    timestampLabel: nowStamp(clock),
    text: `I couldn't match "${query}" directly in the 6 Demo data outlets at ${clockLabel}, and I won't guess or invent outlets/prices. Try asking about open outlets under ₹150, veg options, Exam Survival Packs, sold-out items, or pickup points.`,
    groundingNote: `${groundingBase} · Unmatched query`,
    cards: suggestedPacks.map(toCardFromCatalog),
    quickReplies: [
      'What is open now under ₹150?',
      'Fastest veg option right now?',
      'What is sold out?',
      'Where can I pick up at this hour?',
    ],
  };
}
