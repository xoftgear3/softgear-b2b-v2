import { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity } from 'react-native';
import { PackageSearch, Truck, Package, Check } from 'lucide-react-native';
import { colors, spacing, borderRadius } from '@/constants/theme';
import { supabase } from '@/lib/supabase';
import { ORDER_STATUSES, type OrderRow } from '@/lib/types';

export default function TrackOrderScreen() {
  const [query, setQuery] = useState('');
  const [result, setResult] = useState<OrderRow | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const lookup = async () => {
    const q = query.trim();
    if (!q) return;
    setLoading(true);
    setError(null);
    setResult(null);
    const { data, error: err } = await supabase
      .from('orders')
      .select('*')
      .or(`order_number.ilike.${q},tracking_number.ilike.${q}`)
      .maybeSingle();
    setLoading(false);
    if (err) {
      setError('Lookup failed. Please try again.');
      return;
    }
    if (!data) {
      setError('No order found with that number. Check your confirmation email.');
      return;
    }
    setResult(data as OrderRow);
  };

  const statusIdx = result ? ORDER_STATUSES.indexOf(result.status as never) : -1;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Track Order</Text>
        <Text style={styles.headerSub}>Enter your order number (SG-…) or tracking number</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <View style={styles.card}>
          <View style={styles.iconWrap}>
            <PackageSearch size={26} color={colors.secondary} />
          </View>
          <TextInput
            style={styles.input}
            placeholder="e.g. SG-ABC123 or SF/UPS tracking"
            placeholderTextColor={colors.gray500}
            value={query}
            onChangeText={setQuery}
            autoCapitalize="characters"
          />
          <TouchableOpacity
            style={[styles.trackBtn, !query.trim() && styles.trackBtnDisabled]}
            disabled={!query.trim() || loading}
            onPress={lookup}
          >
            <Text style={styles.trackBtnText}>{loading ? 'Searching…' : 'Track my order'}</Text>
          </TouchableOpacity>
          {error && <Text style={styles.errorText}>{error}</Text>}
        </View>

        {result && (
          <View style={styles.card}>
            <Text style={styles.orderTitle}>{result.order_number}</Text>
            <Text style={styles.orderSub}>
              {result.items.reduce((s, i) => s + i.qty, 0)} pcs · {result.country_code} · {result.currency}
            </Text>
            <Text style={styles.orderSub}>{result.freight?.label ?? 'Freight TBD'}</Text>
            {result.tracking_number ? (
              <Text style={styles.trackingLine}>
                {result.tracking_carrier || 'Carrier'} · {result.tracking_number}
              </Text>
            ) : (
              <Text style={styles.hint}>Tracking number will appear here once shipped.</Text>
            )}
            <View style={{ marginTop: spacing.md, gap: spacing.sm }}>
              {ORDER_STATUSES.map((s, i) => {
                const done = i <= statusIdx;
                return (
                  <View key={s} style={styles.statusRow}>
                    <View
                      style={[
                        styles.statusDot,
                        { backgroundColor: done ? colors.success : colors.gray300 },
                      ]}
                    >
                      {done && <Check size={12} color={colors.white} />}
                    </View>
                    <Text style={[styles.statusText, done && styles.statusTextDone]}>{s}</Text>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        <View style={styles.card}>
          <View style={styles.iconWrap}>
            <Truck size={26} color={colors.secondary} />
          </View>
          <Text style={styles.cardTitle}>Delivery times (Door-to-Door Air, ≥ 10kg)</Text>
          {[
            ['Australia', '7–12 business days'],
            ['New Zealand', '8–14 business days'],
            ['United States', '7–12 business days'],
            ['Singapore / Korea / Japan', 'Sea 20–30+ days, air on request'],
          ].map(([r, t]) => (
            <View key={r} style={styles.timeRow}>
              <Text style={styles.timeRegion}>{r}</Text>
              <Text style={styles.timeValue}>{t}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.lg,
    paddingBottom: spacing.sm,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray200,
  },
  headerTitle: { fontSize: 20, fontWeight: '700', color: colors.gray900 },
  headerSub: { fontSize: 12, color: colors.gray500, marginTop: 2 },
  scroll: { padding: spacing.md, gap: spacing.md },
  card: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.gray200,
  },
  iconWrap: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.gray50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: { fontSize: 16, fontWeight: '700', color: colors.gray900 },
  input: {
    width: '100%',
    borderWidth: 1,
    borderColor: colors.gray300,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
    fontSize: 15,
    color: colors.gray900,
    backgroundColor: colors.gray50,
    textAlign: 'center',
  },
  trackBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.sm + 6,
    borderRadius: borderRadius.round,
    width: '100%',
    alignItems: 'center',
  },
  trackBtnDisabled: { backgroundColor: colors.gray400 },
  trackBtnText: { color: colors.white, fontSize: 15, fontWeight: '700' },
  errorText: { color: colors.error, fontSize: 13, textAlign: 'center' },
  orderTitle: { fontSize: 18, fontWeight: '800', color: colors.gray900 },
  orderSub: { fontSize: 13, color: colors.gray600 },
  trackingLine: { fontSize: 13, fontWeight: '700', color: colors.success },
  hint: { fontSize: 12, color: colors.gray500, fontStyle: 'italic' },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  statusDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusText: { fontSize: 13, color: colors.gray500 },
  statusTextDone: { color: colors.gray900, fontWeight: '600' },
  timeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    paddingVertical: spacing.xs + 2,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray100,
  },
  timeRegion: { fontSize: 13, fontWeight: '600', color: colors.gray700 },
  timeValue: { fontSize: 13, color: colors.gray600 },
});
