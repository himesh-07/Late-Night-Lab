# Architecture

## Stack
React + Vite, plain CSS variables, React Context for state. No backend in the prototype.

## Layers
    Screens (UI)
        |
    Services (search, cart, assistant)
        |
    Data adapter  ->  mockAdapter (now)
                  ->  swiggyAdapter via backend (later)

## Folders
    src/
      screens/     Home, Menu, Assistant, Cart, Handoff, Tracking
      components/  OutletCard, ItemRow, PriceBreakup, DemoBadge
      services/    cart.js, assistant.js, availability.js
      data/        mockAdapter.js, outlets.json, handoffPoints.json
      context/     AppContext.jsx

## Data models
- Outlet: id, name, opensAt, closesAt, accepting, etaMin, veg
- Item: id, outletId, name, price, veg, available, isPack
- Cart: outletId, lines[{itemId, qty}], fees, total
- HandoffPoint: id, name, instructions
- Order: id, cart, handoffId, slot, otp, status

## Adapter functions
searchRestaurants(time, filters), getMenu(outletId), updateCart(itemId, qty), getCart()

## Key logic
- Open = accepting is true AND demo time is within hours (must handle hours crossing midnight).
- Cart holds one outlet only; switching clears it after confirmation.
- Total limit: Rs 1000.
- Assistant: rule-based parsing of budget, veg and speed. No external AI needed.

## Later integration
Swiggy Food MCP (mcp.swiggy.com/food) needs approved Builders Club access and OAuth. Calls go through a backend, and real tool names and fields must be mapped from the official docs.
