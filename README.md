# FINORA — Business Finance Suite

## Included
- `index.html`: Persian RTL application shell and login/signup.
- `style.css`: responsive premium dashboard styling.
- `app.js`: Supabase Auth, CRUD, dashboard, charts, capital tracking, calculator, employee profit allocation, CSV exports.
- `schema.sql`: PostgreSQL tables, constraints, indexes, and owner-only RLS policies.

## Setup
1. Create a Supabase project.
2. Open SQL Editor and run all of `schema.sql`.
3. In Supabase Authentication settings, configure email confirmation and allowed redirect URLs for your deployment.
4. Open `app.js` and replace `YOUR_SUPABASE_URL` and `YOUR_SUPABASE_ANON_KEY` with the project's Project URL and anon/public key.
5. Serve the folder using a local web server (for example VS Code Live Server) or deploy it to a static host over HTTPS.

## Important financial behavior
- All money is stored as integer Toman values (`bigint` in PostgreSQL).
- Initial capital and capital movements are separate from operating revenue/expenses.
- Monthly net profit = income transactions in that month − expense transactions in that month.
- Employee budget = positive monthly net profit × configured allocation percentage.
- If the budget is insufficient, each active employee receives a proportional allocation based on `required_amount`; integer rounding is downward, so the total never exceeds the budget.
- Approving a distribution does not mark it as paid. Actual payment must be confirmed separately.
- A unique constraint prevents duplicate distribution records for the same business/month.

## Current implementation boundary
This is a functional starter application for a single-owner business workspace. The schema enforces owner-scoped access with RLS. For production financial operations, implement server-side PostgreSQL RPC functions for atomic distribution approval and payment confirmation, audit logs, backups, MFA, and stricter server-side validation. The current UI confirms payment for all outstanding items in a distribution at once. CSV opens in Excel; PDF is available through browser print-to-PDF.
