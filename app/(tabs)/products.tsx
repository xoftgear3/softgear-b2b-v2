import { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { colors, spacing, borderRadius } from '@/constants/theme';
import { useStore } from '@/context/store';
import { useCatalog } from '@/lib/useCatalog';
import { useImageExists } from '@/hooks/useImageExists';
import { formatLocal } from '@/lib/pricing';
import { countryByCode } from '@/lib/types';

const { width } = Dimensions.get('window');
const cardWidth = (width - spacing.md * 3) / 2;

const CATEGORIES = ['All', 'T-Shirts', 'Sweatshirts', 'Hoodies', 'Polo Shirts'];

export default function ProductsScreen() {
  const router = useRouter();
  const { fx, country } = useStore();
  const { products, colors: allColors, loading, error } = useCatalog();
  const [cat, setCat] = useState('All');

  const cc = countryByCode(country);
  const filtered = useMemo(
    () => (cat === 'All' ? products : products.filter((p) => p.category === cat)),
    [cat, products]
  );
  const modelSrcs = filtered.map((p) => (p.images?.model ? `/images/${p.images.model}` : ''));
  const modelExists = useImageExists(modelSrcs);

  const colorCount = (pid: string) => allColors.filter((c) => c.product_id === pid).length;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Wholesale Catalog</Text>
        <Text style={styles.headerSub}>
          Factory-direct pricing in {cc.currency} · MOQ 31 pcs per style
        </Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.catScroll}
        contentContainerStyle={styles.catScrollContent}
      >
        {CATEGORIES.map((c) => (
          <TouchableOpacity
            key={c}
            style={[styles.catChip, cat === c && styles.catChipActive]}
            onPress={() => setCat(c)}
          >
            <Text style={[styles.catChipText, cat === c && styles.catChipTextActive]}>{c}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <ScrollView showsVerticalScrollIndicator={false} bounces={false}>
        {error && <Text style={styles.errorText}>Error loading catalog: {error}</Text>}
        {loading && !error && <Text style={styles.loadingText}>Loading catalog…</Text>}
        <View style={styles.grid}>
          {filtered.map((p) => (
            <TouchableOpacity
              key={p.id}
              style={styles.card}
              activeOpacity={0.85}
              onPress={() => router.push(`/product/${p.id}`)}
            >
              <View style={styles.cardImgWrap}>
                {p.images?.model && modelExists[`/images/${p.images.model}`] ? (
                  <Image
                    source={{ uri: `/images/${p.images.model}` }}
                    style={styles.cardImg}
                    resizeMode="contain"
                  />
                ) : (
                  <View style={[styles.cardImg, styles.cardImgPlaceholder]} />
                )}
              </View>
              <View style={styles.cardInfo}>
                <Text style={styles.cardName} numberOfLines={2}>{p.name}</Text>
                <Text style={styles.cardPrice}>
                  {formatLocal(p.base_price_rmb * fx.crafting_buffer, fx, cc.currency, cc.symbol)}
                  <Text style={styles.cardPriceUnit}> /pc</Text>
                </Text>
                <Text style={styles.cardMeta}>
                  MOQ {p.moq} · {colorCount(p.id)} colors · {p.unit_weight_g}g
                </Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>
        <View style={{ height: spacing.xl }} />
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
  catScroll: { flexGrow: 0, marginTop: spacing.sm, backgroundColor: colors.background },
  catScrollContent: { paddingHorizontal: spacing.md, gap: spacing.sm },
  catChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.round,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.gray300,
  },
  catChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  catChipText: { fontSize: 13, fontWeight: '600', color: colors.gray700 },
  catChipTextActive: { color: colors.white },
  errorText: { color: colors.error, fontSize: 13, padding: spacing.md },
  loadingText: { color: colors.gray500, fontSize: 13, padding: spacing.md },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: spacing.md,
    gap: spacing.md,
    paddingTop: spacing.sm,
  },
  card: {
    width: cardWidth,
    backgroundColor: colors.white,
    borderRadius: borderRadius.md,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.gray200,
  },
  cardImgWrap: { position: 'relative' },
  cardImg: { width: '100%', height: cardWidth * 1.5, backgroundColor: colors.gray50 },
  cardImgPlaceholder: { backgroundColor: colors.gray100 },
  cardInfo: { padding: spacing.sm + 2, gap: 2 },
  cardName: { fontSize: 13, fontWeight: '600', color: colors.gray800, lineHeight: 18 },
  cardPrice: { fontSize: 15, fontWeight: '800', color: colors.primary },
  cardPriceUnit: { fontSize: 11, fontWeight: '500', color: colors.gray500 },
  cardMeta: { fontSize: 11, color: colors.gray500 },
});
