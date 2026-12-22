<div align="center">

# 🌙 Late Night Lab

**Reliable food for students when the campus is awake.**

![Swiggy](https://img.shields.io/badge/Swiggy-Food_for_Thought_2.0-FC5200?style=for-the-badge)
![Status](https://img.shields.io/badge/Status-Prototype-2B3A55?style=for-the-badge)
![Data](https://img.shields.io/badge/Data-Demo_Only-1E8E5A?style=for-the-badge)

## ![](https://img.shields.io/badge/_🔗Link-FC5200?style=for-the-badge) https://late-night-lab-j7kz.vercel.app/
</div>

---

## ![The Problem](https://img.shields.io/badge/🍔_THE_PROBLEM-FC5200?style=for-the-badge)

It's **1:30 AM** and the exam is at **9:00 AM**. Late Night Lab is a mobile-first web prototype that helps hostel students answer:

1. Which outlets are **accepting orders** right now?
2. What is the **final Cash on Delivery price**?
3. Where can I **collect food safely** when the hostel gate is restricted?

## ![Core Screens](https://img.shields.io/badge/📱_CORE_SCREENS-FC5200?style=for-the-badge)

| Screen | What it does |
|---|---|
| 🏠 **Home** | Open outlets only, with ETA, starting price and filters (`Under ₹150`, `Fastest`, `Veg`). Demo clock: `11 PM`, `1:30 AM`, `3:30 AM` |
| 🍱 **Menu** | Categories and **Exam Survival Packs** (sample combos), savings, solo final-price estimate, `Sold out` state |
| 🤖 **Night Assistant** | Answers from app data only, e.g. *"What is open now under ₹150?"* |
| 🧾 **Cart** | Item total, delivery fee, ₹6 platform fee, 5% GST, budget guard, ₹1,000 cap, rechecks on clock or stock change |
| 📍 **Handoff** | Pickup points sorted by walking distance from your hostel block, instructions, *simulated* time slots |
| 🛵 **Tracking** | 5-step status and a *simulated* 4-digit gate OTP |

## ![Demo Flow](https://img.shields.io/badge/🚀_DEMO_FLOW-FC5200?style=for-the-badge)

```mermaid
flowchart LR
    A[1:30 AM] --> B[Ask Assistant] --> C[Pick a Pack] --> D[Check Price] --> E[Choose Handoff] --> F[Track + OTP]
```

## ![Data Layer](https://img.shields.io/badge/🔌_MCP--READY_DATA_LAYER-FC5200?style=for-the-badge)

All reads and changes go through [`src/data/dataLayer.ts`](src/data/dataLayer.ts), backed by 6 mock outlets in [`src/data/mockOutlets.ts`](src/data/mockOutlets.ts).

| App function | Planned Swiggy Food MCP tool (via backend) |
|---|---|
| `searchRestaurants(params)` | `search_restaurants` |
| `getMenu(restaurantId, clock)` | `get_restaurant_menu`, `search_menu` |
| `updateCart(action, clock)` | `update_food_cart` |
| `getCart(clock)` | `get_food_cart` |

## ![Run Locally](https://img.shields.io/badge/⚙️_RUN_LOCALLY-FC5200?style=for-the-badge)

```bash
npm install
npm run dev
```

## ![Disclaimer](https://img.shields.io/badge/⚠️_DEMO_NOTICE-2B3A55?style=for-the-badge)

> Restaurants, menus, prices and fees are **demo data**. Time slots and gate OTP are **simulated**. There is no live Swiggy connection, login or real payment.

## ![Author](https://img.shields.io/badge/👨‍💻_AUTHOR-FC5200?style=for-the-badge)

**Food for Thought 2.0 Challenge** 
```bash
Made by Himesh Thakur & Harsh Mahamalla  ❤️
```
