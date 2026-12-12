# Project memory

## Product intent & audience

- Cross-border e-commerce storefront (B2C/B2B hybrid) selling apparel-like custom products (custom print methods, bulk pricing tiers) with international shipping to AU/NZ/US.
- Customers are overseas buyers; copy must avoid logistics jargon — shipping/customs costs should read as fully covered ("Tax & Duty Included", "Door-to-Door").
- Includes a shared 2D Apparel Designer component intended to follow the 1688-style custom apparel workflow (Sizes/Qty → Craft & Pricing → Print Zone), used across product items.

## Brand personality & voice

- Plain-language, customer-friendly: replace technical/freight terms ("DDP") and internal names (forwarders "Boway", "Junfei") with benefits-led copy ("All-Inclusive Air Freight to [Country] (Tax & Duty Included)").
- Shipping copy style standardized across product page, checkout, home banner, and order tracking.

## Visual design & UX direction

- Product Detail page uses a "mobile product brochure" pattern: detail images near full-bleed (~8px margin, `width: '100%'`, `resizeMode="contain"`), heights derived from per-image aspect ratios (ratios vary ~0.57–1.50; no fixed heights), tight vertical spacing. Text sections keep ~16px padding.
- Designer follows a 3-step flow: Step 1 Sizes & Qty (per-size steppers, live MOQ 31-pcs progress), Step 2 Craft & Pricing (print methods with per-piece prices, MOQ locks, bulk tiers), Step 3 Print Zone (upload/text/layers tools).
- Garment preview uses an SVG garment silhouette (t-shirt/sweatshirt auto-picked per product) filled with selected color on a consistent neutral canvas — not a dashed square or unstyled color block.
- Selecting a craft method highlights its print area (front/back/left-chest) in green; back-print methods auto-flip the preview to the back view.
- Canvas elements (artwork + text) are draggable with a green corner resize handle on the selected element; scaling text adjusts font size. Must support mouse and touch (desktop + iPad).
- Layer ordering, rotation, delete, Save Design Image, and Confirm & Attach to Order are existing behaviors to preserve.

## Decisions, constraints & rationale

- Framework: Expo (React Native). Verification is via `tsc` typecheck; no build script exists. `.env` and existing working pages must stay intact when changing shared components.
- Freight route labels load from the `fx_settings` table at runtime, but DB tables are currently empty — app uses built-in defaults in `lib/pricing.ts`; seed file updated for new copy.
- Freight route objects lack a `key` field; routing/tax logic keys off `tax_included` (true marks AU/NZ/US air routes).
- Forwarder names are internal-only; never shown in UI. Demo/temp credentials are not stored in memory; keep auth requirements in secure storage only.
- Designer craft add-ons/prices pull from the real catalog when available.
- Keep per-image aspect-ratio maps over fixed heights to eliminate whitespace.

## Open questions & assumptions

- Live `fx_settings` seed data not loaded; confirm labels match new copy once seeded.
- Tight full-bleed image layout and the new designer canvas interactions (drag/resize, print-zone highlighting) are not yet visually confirmed on device — needs hands-on validation (e.g., dragging artwork, selecting Embroidery to check left-chest zone).