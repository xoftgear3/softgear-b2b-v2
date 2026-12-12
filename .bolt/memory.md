# Project memory

## Product intent & audience

- Cross-border e-commerce storefront (B2C/B2B hybrid) selling apparel-like custom products (e.g., custom print methods, bulk pricing tiers) with international shipping to AU/NZ/US.
- Customers are overseas buyers; copy must avoid logistics jargon — shipping/customs costs should read as fully covered ("Tax & Duty Included", "Door-to-Door").

## Brand personality & voice

- Plain-language, customer-friendly: replace technical/freight terms ("DDP") and internal names (forwarders "Boway", "Junfei") with benefits-led copy ("All-Inclusive Air Freight to [Country] (Tax & Duty Included)", "unlock bulk Door-to-Door Air Shipping (all taxes & duties included)").
- Shipping copy style is standardized across product page, checkout, home banner, and order tracking.

## Visual design & UX direction

- Product Detail page follows a "mobile product brochure" pattern: detail images (cuff finish, double-needle hem, size chart & height guide, print methods, ordering flowchart) render near full-bleed — ~8px horizontal margin, `width: '100%'`, `resizeMode="contain"`, heights derived from each image's real aspect ratio (ratios vary widely ~0.57–1.50, so fixed heights are avoided), stacked with tight vertical spacing.
- Text sections (bulk pricing, designer, freight) keep normal ~16px padding for comfortable reading; image sections are tight/flush.
- Prefer per-image aspect-ratio maps over fixed heights to eliminate top/bottom whitespace.

## Decisions, constraints & rationale

- Framework: Expo (React Native). Verification is via `tsc` typecheck; no build script exists.
- Freight route labels load from the `fx_settings` table at runtime, but DB tables are currently empty — the app uses built-in defaults in `lib/pricing.ts`. Seed file also updated so future seeding uses new copy.
- "Boway"/"DDP" removed from all customer-facing surfaces: product detail, checkout, home, tracking.
- Freight route objects lack a `key` field; routing/tax logic keys off `tax_included` (true marks AU/NZ/US air routes).
- Forwarder names treated as internal-only; never shown in UI. Demo/temp credentials, if any, are not stored in memory.

## Open questions & assumptions

- Live `fx_settings` seed data hasn't been loaded; if/when seeded, confirm labels match the new copy.
- Tight full-bleed image layout not yet visually confirmed on device — user should scroll a product page to validate spacing.