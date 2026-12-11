import { useEffect, useState } from 'react';
import { supabase } from './supabase';
import type { ProductRow, ColorRow, AddonRow, FxSettings } from './types';
import { DEFAULT_FX } from './pricing';

export function useCatalog() {
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [colors, setColors] = useState<ColorRow[]>([]);
  const [addons, setAddons] = useState<AddonRow[]>([]);
  const [fx, setFx] = useState<FxSettings>(DEFAULT_FX);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const [p, c, a, f] = await Promise.all([
          supabase.from('products').select('*').eq('active', true).order('created_at'),
          supabase
            .from('product_colors')
            .select('*')
            .order('product_id')
            .order('sort_order'),
          supabase.from('crafting_addons').select('*').eq('active', true).order('code'),
          supabase.from('fx_settings').select('*').eq('id', 'default').maybeSingle(),
        ]);
        if (cancelled) return;
        if (p.error) throw p.error;
        if (c.error) throw c.error;
        if (a.error) throw a.error;
        if (f.error) throw f.error;
        setProducts((p.data ?? []) as ProductRow[]);
        setColors((c.data ?? []) as ColorRow[]);
        setAddons((a.data ?? []) as AddonRow[]);
        if (f.data) setFx({ ...DEFAULT_FX, ...f.data } as FxSettings);
        setError(null);
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Failed to load catalog');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    const channel = supabase
      .channel('catalog')
      .on('postgres_changes', { event: '*', schema: 'public' }, () => load())
      .subscribe();
    const id = setTimeout(load, 500);
    return () => {
      cancelled = true;
      clearTimeout(id);
      channel.unsubscribe();
    };
  }, []);

  const refresh = async () => {
    const [p, c, a, f] = await Promise.all([
      supabase.from('products').select('*').order('created_at'),
      supabase.from('product_colors').select('*').order('product_id').order('sort_order'),
      supabase.from('crafting_addons').select('*').order('code'),
      supabase.from('fx_settings').select('*').eq('id', 'default').maybeSingle(),
    ]);
    if (!p.error) setProducts((p.data ?? []) as ProductRow[]);
    if (!c.error) setColors((c.data ?? []) as ColorRow[]);
    if (!a.error) setAddons((a.data ?? []) as AddonRow[]);
    if (!f.error && f.data) setFx({ ...DEFAULT_FX, ...f.data } as FxSettings);
  };

  return { products, colors, addons, fx, loading, error, refresh };
}
