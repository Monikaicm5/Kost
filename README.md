# kosts.

**Know your costs. Own your profits.**

KOSTS is a restaurant financial intelligence platform for independent restaurants, food trucks, cafés and bakeries. It shows owners what each dish really costs, how ingredient price changes hit their margins, and whether the business is actually making money, in plain language, in English and Spanish.

> The public demo uses **Flavors of Cabimas**, a restaurant with entirely **fictional** data. No account is needed.

---

## Contents

1. [What's in the MVP](#whats-in-the-mvp)
2. [Technology stack](#technology-stack)
3. [Run it on your computer](#run-it-on-your-computer)
4. [Environment variables](#environment-variables)
5. [Deploy to Netlify](#deploy-to-netlify)
6. [Demo mode](#demo-mode)
7. [Testing](#testing)
8. [Database setup (Supabase, optional)](#database-setup-supabase-optional)
9. [How the numbers are calculated](#how-the-numbers-are-calculated)
10. [Project structure](#project-structure)
11. [Known limitations](#known-limitations)
12. [Roadmap](#roadmap)

---

## What's in the MVP

| Area | What it does |
|---|---|
| **Landing page** | Hero, live product preview, problem, before/after, benefits, features, how it works, pricing, FAQ, footer |
| **Overview** | Revenue, expenses, operating profit and margin, average order value, average menu food cost; revenue vs. expenses chart; expenses by category; menu margin leaders; top insights; date filters |
| **Ingredients** | Add, edit, search, filter and delete; cost per unit; price history with chart; live "impact on your menu" preview while editing a price |
| **Menu & Recipes** | Build dishes from ingredients with automatic unit conversion and recipe yield; live cost panel with food cost %, contribution, food-cost margin and recommended price; target warnings |
| **Revenue** | Record daily sales by channel; trends, revenue by channel, monthly totals, average order value; CSV export |
| **Expenses** | Record costs by category; largest categories, monthly trend, % of revenue; CSV export |
| **Profitability** | Sortable, filterable comparison of every dish, with estimated monthly contribution |
| **Pricing Simulator** | What-if scenarios on price, ingredient cost, direct costs, target and volume. Nothing changes unless you click **Apply** |
| **Business Insights** | 11 transparent, rule-based insights, each explaining what happened, why it matters and what to do |
| **Settings** | Restaurant profile, currency, default target, language, user profile, demo reset |
| **Bilingual** | Every screen in English and Spanish; switch anytime without losing data |

## Technology stack

| Tool | Why |
|---|---|
| React 18 + TypeScript | Reliable UI with type-checked code |
| Vite | Fast development server and optimized production build |
| Tailwind CSS v4 | Design system (brand colors and typography) in `src/index.css` |
| Recharts | Interactive charts |
| Lucide | Icons |
| React Router | Page navigation |
| Vitest | Automated tests for the financial math |
| Supabase | Database + authentication, **prepared** (schema in `supabase/`), not yet connected; see [limitations](#known-limitations) |
| Netlify | Hosting (`netlify.toml` is included) |

## Run it on your computer

You need **Node.js 20.19 or newer** ([download](https://nodejs.org/), choose "LTS").

1. Download the code:
   ```bash
   git clone https://github.com/monikaicm5/kost.git
   ```
2. Go into the folder:
   ```bash
   cd kost
   ```
3. Install the dependencies (takes a minute the first time):
   ```bash
   npm install
   ```
4. Start the app:
   ```bash
   npm run dev
   ```
5. Open the address it prints (usually http://localhost:5173).

Other commands:

| Command | What it does |
|---|---|
| `npm run build` | Creates the production version in `dist/` |
| `npm run preview` | Serves that production version locally |
| `npm test` | Runs the automated tests |

## Environment variables

**None are required.** The demo runs entirely in the browser.

`.env.example` lists the two variables you'll need later, when Supabase is connected:

```
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
```

Only the **public "anon" key** may ever go in the frontend. Never put the Supabase **service-role** key in this project, in Netlify's frontend variables, or in GitHub. `.env` files are already excluded from Git.

## Deploy to Netlify

The repository already contains `netlify.toml`, which tells Netlify how to build the site and makes links like `/app/ingredients` work when opened directly.

1. Sign in at [app.netlify.com](https://app.netlify.com) with your GitHub account.
2. Click **Add new site → Import an existing project → GitHub**, and choose the `kost` repository. (If it isn't listed, click "Configure the Netlify app on GitHub" and grant access to the repository.)
3. Choose the **branch** to deploy. Use `main` once the work is merged there.
4. Netlify reads the settings from `netlify.toml` automatically (build command `npm run build`, publish directory `dist`). Click **Deploy**.
5. After about a minute you get a URL like `https://random-name.netlify.app`. Under **Site configuration → Change site name**, rename it, e.g. `kosts-demo` → `https://kosts-demo.netlify.app`.
6. Test the URL in a private/incognito window (acceptance criterion #17).

Every later push to that branch redeploys automatically. Free Netlify sites stay online indefinitely, so the link will remain available until grades are posted.

## Demo mode

- Opening `/app` (or clicking **Explore Live Demo**) loads the fictional **Flavors of Cabimas** dataset: 22 ingredients, 8 menu items, about 5 months of daily sales and expenses.
- The data is **generated relative to today's date**, so "Today", "Last 7 days", etc. always show data, even months from now.
- Every change is saved in the visitor's own browser (`localStorage`). It survives a refresh and never affects other visitors.
- **Reset demo data** (top banner or Settings) restores the original dataset. The chosen language is kept.
- All demo information is labeled fictional.

A suggested click-path for the live demonstration in your pitch is in [`docs/DEMO_SCRIPT.md`](docs/DEMO_SCRIPT.md).

## Testing

### Automated tests

```bash
npm test
```

There are 26 tests covering:
- Unit conversions (lb↔oz, kg↔g, gal↔L, cups/tbsp/tsp, incompatible units)
- Recipe costing, yield, packaging vs. food cost, food cost %, margin, contribution, recommended price, status thresholds
- Division-by-zero and empty-period safety, currency rounding
- Date presets (today, last 7/30 days, this/last month, previous period)
- Insights: they fire on real data, react to changes, and stay silent without supporting data
- Translations: Spanish has exactly the same keys and placeholders as English

### Manual acceptance checklist

These were verified in a real browser (desktop 1366px and iPhone 13) against the production build:

| # | Scenario | Result |
|---|---|---|
| 1 | Landing page opens | ✅ |
| 2 | Demo opens without an account | ✅ |
| 3 | Create, edit and delete an ingredient (with confirmation) | ✅ |
| 4 | Unit conversion is accurate ($12 / 24 ea → $0.50 per ea; 8 oz of $3/lb chicken → $1.50) | ✅ |
| 5 | Raising chicken from $45 to $60 / 20 lb recalculates 3 dishes (Reina Pepiada 19.1% → 22.1%) | ✅ |
| 6 | New recipe calculates cost and recommended price | ✅ |
| 7 | Changing the selling price updates margin and status live | ✅ |
| 8 | Recording $1,000 of sales raises "Today" revenue by $1,000 | ✅ |
| 9 | Recording a $500 expense raises "Today" expenses by $500 | ✅ |
| 10 | Date filters change the results | ✅ |
| 11 | Simulator leaves real prices unchanged until **Apply** | ✅ |
| 12 | Repricing the burger removes its "over target" insight | ✅ |
| 13 | Data persists after refresh | ✅ |
| 14 | Reset restores the original data | ✅ |
| 15 | Switching to Spanish keeps all data | ✅ |
| 16 | Mobile navigation works, no horizontal overflow | ✅ |
| 17 | Public URL works in incognito | Check after deploying |
| 18 | No console errors; used ingredients can't be deleted; unknown URLs show a 404 page | ✅ |

## Database setup (Supabase, optional)

Not needed for the demo. When you're ready for real accounts:

1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor**, paste the contents of `supabase/migrations/20261214000000_initial_schema.sql`, and click **Run**.
3. In **Project Settings → API**, copy the **Project URL** and the **anon public** key into a `.env` file (locally) and into Netlify's **Environment variables**.

The schema creates: `profiles`, `restaurants`, `restaurant_members`, `user_preferences`, `ingredients`, `ingredient_price_history`, `menu_items`, `recipe_ingredients`, `expenses`, `revenue_records`.

**Security:** Row Level Security is on for every table. A user can only read or change data of restaurants they are a member of, and only owners can manage members. This was tested on PostgreSQL 16: a second user could not read, update or delete another restaurant's data, or make themselves its owner.

## How the numbers are calculated

| Metric | Formula |
|---|---|
| Ingredient cost per unit | Purchase price ÷ purchase quantity |
| Ingredient cost in a recipe | Cost per unit × quantity used (after unit conversion) |
| Ingredient cost per serving | Total recipe ingredient cost ÷ servings |
| Food cost % | Ingredient cost per serving ÷ selling price × 100 |
| Food-cost margin | (Selling price − ingredient cost per serving) ÷ selling price × 100 |
| Total direct cost | Ingredient cost + packaging + other direct costs (per serving) |
| Contribution per item | Selling price − total direct cost (**not** net profit) |
| Recommended price | Ingredient cost per serving ÷ (target food cost % ÷ 100) |
| Operating profit | Recorded revenue − recorded expenses for the dates selected |
| Average order value | Total sales ÷ number of orders |

Design decisions that keep the numbers honest:

- **No double counting.** Operating profit uses only *recorded* expenses (cash basis). Ingredient purchases count when entered as expenses. Recipe costs are *estimates for pricing* and are never added to expenses.
- **Recorded vs. estimate** is labeled on every figure. Monthly contribution uses the owner's *estimated* units sold.
- **Packaging** ingredients (category "Packaging") count as packaging cost, not food cost.
- **Units never mix.** Weight and volume can't be converted into each other (that would require a density), so the app refuses rather than guesses.
- Calculations keep full precision and round to cents only for display. Every division is protected against zero.
- These are management figures, not formal accounting statements.

## Project structure

```
src/
  lib/            Financial engine: units, formulas, dates, insights, validation (+ tests)
  data/demo.ts    Fictional Flavors of Cabimas dataset generator
  store/          Data store (localStorage) and actions that change data
  i18n/           en.ts (source) and es.ts translations
  components/     Design system (ui/), charts, layout, date filter
  pages/          Landing page and the app's pages
supabase/         Database schema with Row Level Security
docs/             Demo script for the pitch
netlify.toml      Netlify build & routing settings
```

**Adding a language:** copy `src/i18n/es.ts` to a new file, translate it, register it in `src/i18n/index.ts`, and add the code to the `Language` type. TypeScript will flag any missing translation.

**Adding AI insights later:** `src/lib/insights.ts` defines an `InsightProvider` type. An AI-powered provider can implement the same signature and be combined with the existing rules.

## Known limitations

- **No real accounts yet.** The demo stores data in the visitor's browser. Clearing browser data erases changes, and data doesn't sync between devices. The Supabase schema is ready, but sign-up/sign-in screens and the database connection aren't built yet.
- **Pricing plans are displayed but not enforced**, and there is no payment processing. The Business plan is marked "Planned".
- **Manual entry only:** no POS (Square, Toast, Clover) integration yet.
- **Currency** changes the symbol only; amounts aren't converted. Number formats follow the language (English → `$1,234.56`).
- **Sales volume per dish is an owner estimate**, not linked to recorded revenue.
- **Insights are rule-based**, not AI, and say so in the app.
- Food cost uses recipe quantities as entered: add waste or trim into the quantities if needed.

## Roadmap

1. Supabase authentication and cloud database (schema already written)
2. Plan limits (Starter: 5 menu items) and Stripe subscriptions
3. POS integrations (Square, Toast, Clover)
4. Invoice scanning to update ingredient prices automatically
5. AI financial assistant on top of the rule-based insights
6. Inventory, waste tracking, supplier price comparison
7. Multi-location dashboard and employee permissions

---

KOSTS is an entrepreneurship project at Florida Atlantic University by Monika Castellanos. Demo data is fictional. KOSTS is not an accounting or tax service.
