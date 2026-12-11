export type SizeRow = { label: string; height: string };

export type ProductImages = {
  model: string;
  details: string[];
  size_chart: string;
};

export type ProductRow = {
  id: string;
  item_code: string;
  name: string;
  category: string;
  gsm: number;
  subtitle: string;
  base_price_rmb: number;
  unit_weight_g: number;
  moq: number;
  factory: string;
  sizes: SizeRow[];
  images: ProductImages;
  sample_pack: boolean;
  active: boolean;
};

export type ColorRow = {
  id: string;
  product_id: string;
  name_en: string;
  name_zh: string;
  hex: string;
  variant: string;
  sort_order: number;
};

export type AddonRow = {
  code: string;
  name_en: string;
  name_zh: string;
  placement_en: string;
  placement_zh: string;
  price_rmb: number;
  moq: number;
  active: boolean;
};

export type FxRate = { base: number; effective: number; mode: 'DDP' | 'DDU' };

export type FreightRoute = {
  label: string;
  rmb_per_kg: number;
  buffered: number;
  min_kg: number;
  tax_included?: boolean;
  optional?: boolean;
};

export type FxSettings = {
  id: string;
  fx_multiplier: number;
  crafting_buffer: number;
  weight_buffer: number;
  rates: Record<string, FxRate>;
  freight: Record<string, FreightRoute>;
  small_parcel: { code: string; label: string; note: string };
};

export type OrderItem = {
  productId: string;
  productName: string;
  colorEn: string;
  colorZh: string;
  size: string;
  qty: number;
};

export type OrderAddon = { code: string; nameEn: string; nameZh: string; qty: number };

export type DesignElement =
  | { type: 'image'; src: string; x: number; y: number; w: number; h: number; rotation: number }
  | {
      type: 'text';
      text: string;
      font: string;
      color: string;
      x: number;
      y: number;
      size: number;
      rotation: number;
      align: 'left' | 'center' | 'right';
    };

export type DesignSpec = {
  side: 'front' | 'back';
  garmentColor: string;
  elements: DesignElement[];
};

export type OrderRow = {
  id: string;
  order_number: string;
  email: string;
  org_name: string;
  country_code: string;
  currency: string;
  items: OrderItem[];
  addons: OrderAddon[];
  designs: DesignSpec[];
  subtotal_rmb: number;
  total_local: number;
  freight: {
    route: string;
    label: string;
    total_kg: number;
    cost_rmb: number;
  } | null;
  promo: string;
  notes: string;
  status: string;
  tracking_number: string;
  tracking_carrier: string;
  created_at: string;
};

export type OrderStatus =
  | 'Artwork Confirmed'
  | 'Bulk Production'
  | 'QC Passed'
  | 'In Transit'
  | 'Delivered';

export const ORDER_STATUSES: OrderStatus[] = [
  'Artwork Confirmed',
  'Bulk Production',
  'QC Passed',
  'In Transit',
  'Delivered',
];

export const COUNTRIES: {
  code: string;
  name: string;
  currency: string;
  symbol: string;
  flag: string;
}[] = [
  { code: 'AU', name: 'Australia', currency: 'AUD', symbol: 'A$', flag: '🇦🇺' },
  { code: 'US', name: 'United States', currency: 'USD', symbol: '$', flag: '🇺🇸' },
  { code: 'NZ', name: 'New Zealand', currency: 'NZD', symbol: 'NZ$', flag: '🇳🇿' },
  { code: 'SG', name: 'Singapore', currency: 'SGD', symbol: 'S$', flag: '🇸🇬' },
  { code: 'KR', name: 'South Korea', currency: 'KRW', symbol: '₩', flag: '🇰🇷' },
  { code: 'JP', name: 'Japan', currency: 'JPY', symbol: '¥', flag: '🇯🇵' },
];

export function countryByCode(code: string) {
  return COUNTRIES.find((c) => c.code === code) ?? COUNTRIES[0];
}
