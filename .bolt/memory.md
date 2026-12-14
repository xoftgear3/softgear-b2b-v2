# Project memory

## Product intent & audience

- Cross-border e-commerce storefront (B2C/B2B hybrid) selling custom apparel products (custom print methods, bulk pricing tiers) with international shipping to AU/NZ/US.
- Customers are overseas buyers; copy must avoid logistics jargon — shipping/customs costs should read as fully covered ("Tax & Duty Included", "Door-to-Door").
- Shared 2D Apparel Designer component used across product items, standardized on the 1688-style workflow.

## Brand personality & voice

- Plain-language, benefits-led copy; internal names (forwarders "Boway", "Junfei") and freight terms ("DDP") never shown in UI.
- Shipping copy style standardized across product page, checkout, home banner, and order tracking.

## Visual design & UX direction

- Product Detail page uses a "mobile product brochure" pattern: detail images near full-bleed (~8px margin, `width: '100%'`, `resizeMode="contain"`), heights from per-image aspect ratios (ratios ~0.57–1.50; no fixed heights), tight vertical spacing, ~16px padding for text sections.
- Designer now implements an exact 4-step flow, ordered:
  1. **Color first** — garment color swatches (product colors; existing color thumbnail assets from `public/images/` where applicable) recolor the garment silhouette cleanly.
  2. **Size & Quantity** — per-size −/+ steppers toward 31-pc MOQ, live total, banner shows "N more to unlock" until MOQ met; MOQ unlocks/highlights craft selection; "Next" advances.
  3. **Craft cards** — horizontally scrollable selectable cards (Screen Printing, Left Chest Print, Full Front Print, Embroidery, Glow/Night Print, Back Print) with per-piece add-on price and print size/area specs (e.g. 30×30 cm); locked cards dimmed until MOQ met; no dummy/fake print pre-populated on load; bulk tiers below cards.
  4. **Print zone + canvas** — selecting a craft highlights its green dashed print zone on the silhouette with print size label (front/back/left-chest); upload artwork or add text, drag to move, green corner handle to resize.
- Garment preview uses an SVG silhouette (t-shirt/sweatshirt auto-picked per product) on a consistent neutral canvas — not full-screen solid color blocks or missing garment shape.
- Canvas must support mouse and touch (desktop + iPad).
- Preserve existing behaviors: front/back toggle, layer ordering, rotation, delete, Save Design Image, Confirm & Attach to Order.

## Decisions, constraints & rationale

- Framework: Expo (React Native). Verification is via `tsc` typecheck; no build script exists. `.env` and existing working pages must stay intact when changing shared components — respected in designer rewrite.
- Freight route labels load from the `fx_settings` table at runtime, but DB tables are currently empty — app uses built-in defaults in `lib/pricing.ts`; seed file updated for new copy.
- Freight route objects lack a `key` field; routing/tax logic keys off `tax_included` (true marks AU/NZ/US air routes).
- Designer craft add-ons/prices pull from the real catalog when available.
- Keep per-image aspect-ratio maps over fixed heights to eliminate whitespace.
- Designer was reordered from 3 steps (Sizes → Craft → Print Zone) to the 4-step color-first flow above.
- Auth requirements live in secure storage only; no credentials stored in memory.

## Open questions & assumptions

- Live `fx_settings` seed data not loaded; confirm labels match new copy once seeded.
- Designer interactions (drag/resize, print-zone highlighting, color-first flow) verified by typecheck only — needs hands-on device validation (drag artwork, resize via corner handle, select Embroidery to check left-chest zone, color swatch recoloring).
- Tight full-bleed image layout not yet visually confirmed on device.