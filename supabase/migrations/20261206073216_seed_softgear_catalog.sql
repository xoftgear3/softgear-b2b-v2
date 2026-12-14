/*
# Seed Softgear catalog, FX/freight settings and crafting add-ons

1. Tables seeded
- `fx_settings` (single row 'default'): FX rates (1.06x buffer applied), freight RMB/kg with 15% buffer, small-parcel rate, crafting buffer 1.20.
- `products`: 9W00ZC1-AG40, M061-ADULT, M061-KIDS, 89000, M015.
- `product_colors`: all colors per product with hex values, Chinese names, and variant grouping for M061.
- `crafting_addons`: CR-01..CR-16 active options only (DTG/DTF/puff/sublimation/woven labels excluded).

2. Security
- No changes; rows inherit RLS from the schema migration.

3. Notes
- All inserts are idempotent (ON CONFLICT upserts keyed on stable ids/codes/natural keys).
- product_colors upserts on (product_id, variant, name_en); existing duplicate rows from the failed first attempt are deduplicated by deleting rows matching the seed set before re-insert.
- Image filenames are NOT seeded in DB; the frontend derives them from item code + color names.
*/

INSERT INTO fx_settings (id, fx_multiplier, crafting_buffer, weight_buffer, rates, freight, small_parcel)
VALUES ('default', 1.06, 1.20, 0.15,
'{
  "USD": {"base": 0.140, "effective": 0.1484, "mode": "DDP"},
  "AUD": {"base": 0.215, "effective": 0.2279, "mode": "DDP"},
  "NZD": {"base": 0.235, "effective": 0.2491, "mode": "DDP"},
  "SGD": {"base": 0.190, "effective": 0.2014, "mode": "DDU"},
  "KRW": {"base": 190.0, "effective": 201.4, "mode": "DDU"},
  "JPY": {"base": 21.5, "effective": 22.79, "mode": "DDU"}
}'::jsonb,
'{
  "AU": {"label": "All-Inclusive Air Freight to Australia (Tax & Duty Included)", "rmb_per_kg": 43, "buffered": 49.45, "min_kg": 10, "tax_included": true},
  "NZ": {"label": "All-Inclusive Air Freight to New Zealand (Tax & Duty Included)", "rmb_per_kg": 57, "buffered": 65.55, "min_kg": 10, "tax_included": true},
  "US": {"label": "All-Inclusive Air Freight to United States (Tax & Duty Included)", "rmb_per_kg": 78, "buffered": 89.70, "min_kg": 10, "tax_included": true},
  "HK-QC": {"label": "Hong Kong Tin Shui Wai QC + Forward", "rmb_per_kg": 0, "buffered": 0, "min_kg": 0, "optional": true},
  "SEA-SLOW": {"label": "Sea Freight 20-30+ days", "rmb_per_kg": 0, "buffered": 0, "min_kg": 0, "optional": true}
}'::jsonb,
'{
  "code": "FR-SUB10-SF",
  "label": "SF Express / UPS Small Parcel (under 10 kg)",
  "note": "Editable in Admin"
}'::jsonb)
ON CONFLICT (id) DO UPDATE SET
  fx_multiplier = EXCLUDED.fx_multiplier,
  crafting_buffer = EXCLUDED.crafting_buffer,
  weight_buffer = EXCLUDED.weight_buffer,
  rates = EXCLUDED.rates,
  freight = EXCLUDED.freight,
  small_parcel = EXCLUDED.small_parcel;

INSERT INTO products (id, item_code, name, category, gsm, subtitle, base_price_rmb, unit_weight_g, moq, factory, sizes, images, sample_pack) VALUES
('9W00ZC1-AG40', '9W00ZC1-AG40', '210 GSM Heavyweight Blank T-Shirt', 'T-Shirts', 210,
 '100% combed cotton — thick, breathable, non-see-through. Classic unisex fit. Blank & Screen Print Ready.',
 24.00, 240, 31, '藍潮',
 '[{"label":"S","height":"165cm"},{"label":"M","height":"170cm"},{"label":"L","height":"175cm"},{"label":"XL","height":"180cm"},{"label":"2XL","height":"185cm"},{"label":"3XL","height":"190cm"},{"label":"4XL","height":"195cm"}]'::jsonb,
 '{"model":"model_ag40.jpg","details":["detail_ag40_1.jpg","detail_ag40_2.jpg","detail_ag40_3.jpg"],"size_chart":"detail_ag40_size_chart.jpg"}'::jsonb, true),
('M061-ADULT', 'M061-ADULT', '240GSM Heavyweight Blank T-Shirt (Adult)', 'T-Shirts', 240,
 '100% Long-Staple Cotton, 7A Antibacterial, Skin-Friendly, Adult & Family Matching Fit, Screen Print Ready.',
 28.50, 260, 31, '藍潮',
 '[{"label":"XS","height":"160cm"},{"label":"S","height":"165cm"},{"label":"M","height":"170cm"},{"label":"L","height":"175cm"},{"label":"XL","height":"180cm"},{"label":"2XL","height":"185cm"},{"label":"3XL","height":"190cm"},{"label":"4XL","height":"195cm"},{"label":"5XL","height":"200cm"}]'::jsonb,
 '{"model":"model_m061.jpg","details":["detail_m061_1.jpg","detail_m061_2.jpg","detail_m061_3.jpg","detail_m061_4.jpg"],"size_chart":"detail_m061_size_chart.jpg"}'::jsonb, true),
('M061-KIDS', 'M061-KIDS', '240GSM Heavyweight Blank T-Shirt (Kids)', 'T-Shirts', 240,
 '100% Long-Staple Cotton, 7A Antibacterial, Skin-Friendly, Family Matching with Adult sizes, Screen Print Ready.',
 18.50, 180, 31, '藍潮',
 '[{"label":"110","height":"105-115cm"},{"label":"120","height":"115-125cm"},{"label":"130","height":"125-135cm"},{"label":"140","height":"135-145cm"},{"label":"150","height":"145-155cm"}]'::jsonb,
 '{"model":"model_m061.jpg","details":["detail_m061_1.jpg","detail_m061_2.jpg","detail_m061_3.jpg","detail_m061_4.jpg"],"size_chart":"detail_m061_size_chart.jpg"}'::jsonb, true),
('89000', '89000', '250GSM Chill Heavyweight Tee', 'T-Shirts', 250,
 '100% Cotton, Vintage Wash, Relaxed Streetwear Fit, Unisex, Blank & Custom Screen Print Ready.',
 35.50, 350, 31, '藍潮',
 '[{"label":"XS","height":"155-165cm"},{"label":"S","height":"160-170cm"},{"label":"M","height":"165-175cm"},{"label":"L","height":"170-180cm"},{"label":"XL","height":"175-185cm"},{"label":"2XL","height":"180-190cm"},{"label":"3XL","height":"185-195cm"}]'::jsonb,
 '{"model":"model_89000.jpg","details":["detail_89000_1.jpg","detail_89000_2.jpg","detail_89000_3.jpg"],"size_chart":"detail_89000_size_chart.jpg"}'::jsonb, true),
('M015', 'M015', '300GSM Chill Drop-Shoulder Sweatshirt', 'Sweatshirts', 300,
 'Wholesale 300GSM French Terry, Soft Blank Drop-Shoulder Fit, 85% Combed Cotton, Screen Print Ready.',
 37.00, 340, 31, '藍潮',
 '[{"label":"XS","height":"155cm"},{"label":"S","height":"160cm"},{"label":"M","height":"165cm"},{"label":"L","height":"170cm"},{"label":"XL","height":"175cm"},{"label":"2XL","height":"180cm"},{"label":"3XL","height":"185cm"},{"label":"4XL","height":"190cm"},{"label":"5XL","height":"195cm"}]'::jsonb,
 '{"model":"model_m015.jpg","details":["detail_m015_1.jpg","detail_m015_2.jpg","detail_m015_3.jpg","detail_m015_4.jpg"],"size_chart":"detail_m015_size_chart.jpg"}'::jsonb, true)
ON CONFLICT (id) DO UPDATE SET
  item_code = EXCLUDED.item_code, name = EXCLUDED.name, category = EXCLUDED.category,
  gsm = EXCLUDED.gsm, subtitle = EXCLUDED.subtitle, base_price_rmb = EXCLUDED.base_price_rmb,
  unit_weight_g = EXCLUDED.unit_weight_g, moq = EXCLUDED.moq, factory = EXCLUDED.factory,
  sizes = EXCLUDED.sizes, images = EXCLUDED.images, sample_pack = EXCLUDED.sample_pack;

DELETE FROM product_colors WHERE (product_id, variant, name_en) IN (
  ('9W00ZC1-AG40','adult','White'),('9W00ZC1-AG40','adult','Yellow'),('9W00ZC1-AG40','adult','Red'),
  ('9W00ZC1-AG40','adult','Black'),('9W00ZC1-AG40','adult','Navy'),('9W00ZC1-AG40','adult','Heather Grey'),
  ('9W00ZC1-AG40','adult','Royal Blue'),('9W00ZC1-AG40','adult','Ink Blue'),('9W00ZC1-AG40','adult','Charcoal'),
  ('9W00ZC1-AG40','adult','Light Pink'),('9W00ZC1-AG40','adult','Mustard'),('9W00ZC1-AG40','adult','Amber Yellow'),
  ('9W00ZC1-AG40','adult','Papaya'),('9W00ZC1-AG40','adult','Matcha Green'),('9W00ZC1-AG40','adult','Dusty Blue'),
  ('9W00ZC1-AG40','adult','Sage Green'),('9W00ZC1-AG40','adult','Grape Purple'),('9W00ZC1-AG40','adult','Olive Green'),
  ('9W00ZC1-AG40','adult','Burgundy'),('9W00ZC1-AG40','adult','Burnt Orange'),('9W00ZC1-AG40','adult','Milk Tea'),
  ('9W00ZC1-AG40','adult','Rust Brown'),
  ('M061-ADULT','adult','Brown'),('M061-ADULT','adult','BV Green'),('M061-ADULT','adult','Camel'),
  ('M061-ADULT','adult','Charcoal'),('M061-ADULT','adult','Emerald Green'),('M061-ADULT','adult','Light Khaki'),
  ('M061-ADULT','adult','Light Pink'),('M061-ADULT','adult','Milky Green'),('M061-ADULT','adult','Tiffany Blue'),
  ('M061-ADULT','adult','Periwinkle'),('M061-ADULT','adult','White'),('M061-ADULT','adult','Black'),
  ('M061-ADULT','adult','Navy'),
  ('M061-KIDS','kids','Apricot'),('M061-KIDS','kids','Army Green'),('M061-KIDS','kids','Black'),
  ('M061-KIDS','kids','Burgundy'),('M061-KIDS','kids','Klein Blue'),('M061-KIDS','kids','Navy'),
  ('M061-KIDS','kids','Red'),('M061-KIDS','kids','Sakura Pink'),('M061-KIDS','kids','Sky Blue'),
  ('M061-KIDS','kids','White'),('M061-KIDS','kids','Yellow'),
  ('89000','adult','Black'),('89000','adult','Rose Pink'),('89000','adult','Coral Orange'),
  ('89000','adult','Sky Blue'),('89000','adult','Indigo Blue'),('89000','adult','Forest Green'),
  ('89000','adult','Plum Purple'),('89000','adult','Olive'),('89000','adult','Light Grey'),
  ('89000','adult','Charcoal'),('89000','adult','Sand'),('89000','adult','Cream'),
  ('M015','adult','White'),('M015','adult','Black'),('M015','adult','Heather Grey'),('M015','adult','Wine'),
  ('M015','adult','Milk Blue'),('M015','adult','Apricot'),('M015','adult','Red'),('M015','adult','Teal Green'),
  ('M015','adult','Lotus Root Pink'),('M015','adult','Tiffany Blue'),('M015','adult','Hazy Blue'),
  ('M015','adult','Orange'),('M015','adult','Ink Blue'),('M015','adult','Qingshan Blue')
);

INSERT INTO product_colors (product_id, name_en, name_zh, hex, variant, sort_order) VALUES
-- 9W00ZC1-AG40 (22)
('9W00ZC1-AG40','White','白色','#FFFFFF','adult',1),
('9W00ZC1-AG40','Yellow','黃色','#F7D716','adult',2),
('9W00ZC1-AG40','Red','紅色','#C0282C','adult',3),
('9W00ZC1-AG40','Black','黑色','#111111','adult',4),
('9W00ZC1-AG40','Navy','藏青色','#1F2A44','adult',5),
('9W00ZC1-AG40','Heather Grey','麻灰色','#B5B1AC','adult',6),
('9W00ZC1-AG40','Royal Blue','寶藍色','#2448A8','adult',7),
('9W00ZC1-AG40','Ink Blue','水墨色','#20303E','adult',8),
('9W00ZC1-AG40','Charcoal','暗夜灰','#3A3A3C','adult',9),
('9W00ZC1-AG40','Light Pink','淺粉色','#F2C6CE','adult',10),
('9W00ZC1-AG40','Mustard','姜黃色','#D69A2D','adult',11),
('9W00ZC1-AG40','Amber Yellow','琥珀黃','#E8A33D','adult',12),
('9W00ZC1-AG40','Papaya','木瓜橙','#F0703C','adult',13),
('9W00ZC1-AG40','Matcha Green','抺茶綠','#7C9A5A','adult',14),
('9W00ZC1-AG40','Dusty Blue','霧霾藍','#7C9DBE','adult',15),
('9W00ZC1-AG40','Sage Green','青石綠','#8FA98F','adult',16),
('9W00ZC1-AG40','Grape Purple','葡萄紫','#6A4C93','adult',17),
('9W00ZC1-AG40','Olive Green','橄欖綠','#6B6B2F','adult',18),
('9W00ZC1-AG40','Burgundy','胭脂紅','#722F37','adult',19),
('9W00ZC1-AG40','Burnt Orange','琥珀光橘','#C0562A','adult',20),
('9W00ZC1-AG40','Milk Tea','奶茶色','#CBB49A','adult',21),
('9W00ZC1-AG40','Rust Brown','燒磚咖','#8A4B32','adult',22),
-- M061 adult (13)
('M061-ADULT','Brown','棕色','#8B5E3C','adult',1),
('M061-ADULT','BV Green','BV綠','#5D7A66','adult',2),
('M061-ADULT','Camel','驼色','#C19A6B','adult',3),
('M061-ADULT','Charcoal','碳灰色','#4A4E54','adult',4),
('M061-ADULT','Emerald Green','可可托海绿','#2E6E5C','adult',5),
('M061-ADULT','Light Khaki','浅卡其色','#C3B091','adult',6),
('M061-ADULT','Light Pink','浅粉色','#F2C6CE','adult',7),
('M061-ADULT','Milky Green','奶绿色','#B7C9A3','adult',8),
('M061-ADULT','Tiffany Blue','蒂芙尼蓝色','#81D8D0','adult',9),
('M061-ADULT','Periwinkle','长春花蓝','#8FA3D6','adult',10),
('M061-ADULT','White','白色','#FFFFFF','adult',11),
('M061-ADULT','Black','黑色','#111111','adult',12),
('M061-ADULT','Navy','藏青色','#1F2A44','adult',13),
-- M061 kids (11)
('M061-KIDS','Apricot','杏色','#F2C49B','kids',1),
('M061-KIDS','Army Green','军绿色','#6B6B3A','kids',2),
('M061-KIDS','Black','黑色','#111111','kids',3),
('M061-KIDS','Burgundy','酒红色','#722F37','kids',4),
('M061-KIDS','Klein Blue','克莱因蓝','#002FA7','kids',5),
('M061-KIDS','Navy','藏青色','#1F2A44','kids',6),
('M061-KIDS','Red','大红色','#C0282C','kids',7),
('M061-KIDS','Sakura Pink','樱花粉','#F7CAD0','kids',8),
('M061-KIDS','Sky Blue','天蓝色','#87CEEB','kids',9),
('M061-KIDS','White','白色','#FFFFFF','kids',10),
('M061-KIDS','Yellow','黄色','#F7D716','kids',11),
-- 89000 (12)
('89000','Black','黑色','#111111','adult',1),
('89000','Rose Pink','玫紅色','#E0447C','adult',2),
('89000','Coral Orange','橘橙色','#F26B4A','adult',3),
('89000','Sky Blue','淺藍色','#9BC4E0','adult',4),
('89000','Indigo Blue','暗藍色','#2E4B7A','adult',5),
('89000','Forest Green','深綠色','#2C5A3C','adult',6),
('89000','Plum Purple','暗紫色','#5C3A5E','adult',7),
('89000','Olive','灰綠色','#7C7C50','adult',8),
('89000','Light Grey','淺灰色','#D3D3D3','adult',9),
('89000','Charcoal','深灰色','#4A4E54','adult',10),
('89000','Sand','沙色','#D8C3A5','adult',11),
('89000','Cream','杏色','#F5EBDC','adult',12),
-- M015 (14)
('M015','White','白色','#FFFFFF','adult',1),
('M015','Black','黑色','#111111','adult',2),
('M015','Heather Grey','花灰色','#B5B1AC','adult',3),
('M015','Wine','酒紅色','#6E2C39','adult',4),
('M015','Milk Blue','奶藍色','#B7CDE0','adult',5),
('M015','Apricot','杏色','#F2C49B','adult',6),
('M015','Red','紅色','#C0282C','adult',7),
('M015','Teal Green','青石綠','#3E7C7B','adult',8),
('M015','Lotus Root Pink','藕粉色','#E8C4C4','adult',9),
('M015','Tiffany Blue','蒂芙尼藍','#81D8D0','adult',10),
('M015','Hazy Blue','霧霾藍','#7C9DBE','adult',11),
('M015','Orange','橙色','#F28C28','adult',12),
('M015','Ink Blue','水墨藍','#20303E','adult',13),
('M015','Qingshan Blue','晴山藍','#6E8FAF','adult',14);

INSERT INTO crafting_addons (code, name_en, name_zh, placement_en, placement_zh, price_rmb, moq, active) VALUES
('CR-01','Bulk Screen Print — Front Large 31×38 / 42×52 cm','絲印 — 前幅大面積 31×38 / 42×52 cm','Front Large','前幅大',9.60,31,true),
('CR-02','Screen Print — Front Left Chest 10×10 cm','絲印 — 前左胸 10×10 cm','Front Left Chest','前左胸',7.20,31,true),
('CR-03','Screen Print — Back Large 31×38 / 42×52 cm','絲印 — 後幅大面積 31×38 / 42×52 cm','Back Large','後幅大',9.60,31,true),
('CR-04','Screen Print — Sleeve 8×8 cm','絲印 — 袖章 8×8 cm','Sleeve','袖章',6.00,31,true),
('CR-05','Screen Print — Back Neck Label 7×7 cm','絲印 — 後領嘜 7×7 cm','Back Neck Label','後領嘜',4.80,31,true),
('CR-10','Precision Flat Embroidery — Front Left Chest 8×8 cm','精密平板繡 — 前左胸 8×8 cm','Front Left Chest Embroidery','前左胸繡',18.00,10,true),
('CR-11','Precision Flat Embroidery — Sleeve Badge/Text 6×6 cm','精密平板繡 — 袖章/文字 6×6 cm','Sleeve Embroidery','袖章繡',14.40,10,true),
('CR-13A','Glow-in-the-Dark Print — Front or Back 30×35 cm','夜光印 — 前/後 30×35 cm','Front or Back Glow','前/後夜光',18.00,31,true),
('CR-13B','Rainbow Reflective Print — Front or Back 30×35 cm','彩虹反光印 — 前/後 30×35 cm','Front or Back Reflective','前/後反光',18.00,31,true),
('CR-13C','Holographic Laser Foil — Front or Back 30×35 cm','鐳射幻彩燙畫 — 前/後 30×35 cm','Front or Back Holographic','前/後鐳射',18.00,31,true),
('CR-16','Custom Frosted Zip Bag + Hangtag Packaging','定制磨砂拉鏈袋+掛牌包裝','Packaging','包裝',1.80,31,true)
ON CONFLICT (code) DO UPDATE SET
  name_en = EXCLUDED.name_en, name_zh = EXCLUDED.name_zh,
  placement_en = EXCLUDED.placement_en, placement_zh = EXCLUDED.placement_zh,
  price_rmb = EXCLUDED.price_rmb, moq = EXCLUDED.moq, active = EXCLUDED.active;
