import type { FxSettings, FreightRoute } from './types';

export const DEFAULT_FX: FxSettings = {
  id: 'default',
  fx_multiplier: 1.06,
  crafting_buffer: 1.2,
  weight_buffer: 0.15,
  rates: {
    USD: { base: 0.14, effective: 0.1484, mode: 'DDP' },
    AUD: { base: 0.215, effective: 0.2279, mode: 'DDP' },
    NZD: { base: 0.235, effective: 0.2491, mode: 'DDP' },
    SGD: { base: 0.19, effective: 0.2014, mode: 'DDU' },
    KRW: { base: 190, effective: 201.4, mode: 'DDU' },
    JPY: { base: 21.5, effective: 22.79, mode: 'DDU' },
  },
  freight: {
    AU: {
      label: 'All-Inclusive Air Freight to Australia (Tax & Duty Included)',
      rmb_per_kg: 43,
      buffered: 49.45,
      min_kg: 10,
      tax_included: true,
    },
    NZ: {
      label: 'All-Inclusive Air Freight to New Zealand (Tax & Duty Included)',
      rmb_per_kg: 57,
      buffered: 65.55,
      min_kg: 10,
      tax_included: true,
    },
    US: {
      label: 'All-Inclusive Air Freight to United States (Tax & Duty Included)',
      rmb_per_kg: 78,
      buffered: 89.7,
      min_kg: 10,
      tax_included: true,
    },
    'HK-QC': {
      label: 'Hong Kong Tin Shui Wai QC + Forward',
      rmb_per_kg: 0,
      buffered: 0,
      min_kg: 0,
      optional: true,
    },
    'SEA-SLOW': {
      label: 'Sea Freight 20–30+ days',
      rmb_per_kg: 0,
      buffered: 0,
      min_kg: 0,
      optional: true,
    },
  },
  small_parcel: {
    code: 'FR-SUB10-SF',
    label: 'SF Express / UPS Small Parcel (under 10 kg)',
    note: 'Editable in Admin',
  },
};

export function rmbToLocal(rmb: number, fx: FxSettings, currency: string): number {
  const rate = fx.rates[currency];
  if (!rate) return 0;
  return rmb * rate.effective;
}

export function formatLocal(rmb: number, fx: FxSettings, currency: string, symbol: string): string {
  const v = rmbToLocal(rmb, fx, currency);
  if (currency === 'KRW' || currency === 'JPY') return `${symbol}${Math.round(v)}`;
  return `${symbol}${v.toFixed(2)}`;
}

export function craftingPrice(bufferedRmb: number, fx: FxSettings, currency: string): number {
  return rmbToLocal(bufferedRmb, fx, currency);
}

export type FreightQuote = {
  route: FreightRoute;
  totalKg: number;
  costRmb: number;
  tier: 'bulk-ddp' | 'small-parcel' | 'optional';
  shortfallKg?: number;
  shortfallPcs?: number;
};

export function calcFreight(
  country: string,
  totalWeightG: number,
  fx: FxSettings,
  avgUnitWeightG: number,
  routeOverride?: string
): FreightQuote | null {
  const kg = (totalWeightG / 1000) * (1 + fx.weight_buffer);
  const routeKey = routeOverride ?? (country === 'SG' || country === 'KR' || country === 'JP' ? 'SEA-SLOW' : country);
  const route = fx.freight[routeKey];
  if (!route) return null;

  if (route.optional) {
    return { route, totalKg: kg, costRmb: 0, tier: 'optional' };
  }

  if (kg >= route.min_kg) {
    return { route, totalKg: kg, costRmb: kg * route.buffered, tier: 'bulk-ddp' };
  }

  const perPcKg = (avgUnitWeightG / 1000) * (1 + fx.weight_buffer);
  const shortfallPcs = perPcKg > 0 ? Math.ceil((route.min_kg - kg) / perPcKg) : 0;
  return {
    route: fx.freight[routeKey],
    totalKg: kg,
    costRmb: 0,
    tier: 'small-parcel',
    shortfallKg: route.min_kg - kg,
    shortfallPcs,
  };
}

export const FREIGHT_DISCLAIMER =
  'Estimated reference freight; final shipping confirmed by Shenzhen consolidation warehouse actual/volumetric weight.';
