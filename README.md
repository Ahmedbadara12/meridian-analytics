# Meridian Analytics

A product analytics dashboard built with Angular. It runs entirely in the browser: a seeded data
generator stands in for a warehouse, so every KPI, chart, table row and CSV export is computed from
the same deterministic dataset with no server to run.

Live demo: https://meridian-analytics-beta.vercel.app

## What is in it

**Headline metrics**
- Five KPI cards: revenue, orders, sessions, conversion rate and average order value
- Each card shows the value, a period over period delta and a sparkline for the selected range
- Compare against the previous period or the same period last year

**Trend chart**
- Line and area chart drawn by hand in SVG, no chart library
- Hover crosshair with a tooltip for the current and comparison values
- Switch the plotted metric between revenue, orders, sessions, conversion and AOV
- Buckets adapt to the range: daily up to 45 days, weekly up to 200 days, monthly beyond that
- Footer summary with the total, the best bucket and the average per bucket

**Channel breakdown**
- Bars or donut, your choice, both built from the same filtered totals
- Share of the selected metric per channel, with the change against the comparison period
- Donut segments highlight on hover and swap the centre value for that channel's share

**Date range and filters**
- Presets for 7, 30, 90 days and 12 months, plus a custom from and to date
- Channel and segment chips that combine freely, with an active filter count
- Reset restores the default 30 day view

**Campaign table**
- Sortable on every column, eight rows per page, pagination with a range readout
- Search across campaign name, channel, segment and id
- Row detail with a per bucket revenue chart, impressions, clicks, CTR, sessions, orders, cost per
  order, ROAS and the start date
- Card layout below 900px with the same detail
- CSV export of the current filtered selection

**States and theming**
- Skeleton loading states on every panel when the query changes
- Empty states for a search with no matches and for an empty channel or segment selection
- Light and dark theme, stored in `localStorage`, applied before first paint
- Responsive from 1440 down to 360

## Tech

- Angular 22, standalone components, no NgModules
- Signals and computed state throughout, zoneless change detection, `OnPush` components
- Typed seeded dataset: one deterministic cell per day, channel and segment
- Charts written as SVG geometry with a `ResizeObserver` for responsive layout
- Plain CSS with design tokens and a dark theme, no UI framework and no icon library
- Vitest for the data and formatting layer

## Run it

```bash
npm install
npm start
```

Then open http://localhost:4200.

```bash
npm run build   # production build into dist/meridian/browser
npm test        # unit tests
```

## How the data works

There is no backend and no random call at render time. `cellFor(date, channel, segment)` hashes the
date and the two ids, seeds a small PRNG with that hash and derives sessions, orders, revenue and new
customers. The result is memoised, so a given day always reports the same numbers no matter when the
dashboard is opened or how it is filtered. Weekly rhythm, a growth trend and a seasonal curve are
applied on top, which is what makes the deltas and the comparison line move.

Campaigns are the cross product of the selected channels and segments, so the table always agrees
with the charts. ROAS, CTR and the campaign note are seeded the same way.

## Project structure

```
src/app
  core
    data/dataset.ts        seeded generator, date helpers, campaign seeds
    models.ts              typed domain model
    format.ts              metric metadata and number formatting
    random.ts              hash and mulberry32 PRNG
    services
      analytics.store.ts   filters, ranges, aggregation, table state, CSV
      theme.service.ts     light and dark theme
      toast.service.ts     short confirmations
  shared
    charts/line-chart.ts   SVG line and area chart with hover tooltip
    charts/donut-chart.ts  SVG donut with hover
    kpi-card.ts            KPI card with delta and sparkline
    sparkline.ts           inline SVG sparkline
    spark-bars.ts          small bar chart for row detail
    measure.directive.ts   ResizeObserver width signal for charts
  features
    dashboard/             the dashboard page
    not-found/
```
