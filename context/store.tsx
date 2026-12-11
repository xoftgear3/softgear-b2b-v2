import {
  createContext,
  useContext,
  useMemo,
  useState,
  useEffect,
  type ReactNode,
} from 'react';
import type { OrderAddon, DesignSpec, FxSettings, OrderItem } from '@/lib/types';
import { DEFAULT_FX } from '@/lib/pricing';

export type CartLine = {
  productId: string;
  productName: string;
  itemCode: string;
  colorEn: string;
  colorZh: string;
  size: string;
  qty: number;
  unitPriceRmb: number;
  addons: OrderAddon[];
  design: DesignSpec | null;
  unitWeightG: number;
};

type StoreContextValue = {
  lines: CartLine[];
  country: string;
  setCountry: (c: string) => void;
  addLine: (line: CartLine) => void;
  removeLine: (index: number) => void;
  clear: () => void;
  totalPcs: number;
  subtotalRmb: number;
  fx: FxSettings;
  setFx: (fx: FxSettings) => void;
  pendingDesign: DesignSpec | null;
  setPendingDesign: (d: DesignSpec | null) => void;
};

const StoreContext = createContext<StoreContextValue | null>(null);

const STORAGE_KEY = 'softgear.store.v2';

export function StoreProvider({ children, initialFx }: { children: ReactNode; initialFx?: FxSettings }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [country, setCountryState] = useState('AU');
  const [fx, setFx] = useState<FxSettings>(initialFx ?? DEFAULT_FX);
  const [pendingDesign, setPendingDesign] = useState<DesignSpec | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.lines)) setLines(parsed.lines);
        if (typeof parsed.country === 'string') setCountryState(parsed.country);
      }
    } catch {
      // corrupted storage ignored
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ lines, country }));
    } catch {
      // storage unavailable
    }
  }, [lines, country]);

  const value = useMemo<StoreContextValue>(
    () => ({
      lines,
      country,
      setCountry: setCountryState,
      addLine: (line) => {
        setLines((prev) => {
          const key = (l: CartLine) =>
            `${l.productId}|${l.colorEn}|${l.size}|${JSON.stringify(l.addons)}`;
          const idx = prev.findIndex((l) => key(l) === key(line));
          if (idx >= 0) {
            const next = [...prev];
            next[idx] = { ...next[idx], qty: next[idx].qty + line.qty };
            return next;
          }
          return [...prev, line];
        });
      },
      removeLine: (index) => setLines((prev) => prev.filter((_, i) => i !== index)),
      clear: () => setLines([]),
      totalPcs: lines.reduce((s, l) => s + l.qty, 0),
      subtotalRmb: lines.reduce(
        (s, l) => s + l.qty * l.unitPriceRmb + l.addons.reduce((a, ad) => a + ad.qty * 0, 0),
        0
      ),
      fx,
      setFx,
      pendingDesign,
      setPendingDesign,
    }),
    [lines, country, fx, initialFx]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}

export type { OrderItem };
