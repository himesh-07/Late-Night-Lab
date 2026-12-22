# Design

## Principles
Fast, readable at night, honest about price. Mobile first (360-430 px).

## Colours
| Token | Value | Use |
|---|---|---|
| orange | #FC5200 | Headers, buttons |
| cream | #FFF6ED | Background |
| navy | #2B3A55 | Text |
| white | #FFFFFF | Cards |
| green | #1E8E5A | Open, veg |
| grey | #6B7280 | Secondary text |

## Type
Headings: Anton. Body: Lato, 16 px minimum.

## Components
Outlet card, item row with stepper, pack card, filter chips, price breakup, sticky cart bar, chat bubbles, status stepper, "Demo data" / "Simulated" badges.

## Screens
1. Home: demo clock, filters, outlet cards
2. Menu: packs first, then items
3. Assistant: chat with suggested questions
4. Cart: full price breakup
5. Handoff: pickup point, instructions, slot
6. Tracking: status steps and OTP

## States and accessibility
- Empty: "No outlet is accepting orders right now."
- Sold out: greyed and disabled.
- Buttons at least 44 px; never rely on colour alone.
- Use dark text on orange for small labels, for contrast.
