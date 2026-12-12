import { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  ChevronLeft,
  Trash2,
  CreditCard,
  Truck,
  Package,
  Info,
  Check,
} from 'lucide-react-native';
import { colors, spacing, borderRadius } from '@/constants/theme';
import { useStore } from '@/context/store';
import { useCatalog } from '@/lib/useCatalog';
import { rmbToLocal, formatLocal, calcFreight, FREIGHT_DISCLAIMER } from '@/lib/pricing';
import { countryByCode, COUNTRIES } from '@/lib/types';
import { supabase } from '@/lib/supabase';

export default function CheckoutScreen() {
  const router = useRouter();
  const store = useStore();
  const { fx, refresh } = useCatalog();
  const [email, setEmail] = useState('');
  const [org, setOrg] = useState('');
  const [placing, setPlacing] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [orderNumber, setOrderNumber] = useState<string | null>(null);

  const cc = countryByCode(store.country);

  const totals = useMemo(() => {
    const totalPcs = store.lines.reduce((s, l) => s + l.qty, 0);
    const subtotalRmb = store.lines.reduce((s, l) => s + l.qty * l.unitPriceRmb, 0);
    const totalWeightG = store.lines.reduce((s, l) => s + l.qty * l.unitWeightG, 0);
    const freight = calcFreight(store.country, totalWeightG, fx, totalPcs > 0 ? totalWeightG / totalPcs : 0);
    const freightRmb = freight?.tier === 'bulk-ddp' ? freight.costRmb : 0;
    const grandRmb = subtotalRmb + freightRmb;
    const totalLocal = rmbToLocal(grandRmb, fx, cc.currency);
    return { totalPcs, subtotalRmb, totalWeightG, freight, freightRmb, grandRmb, totalLocal };
  }, [store.lines, store.country, fx, cc.currency]);

  const placeOrder = async () => {
    if (store.lines.length === 0 || !email.includes('@')) {
      setOrderError('Please add items and enter a valid email.');
      return;
    }
    setPlacing(true);
    setOrderError(null);
    try {
      const num = `SG-${Date.now().toString(36).toUpperCase()}`;
      const { error: err } = await supabase
        .from('orders')
        .insert({
          order_number: num,
          email,
          org_name: org,
          country_code: store.country,
          currency: cc.currency,
          items: store.lines.map((l) => ({
            productId: l.productId,
            productName: l.productName,
            colorEn: l.colorEn,
            colorZh: l.colorZh,
            size: l.size,
            qty: l.qty,
          })),
          addons: store.lines.flatMap((l) => l.addons.map((a) => ({ ...a }))),
          designs: store.lines.filter((l) => l.design).map((l) => l.design),
          subtotal_rmb: totals.grandRmb,
          total_local: totals.totalLocal,
          freight: totals.freight
            ? {
                route: totals.freight.route.label,
                label: totals.freight.route.label,
                total_kg: totals.freight.totalKg,
                cost_rmb: totals.freight.costRmb,
              }
            : null,
          status: 'Artwork Confirmed',
        });
      if (err) throw err;
      setOrderNumber(num);
      store.clear();
      refresh();
    } catch (e) {
      setOrderError(e instanceof Error ? e.message : 'Failed to place order. Please try again.');
    } finally {
      setPlacing(false);
    }
  };

  if (orderNumber) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Order Confirmed</Text>
        </View>
        <View style={styles.successWrap}>
          <View style={styles.successIcon}>
            <Check size={32} color={colors.white} />
          </View>
          <Text style={styles.successTitle}>Thank you!</Text>
          <Text style={styles.successOrder}>Order {orderNumber}</Text>
          <Text style={styles.successText}>
            We have received your bulk order. Our team will confirm artwork and production details
            by email within 1 business day.
          </Text>
          <TouchableOpacity style={styles.trackBtn} onPress={() => router.push('/(tabs)/track')}>
            <Text style={styles.trackBtnText}>Track this order</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <ChevronLeft size={22} color={colors.gray800} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Checkout</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} bounces={false}>
        {store.lines.length === 0 ? (
          <View style={styles.emptyWrap}>
            <Package size={40} color={colors.gray400} />
            <Text style={styles.emptyText}>Your cart is empty.</Text>
            <TouchableOpacity style={styles.emptyBtn} onPress={() => router.push('/(tabs)/products')}>
              <Text style={styles.emptyBtnText}>Browse Catalog</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Your Items ({totals.totalPcs} pcs)</Text>
              {store.lines.map((l, i) => (
                <View key={i} style={styles.lineRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.lineName} numberOfLines={2}>
                      {l.productName} — {l.colorEn}
                    </Text>
                    <Text style={styles.lineMeta}>
                      {l.qty} pcs · {l.size} · {l.unitWeightG}g/pc
                      {l.design ? ' · custom design attached' : ''}
                    </Text>
                    {l.addons.length > 0 && (
                      <Text style={styles.lineAddons}>
                        + {l.addons.map((a) => `${a.nameEn} ×${a.qty}`).join(', ')}
                      </Text>
                    )}
                  </View>
                  <Text style={styles.linePrice}>{formatLocal(l.qty * l.unitPriceRmb, fx, cc.currency, cc.symbol)}</Text>
                  <TouchableOpacity onPress={() => store.removeLine(i)}>
                    <Trash2 size={18} color={colors.error} />
                  </TouchableOpacity>
                </View>
              ))}
            </View>

            <View style={styles.section}>
              <View style={styles.sectionHeaderRow}>
                <Info size={18} color={colors.secondary} />
                <Text style={styles.sectionTitle}>Delivery Country</Text>
              </View>
              <View style={styles.countryWrap}>
                {COUNTRIES.map((c) => (
                  <TouchableOpacity
                    key={c.code}
                    style={[styles.countryChip, store.country === c.code && styles.countryChipActive]}
                    onPress={() => store.setCountry(c.code)}
                  >
                    <Text style={styles.countryFlag}>{c.flag}</Text>
                    <Text style={[styles.countryText, store.country === c.code && styles.countryTextActive]}>
                      {c.code}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.section}>
              <View style={styles.sectionHeaderRow}>
                <Truck size={18} color={colors.secondary} />
                <Text style={styles.sectionTitle}>Freight Quote</Text>
              </View>
              {totals.freight ? (
                <>
                  <Text style={styles.freightLabel}>{totals.freight.route.label}</Text>
                  <Text style={styles.freightValue}>
                    {totals.freight.totalKg.toFixed(2)} kg (incl. {Math.round(fx.weight_buffer * 100)}% weight buffer)
                  </Text>
                  {totals.freight.tier === 'bulk-ddp' && (
                    <Text style={[styles.freightValue, { fontWeight: '700', color: colors.success, marginTop: spacing.xs }]}>
                      {formatLocal(totals.freightRmb, fx, cc.currency, cc.symbol)} — bulk Door-to-Door Air Shipping, all taxes & duties included
                    </Text>
                  )}
                  {totals.freight.tier === 'small-parcel' && (
                    <Text style={[styles.freightValue, { marginTop: spacing.xs }]}>
                      Under {totals.freight.route.min_kg} kg — {fx.small_parcel.label} applies. Add ~
                      {totals.freight.shortfallPcs} more pcs to reach the {totals.freight.route.min_kg} kg bulk
                      Door-to-Door Air Shipping tier (all taxes & duties included).
                    </Text>
                  )}
                  {totals.freight.tier === 'optional' && (
                    <Text style={[styles.freightValue, { marginTop: spacing.xs }]}>
                      Optional route — our team will confirm the best rate for {cc.name} by email.
                    </Text>
                  )}
                </>
              ) : (
                <Text style={styles.hint}>Select a delivery country to calculate freight.</Text>
              )}
              <Text style={styles.disclaimer}>{FREIGHT_DISCLAIMER}</Text>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Contact</Text>
              <TextInput
                style={styles.input}
                placeholder="Email address"
                placeholderTextColor={colors.gray500}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />
              <TextInput
                style={[styles.input, { marginTop: spacing.sm }]}
                placeholder="Church / organization name (optional)"
                placeholderTextColor={colors.gray500}
                value={org}
                onChangeText={setOrg}
              />
            </View>

            <View style={styles.summarySection}>
              <View style={styles.sumRow}>
                <Text style={styles.sumLabel}>Goods subtotal</Text>
                <Text style={styles.sumValue}>{formatLocal(totals.subtotalRmb, fx, cc.currency, cc.symbol)}</Text>
              </View>
              <View style={styles.sumRow}>
                <Text style={styles.sumLabel}>Freight</Text>
                <Text style={styles.sumValue}>
                  {totals.freight?.tier === 'bulk-ddp'
                    ? formatLocal(totals.freightRmb, fx, cc.currency, cc.symbol)
                    : '—'}
                </Text>
              </View>
              <View style={styles.sumDivider} />
              <View style={styles.sumRow}>
                <Text style={styles.sumTotalLabel}>Total</Text>
                <Text style={styles.sumTotalValue}>{formatLocal(totals.grandRmb, fx, cc.currency, cc.symbol)}</Text>
              </View>
            </View>

            {orderError && <Text style={styles.errorText}>{orderError}</Text>}

            <TouchableOpacity
              style={[styles.payBtn, placing && styles.ctaDisabled]}
              onPress={placeOrder}
              disabled={placing}
            >
              <CreditCard size={20} color={colors.white} />
              <Text style={styles.payBtnText}>
                {placing ? 'Placing order…' : `Place Order · ${formatLocal(totals.grandRmb, fx, cc.currency, cc.symbol)}`}
              </Text>
            </TouchableOpacity>
            <Text style={styles.payNote}>
              Payment link sent by email after artwork confirmation. Pay securely by card (Stripe/Airwallex).
            </Text>
          </>
        )}
        <View style={{ height: spacing.xl }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray200,
  },
  backBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 17, fontWeight: '700', color: colors.gray900 },
  header: { paddingTop: spacing.xl, paddingBottom: spacing.md, backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.gray200, paddingHorizontal: spacing.md },
  successWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl, gap: spacing.md },
  successIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.success,
    alignItems: 'center',
    justifyContent: 'center',
  },
  successTitle: { fontSize: 22, fontWeight: '800', color: colors.gray900 },
  successOrder: { fontSize: 16, fontWeight: '700', color: colors.primary },
  successText: { fontSize: 14, color: colors.gray600, textAlign: 'center', lineHeight: 21 },
  trackBtn: { backgroundColor: colors.secondary, paddingHorizontal: spacing.xl, paddingVertical: spacing.md, borderRadius: borderRadius.round },
  trackBtnText: { color: colors.white, fontWeight: '700' },
  emptyWrap: { alignItems: 'center', padding: spacing.xl, gap: spacing.sm },
  emptyText: { fontSize: 16, color: colors.gray600 },
  emptyBtn: { backgroundColor: colors.primary, paddingHorizontal: spacing.xl, paddingVertical: spacing.sm + 4, borderRadius: borderRadius.round },
  emptyBtnText: { color: colors.white, fontWeight: '700', fontSize: 14 },
  section: { backgroundColor: colors.white, padding: spacing.md, marginBottom: spacing.sm },
  sectionHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.md },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: colors.gray900 },
  lineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray100,
  },
  lineName: { fontSize: 14, fontWeight: '600', color: colors.gray800, lineHeight: 19 },
  lineMeta: { fontSize: 12, color: colors.gray500, marginTop: 2 },
  lineAddons: { fontSize: 11, color: colors.grace, marginTop: 2 },
  linePrice: { fontSize: 14, fontWeight: '700', color: colors.gray900 },
  countryWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  countryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.round,
    backgroundColor: colors.gray50,
    borderWidth: 1,
    borderColor: colors.gray300,
  },
  countryChipActive: { backgroundColor: colors.secondary, borderColor: colors.secondary },
  countryFlag: { fontSize: 14 },
  countryText: { fontSize: 13, fontWeight: '700', color: colors.gray700 },
  countryTextActive: { color: colors.white },
  freightLabel: { fontSize: 14, fontWeight: '700', color: colors.gray800 },
  freightValue: { fontSize: 13, color: colors.gray600, marginTop: 2 },
  disclaimer: { fontSize: 11, color: colors.gray500, fontStyle: 'italic', marginTop: spacing.sm, lineHeight: 16 },
  hint: { fontSize: 13, color: colors.gray500 },
  input: {
    borderWidth: 1,
    borderColor: colors.gray300,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
    fontSize: 15,
    color: colors.gray900,
    backgroundColor: colors.gray50,
  },
  summarySection: {
    backgroundColor: colors.white,
    margin: spacing.sm,
    padding: spacing.md,
    borderWidth: 2,
    borderColor: colors.secondary,
    borderRadius: borderRadius.lg,
  },
  sumRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.xs + 1 },
  sumLabel: { fontSize: 14, color: colors.gray600 },
  sumValue: { fontSize: 14, fontWeight: '600', color: colors.gray800 },
  sumDivider: { height: 1, backgroundColor: colors.gray200, marginVertical: spacing.sm },
  sumTotalLabel: { fontSize: 16, fontWeight: '700', color: colors.gray900 },
  sumTotalValue: { fontSize: 22, fontWeight: '800', color: colors.primary },
  errorText: { color: colors.error, fontSize: 13, paddingHorizontal: spacing.lg, marginBottom: spacing.sm },
  payBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.success,
    marginHorizontal: spacing.md,
    paddingVertical: spacing.md + 2,
    borderRadius: borderRadius.round,
  },
  payBtnText: { color: colors.white, fontSize: 15, fontWeight: '700' },
  payNote: {
    fontSize: 12,
    color: colors.gray500,
    textAlign: 'center',
    marginTop: spacing.md,
    paddingHorizontal: spacing.lg,
    lineHeight: 17,
  },
  ctaDisabled: { backgroundColor: colors.gray400 },
});
