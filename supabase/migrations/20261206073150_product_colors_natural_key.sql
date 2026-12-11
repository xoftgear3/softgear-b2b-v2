/*
# Add natural unique key to product_colors for idempotent seeding

1. Modified Tables
- `product_colors`: add UNIQUE constraint on (product_id, variant, name_en) so seed data can upsert by natural key instead of uuid.

2. Security
- No changes.
*/

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'product_colors_natural_key'
  ) THEN
    ALTER TABLE product_colors ADD CONSTRAINT product_colors_natural_key UNIQUE (product_id, variant, name_en);
  END IF;
END $$;
