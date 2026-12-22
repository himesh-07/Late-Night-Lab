# Rules for building

## Honesty
- Label sample data "Demo data".
- Label time slot, handoff screen and OTP "Simulated".
- Never claim a live Swiggy integration without working access.
- Never invent survey results. Leave blanks until real data exists.
- Exam packs are samples until a restaurant approves them.

## Product
- Never show a closed or non-accepting outlet as open.
- Show the full total before confirmation.
- Cash on delivery only. Cart limit Rs 1000.
- The assistant says "nothing found" instead of guessing.

## Code
- UI reads data only through services and the adapter.
- One component per file, functional components only.
- No secrets or tokens in frontend code.
- Keep prices as numbers in rupees; format only in the UI.

## Privacy
- Collect no personal data in the prototype.
- Survey and interview answers stay anonymous.

## Working with AI tools
- Read PRD.md, Architecture.md and Memory.md first.
- Build one phase at a time and test before moving on.
- Update Memory.md after each session.
