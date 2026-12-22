# Late Night Lab

Mobile-first web prototype for **Swiggy Food for Thought 2.0**.

Late Night Lab helps hostel students studying after midnight (e.g., **1:30 AM** before a **9:00 AM** exam) answer three questions fast:
1. Which outlets are **really accepting orders** right now?
2. What is the **final Cash on Delivery price** (delivery fee + platform fee + 5% GST)?
3. Where to **collect food safely** when hostel gates are restricted?

## Core Screens
1. **Home (Open Now)** — shows only currently open outlets with ETA, starting price, and filters (`Under ₹150`, `Fastest`, `Veg`). Includes a **Demo Clock** toggle (`11 PM` / `1:30 AM` / `3:30 AM`) so availability shifts dynamically.
2. **Menu** — categorized menu plus **Exam Survival Packs** (restaurant-approved sample combos) with savings, solo final-price estimate, and clear `Sold out` handling.
3. **Night Assistant** — strictly grounded chat answering queries like *"What is open now under ₹150?"* using only the live data layer. Never invents outlets or prices.
4. **Cart** — full bill breakdown (item total, delivery fee, platform fee ₹6, 5% GST, final total), Cash on Delivery only, hard **₹1,000** cart cap, editable user budget guard, and dynamic clock/sold-out re-validation.
5. **Handoff** — approved campus pickup points sorted by walk distance from your selected hostel block, handover instructions, and **Simulated** time slots.
6. **Tracking** — 5-step interactive status stepper and a **Simulated** 4-digit Gate OTP.

## Single MCP-Ready Data Layer
All reads and mutations live in [`src/data/dataLayer.ts`](src/data/dataLayer.ts) backed by 6 mock outlets in [`src/data/mockOutlets.ts`](src/data/mockOutlets.ts):

| App function | Future Swiggy Food MCP tool (via backend) |
| --- | --- |
| `searchRestaurants(params)` | `restaurants.search` |
| `getMenu(restaurantId, clock)` | `menu.get` |
| `updateCart(action, clock)` | `cart.update` |
| `getCart(clock)` | `cart.get` |

> **Demo labels:** All restaurant data, menus, and prices are **Demo data**. Time slots and Gate OTP are **Simulated**. No login and no real payments.

## Demo Flow
`1:30 AM` → **Ask Night Assistant** → **Pick an Exam Survival Pack** → **Check Final Price (Cart)** → **Choose Gate Handoff** → **Track + Simulated Gate OTP**

## Run Locally
```bash
npm install
npm run dev
```
