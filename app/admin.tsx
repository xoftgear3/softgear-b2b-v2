import { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Lock, Package, ClipboardCopy, Truck, Settings, RefreshCw } from 'lucide-react-native';
import { colors, spacing, borderRadius } from '@/constants/theme';
import { supabase } from '@/lib/supabase';
import { ORDER_STATUSES, type OrderRow, type FxSettings, type ProductRow } from '@/lib/types';
import { DEFAULT_FX } from '@/lib/pricing';

const PIN = '8888';

type Tab = 'catalog' | 'orders' | 'fx' | 'shipments';

export default function AdminScreen() {
  const router = useRouter();
  const [unlocked, setUnlocked] = useState(false);
  const [pin, setPin] = useState('');
  const [tab, setTab] = useState<Tab>('orders');
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [fx, setFx] = useState<FxSettings>(DEFAULT_FX);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!unlocked) return;
    loadAll();
  }, [unlocked]);

  const loadAll = async () => {
    setLoading(true);
    const [o, p, f] = await Promise.all([
      supabase.from('orders').select('*').order('created_at', { ascending: false }),
      supabase.from('products').select('*').order('created_at'),
      supabase.from('fx_settings').select('*').eq('id', 'default').maybeSingle(),
    ]);
    if (!o.error) setOrders((o.data ?? []) as OrderRow[]);
    if (!p.error) setProducts((p.data ?? []) as ProductRow[]);
    if (!f.error && f.data) setFx({ ...DEFAULT_FX, ...f.data });
    setLoading(false);
  };

  if (!unlocked) {
    return (
      <View style={styles.lockWrap}>
        <View style={styles.lockIcon}>
          <Lock size={28} color={colors.white} />
        </View>
        <Text style={styles.lockTitle}>Admin Panel</Text>
        <TextInput
          style={styles.pinInput}
          placeholder="Enter PIN"
          placeholderTextColor={colors.gray500}
          value={pin}
          onChangeText={setPin}
          keyboardType="number-pad"
          secureTextEntry
        />
        <TouchableOpacity
          style={[styles.unlockBtn, pin !== PIN && styles.ctaDisabled]}
          onPress={() => pin === PIN && setUnlocked(true)}
          disabled={pin !== PIN}
        >
          <Text style={styles.unlockBtnText}>Unlock</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backLink}>Back to store</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const copyFactoryOrder = (order: OrderRow) => {
    const lines = order.items.map((i) => `${i.productName} (${i.productId}) — ${i.colorEn}(${i.colorZh}) 尺碼 ${i.size} × ${i.qty}`).join('\n');
    const addonLines = order.addons.map((a) => `${a.nameZh} ×${a.qty}`).join('\n');
    const designs = order.designs.length > 0 ? '設計稿：見訂單附件效果圖' : '';
    const text = [
      `【Softgear 工廠落單明細】`,
      `訂單號: ${order.order_number}`,
      ``,
      `【產品明細】`,
      lines,
      ``,
      addonLines ? `【加工工藝】\n${addonLines}\n` : '',
      designs,
      ``,
      `【運輸】`,
      order.freight?.label ?? '待定',
      `總重量: ${order.freight?.total_kg?.toFixed(2) ?? '—'} kg`,
      ``,
      `【備註】`,
      order.notes || '—',
    ].join('\n');

    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text);
      Alert.alert('Copied', 'Factory order details copied in Chinese.');
    }
  };

  const updateOrder = async (id: string, patch: Partial<OrderRow>) => {
    await supabase.from('orders').update(patch).eq('id', id);
    loadAll();
  };

  const saveFx = async (patch: Partial<FxSettings>) => {
    const next = { ...fx, ...patch };
    setFx(next);
    await supabase
      .from('fx_settings')
      .update({
        fx_multiplier: next.fx_multiplier,
        crafting_buffer: next.crafting_buffer,
        weight_buffer: next.weight_buffer,
        rates: next.rates,
        freight: next.freight,
        small_parcel: next.small_parcel,
      })
      .eq('id', 'default');
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Admin Panel</Text>
        <TouchableOpacity onPress={loadAll}>
          <RefreshCw size={20} color={colors.gray700} />
        </TouchableOpacity>
      </View>

      <View style={styles.tabRow}>
        {(
          [
            ['orders', 'Orders', <ClipboardCopy key="o" size={16} color={tab === 'orders' ? colors.white : colors.gray700} />],
            ['catalog', 'Catalog', <Package key="c" size={16} color={tab === 'catalog' ? colors.white : colors.gray700} />],
            ['fx', 'FX & Freight', <Settings key="f" size={16} color={tab === 'fx' ? colors.white : colors.gray700} />],
            ['shipments', 'Shipments', <Truck key="s" size={16} color={tab === 'shipments' ? colors.white : colors.gray700} />],
          ] as const
        ).map(([k, label, icon]) => (
          <TouchableOpacity key={k} style={[styles.tabBtn, tab === k && styles.tabBtnActive]} onPress={() => setTab(k as Tab)}>
            {icon}
            <Text style={[styles.tabBtnText, tab === k && styles.tabBtnTextActive]}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {loading && <Text style={styles.loadingText}>Loading…</Text>}

        {tab === 'orders' && (
          <View style={{ gap: spacing.md }}>
            {orders.length === 0 && !loading && <Text style={styles.hint}>No orders yet.</Text>}
            {orders.map((o) => (
              <View key={o.id} style={styles.card}>
                <Text style={styles.cardTitle}>{o.order_number}</Text>
                <Text style={styles.cardSub}>
                  {o.email} · {o.org_name || '—'} · {o.country_code}
                </Text>
                <Text style={styles.cardSub}>
                  {o.items.reduce((s, i) => s + i.qty, 0)} pcs · {o.currency} {o.total_local?.toFixed?.(2)}
                </Text>
                <TouchableOpacity style={styles.copyBtn} onPress={() => copyFactoryOrder(o)}>
                  <ClipboardCopy size={16} color={colors.white} />
                  <Text style={styles.copyBtnText}>Copy Factory Order (一鍵複製中文工廠落單明細)</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}

        {tab === 'catalog' && (
          <View style={{ gap: spacing.sm }}>
            {products.map((p) => (
              <View key={p.id} style={styles.card}>
                <Text style={styles.cardTitle}>{p.item_code}</Text>
                <Text style={styles.cardSub}>{p.name}</Text>
                <Text style={styles.cardSub}>
                  {p.gsm} GSM · ¥{p.base_price_rmb} · {p.unit_weight_g}g · MOQ {p.moq} · {p.factory}
                </Text>
              </View>
            ))}
          </View>
        )}

        {tab === 'fx' && (
          <View style={{ gap: spacing.md }}>
            {Object.entries(fx.freight).map(([code, route]) => (
              <View key={code} style={styles.card}>
                <Text style={styles.cardTitle}>{route.label}</Text>
                <Text style={styles.cardSub}>{code} · ¥{route.rmb_per_kg}/kg → ¥{route.buffered}/kg buffered</Text>
              </View>
            ))}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Buffer Multipliers</Text>
              <Text style={styles.cardSub}>
                FX ×{fx.fx_multiplier} · Crafting ×{fx.crafting_buffer} · Weight +{Math.round(fx.weight_buffer * 100)}%
              </Text>
              <Text style={styles.hint}>Edit via database — updates propagate live to the storefront.</Text>
            </View>
          </View>
        )}

        {tab === 'shipments' && (
          <View style={{ gap: spacing.md }}>
            {orders.filter((o) => o.tracking_number).length === 0 && (
              <Text style={styles.hint}>No shipments in transit yet.</Text>
            )}
            {orders
              .filter((o) => o.tracking_number)
              .map((o) => (
                <View key={o.id} style={styles.card}>
                  <Text style={styles.cardTitle}>{o.order_number}</Text>
                  <Text style={styles.cardSub}>
                    {o.tracking_carrier} · {o.tracking_number}
                  </Text>
                  <Text style={styles.cardSub}>Status: {o.status}</Text>
                </View>
              ))}
            {orders.map((o) => (
              <View key={`status-${o.id}`} style={styles.card}>
                <Text style={styles.cardTitle}>{o.order_number}</Text>
                <View style={styles.statusRow}>
                  {ORDER_STATUSES.map((s) => (
                    <TouchableOpacity
                      key={s}
                      style={[styles.statusChip, o.status === s && styles.statusChipActive]}
                      onPress={() => updateOrder(o.id, { status: s })}
                    >
                      <Text style={[styles.statusChipText, o.status === s && styles.statusChipTextActive]}>{s}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <TextInput
                  style={styles.input}
                  placeholder="Tracking number"
                  placeholderTextColor={colors.gray500}
                  value={o.tracking_number}
                  onChangeText={(t) => setOrders((prev) => prev.map((x) => (x.id === o.id ? { ...x, tracking_number: t } : x)))}
                  onEndEditing={() => updateOrder(o.id, { tracking_number: o.tracking_number })}
                />
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  lockWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl, gap: spacing.md },
  lockIcon: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.secondary, alignItems: 'center', justifyContent: 'center' },
  lockTitle: { fontSize: 22, fontWeight: '800', color: colors.gray900 },
  pinInput: {
    borderWidth: 1,
    borderColor: colors.gray300,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    fontSize: 18,
    textAlign: 'center',
    width: 200,
    letterSpacing: 4,
  },
  unlockBtn: { backgroundColor: colors.primary, paddingHorizontal: spacing.xl, paddingVertical: spacing.md, borderRadius: borderRadius.round },
  unlockBtnText: { color: colors.white, fontWeight: '700', fontSize: 15 },
  backLink: { fontSize: 14, color: colors.primary, fontWeight: '600' },
  ctaDisabled: { backgroundColor: colors.gray400 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingTop: spacing.lg,
    paddingBottom: spacing.sm,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray200,
  },
  headerTitle: { fontSize: 20, fontWeight: '700', color: colors.gray900 },
  tabRow: { flexDirection: 'row', backgroundColor: colors.white, paddingHorizontal: spacing.sm, paddingVertical: spacing.sm, gap: spacing.xs, borderBottomWidth: 1, borderBottomColor: colors.gray200 },
  tabBtn: { flex: 1, alignItems: 'center', gap: 2, paddingVertical: spacing.xs, borderRadius: borderRadius.md, backgroundColor: colors.gray100 },
  tabBtnActive: { backgroundColor: colors.secondary },
  tabBtnText: { fontSize: 10, fontWeight: '600', color: colors.gray700 },
  tabBtnTextActive: { color: colors.white },
  scroll: { padding: spacing.md, gap: spacing.sm },
  loadingText: { color: colors.gray500, fontSize: 13 },
  hint: { color: colors.gray500, fontSize: 12, lineHeight: 17 },
  card: { backgroundColor: colors.white, borderRadius: borderRadius.md, padding: spacing.md, gap: 4, borderWidth: 1, borderColor: colors.gray200 },
  cardTitle: { fontSize: 15, fontWeight: '700', color: colors.gray900 },
  cardSub: { fontSize: 12, color: colors.gray600 },
  copyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.primary,
    paddingVertical: spacing.sm + 2,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.round,
    marginTop: spacing.sm,
  },
  copyBtnText: { color: colors.white, fontSize: 12, fontWeight: '700', flex: 1 },
  statusRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginVertical: spacing.sm },
  statusChip: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: borderRadius.round,
    backgroundColor: colors.gray100,
    borderWidth: 1,
    borderColor: colors.gray300,
  },
  statusChipActive: { backgroundColor: colors.success, borderColor: colors.success },
  statusChipText: { fontSize: 10, fontWeight: '600', color: colors.gray700 },
  statusChipTextActive: { color: colors.white },
  input: {
    borderWidth: 1,
    borderColor: colors.gray300,
    borderRadius: borderRadius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs + 2,
    fontSize: 13,
    color: colors.gray900,
    backgroundColor: colors.gray50,
  },
});
