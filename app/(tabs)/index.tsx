import { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  Dimensions,
  useWindowDimensions,
  Modal,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  Menu,
  X,
  ShoppingBag,
  User,
  ChevronDown,
  ChevronRight,
  Truck,
  Shield,
  Sparkles,
  Globe,
  CreditCard,
  Landmark,
  Smartphone,
} from 'lucide-react-native';
import { colors, spacing, borderRadius } from '@/constants/theme';
import { COUNTRIES, countryByCode } from '@/lib/types';
import { useStore } from '@/context/store';
import { useCatalog } from '@/lib/useCatalog';
import { useImageExists } from '@/hooks/useImageExists';
import { modelImagePath } from '@/lib/images';
import { formatLocal } from '@/lib/pricing';

const { width } = Dimensions.get('window');

const DRAWER_LINKS = [
  { label: 'Home', route: '/(tabs)' },
  { label: 'T-Shirts', route: '/(tabs)/products' },
  { label: 'Sweatshirts', route: '/(tabs)/products' },
  { label: 'Hoodies', route: '/(tabs)/products' },
  { label: 'Founder Story & About Us', route: '/(tabs)/about' },
  { label: 'Track Order', route: '/(tabs)/track' },
];

const SPORTSWEAR_LINK = { label: 'Sportswear & Uniforms', route: '/corporate-uniform' };

export default function HomeScreen() {
  const router = useRouter();
  const { width: winW } = useWindowDimensions();
  const isMobile = winW < 768;
  const { country, setCountry, totalPcs, fx } = useStore();
  const { products, loading } = useCatalog();
  const [showPromo, setShowPromo] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [countryOpen, setCountryOpen] = useState(false);
  const [catOpen, setCatOpen] = useState(false);

  const cc = countryByCode(country);
  const seenModels = new Set<string>();
  const featured = products
    .map((p) => ({
      ...p,
      modelSrc: modelImagePath(p),
    }))
    .filter((p) => {
      if (p.modelSrc === null) return false;
      if (seenModels.has(p.modelSrc)) return false;
      seenModels.add(p.modelSrc);
      return true;
    });
  const modelExists = useImageExists(featured.map((p) => p.modelSrc!));
  const visibleFeatured = featured.filter((p) => modelExists[p.modelSrc!] !== false).slice(0, 4);

  return (
    <View style={styles.container}>
      {/* Announcement Bar */}
      {showPromo && (
        <View style={styles.promoBar}>
          <Text style={styles.promoText}>
            Factory-Direct Custom Sportswear & Heavyweight Blank Apparel — Door-to-Door Air Shipping Included
          </Text>
          <TouchableOpacity onPress={() => setShowPromo(false)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <X size={16} color={colors.white} />
          </TouchableOpacity>
        </View>
      )}

      {/* Main Bar */}
      <View style={styles.mainBar}>
        <View style={styles.brandWrap}>
          <Image
            source={{ uri: '/images/softgear-logo.png' }}
            style={styles.brandLogo}
            resizeMode="contain"
          />
        </View>
        <View style={styles.mainBarRight}>
          <TouchableOpacity style={styles.countryBtn} onPress={() => setCountryOpen(true)}>
            <View style={styles.countryBtnInner}>
              <Text style={styles.deliverLabel}>Deliver to</Text>
              <View style={styles.countryBtnRow}>
                <Globe size={12} color={colors.gray600} />
                <Text style={styles.countryCode}>{cc.code}</Text>
                <ChevronDown size={12} color={colors.gray600} />
              </View>
            </View>
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconBtn}>
            <User size={22} color={colors.gray800} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconBtn} onPress={() => router.push('/checkout')}>
            <ShoppingBag size={22} color={colors.gray800} />
            {totalPcs > 0 && (
              <Text style={styles.badge}>{totalPcs}</Text>
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* Secondary Row */}
      <TouchableOpacity style={styles.catRow} onPress={() => setDrawerOpen(true)}>
        <Menu size={18} color={colors.gray800} />
        <Text style={styles.catRowText}>All categories</Text>
      </TouchableOpacity>

      {/* Country Modal */}
      <Modal visible={countryOpen} transparent animationType="slide" onRequestClose={() => setCountryOpen(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Deliver to</Text>
              <TouchableOpacity onPress={() => setCountryOpen(false)}>
                <X size={20} color={colors.gray700} />
              </TouchableOpacity>
            </View>
            {COUNTRIES.map((c) => (
              <TouchableOpacity
                key={c.code}
                style={[styles.countryRow, country === c.code && styles.countryRowActive]}
                onPress={() => {
                  setCountry(c.code);
                  setCountryOpen(false);
                }}
              >
                <Text style={styles.countryFlag}>{c.flag}</Text>
                <Text style={styles.countryName}>{c.name}</Text>
                <Text style={styles.countryMode}>{c.currency} · {countryByCode(c.code).currency in fx.rates && fx.rates[cc.currency]?.mode}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </Modal>

      {/* Drawer */}
      <Modal visible={drawerOpen} transparent animationType="fade" onRequestClose={() => setDrawerOpen(false)}>
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setDrawerOpen(false)}>
          <View style={styles.drawer}>
            <Text style={styles.drawerTitle}>All categories</Text>
            {DRAWER_LINKS.slice(0, -2).map((l) => (
              <TouchableOpacity
                key={l.label}
                style={styles.drawerItem}
                onPress={() => {
                  setDrawerOpen(false);
                  router.push(l.route as never);
                }}
              >
                <Text style={styles.drawerItemText}>{l.label}</Text>
                <ChevronRight size={16} color={colors.gray400} />
              </TouchableOpacity>
            ))}
            <TouchableOpacity
              style={styles.drawerItem}
              onPress={() => {
                setDrawerOpen(false);
                router.push(SPORTSWEAR_LINK.route as never);
              }}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.drawerItemText}>{SPORTSWEAR_LINK.label}</Text>
                <Text style={styles.drawerItemSub}>
                  Custom jerseys, team sportswear & group uniforms · all-over sublimation printing
                </Text>
              </View>
              <ChevronRight size={16} color={colors.gray400} />
            </TouchableOpacity>
            {DRAWER_LINKS.slice(-2).map((l) => (
              <TouchableOpacity
                key={l.label}
                style={styles.drawerItem}
                onPress={() => {
                  setDrawerOpen(false);
                  router.push(l.route as never);
                }}
              >
                <Text style={styles.drawerItemText}>{l.label}</Text>
                <ChevronRight size={16} color={colors.gray400} />
              </TouchableOpacity>
            ))}
            <TouchableOpacity
              style={styles.drawerAdmin}
              onPress={() => {
                setDrawerOpen(false);
                router.push('/admin');
              }}
            >
              <Text style={styles.drawerAdminText}>Admin Panel</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      <ScrollView showsVerticalScrollIndicator={false} bounces={false}>
        {/* Hero */}
        <View style={styles.hero}>
          <Text style={styles.heroKicker}>B2B Custom Apparel · MOQ 31 pcs</Text>
          <Text style={styles.heroTitle}>Heavyweight cotton & custom teamwear, made to order.</Text>
          <Text style={styles.heroSub}>
            Bulk blank tees, sweatshirts & custom screen printing — door-to-door air shipping with all taxes & duties included to AU, US, NZ & more.
          </Text>
          <TouchableOpacity style={styles.heroCta} onPress={() => router.push('/(tabs)/products')}>
            <Text style={styles.heroCtaText}>Browse Catalog</Text>
            <ChevronRight size={16} color={colors.white} />
          </TouchableOpacity>
        </View>

        {/* Trust Bar */}
        <View style={styles.trustBar}>
          <View style={styles.trustItem}>
            <Truck size={18} color={colors.primary} />
            <Text style={styles.trustText}>Door-to-Door Air, Tax & Duty Included</Text>
          </View>
          <View style={styles.trustItem}>
            <Shield size={18} color={colors.primary} />
            <Text style={styles.trustText}>100% Cotton</Text>
          </View>
          <View style={styles.trustItem}>
            <Sparkles size={18} color={colors.primary} />
            <Text style={styles.trustText}>Free 2D Designer</Text>
          </View>
        </View>

        {/* Featured Products */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={{ flex: 1 }} />
            <TouchableOpacity onPress={() => router.push('/(tabs)/products')}>
              <Text style={styles.sectionLink}>See all</Text>
            </TouchableOpacity>
          </View>
          {loading && <Text style={styles.loadingText}>Loading catalog…</Text>}
          <View style={[styles.grid, isMobile && styles.gridMobile]}>
            {visibleFeatured.map((p) => (
              <TouchableOpacity
                key={p.id}
                style={[styles.card, isMobile && styles.cardMobile]}
                activeOpacity={0.85}
                onPress={() => router.push(`/product/${p.id}`)}
              >
                <View style={styles.cardImgWrap}>
                  <Image source={{ uri: p.modelSrc! }} style={styles.cardImg} resizeMode="contain" />
                </View>
                <View style={styles.cardInfo}>
                  <Text style={styles.cardName} numberOfLines={2}>{p.name}</Text>
                  <Text style={styles.cardPrice}>
                    {formatLocal(p.base_price_rmb * fx.crafting_buffer, fx, cc.currency, cc.symbol)}
                    <Text style={styles.cardPriceUnit}> /pc</Text>
                  </Text>
                  <Text style={styles.cardMoq}>MOQ {p.moq} pcs</Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Why Softgear */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Why churches & schools choose Softgear</Text>
          {[
            ['Direct-from-factory pricing', 'No middlemen. We buy directly from our own trusted production partners in RMB and pass the savings on.'],
            ['True landed-cost pricing', 'See the real delivered price in your currency before you order — FX buffer, freight, and duties built in.'],
            ['Built-in English 2D designer', 'Upload artwork, add text, and preview your print directly on the garment — no design software needed.'],
            ['One-click factory ordering', 'Your order is auto-converted into a clean Chinese factory sheet, so nothing gets lost in translation.'],
          ].map(([t, d]) => (
            <View key={t} style={styles.whyRow}>
              <Text style={styles.whyTitle}>{t}</Text>
              <Text style={styles.whyDesc}>{d}</Text>
            </View>
          ))}
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerBrand}>Softgear</Text>
          <Text style={styles.footerTagline}>Bulk Custom Apparel · www.softgear.pro</Text>

          <View style={styles.footerSection}>
            <Text style={styles.footerSectionTitle}>Contact</Text>
            <Text style={styles.footerText}>M019, Unit A, 11/F, Wah Lik Industrial Centre,</Text>
            <Text style={styles.footerText}>459-469 Castle Peak Road, Tsuen Wan, NT, Hong Kong</Text>
            <Text style={styles.footerText}>Office: 852-21875361 · WhatsApp: 852-53033741</Text>
            <Text style={styles.footerText}>louischan@softgear.pro · louisckchan@gmail.com</Text>
          </View>

          <View style={styles.footerSection}>
            <Text style={styles.footerSectionTitle}>Legal & Banking</Text>
            <Text style={styles.footerText}>Softgear BR#: 41546302</Text>
            <Text style={styles.footerText}>Design Copyright Legal Advisor: 陳俊華律師事務所 C.W. Chan & Co.</Text>
            <Text style={styles.footerText}>Our Business Banker: OCBC Bank (Hong Kong) Limited 華僑銀行</Text>
          </View>

          <View style={styles.footerSection}>
            <Text style={styles.footerSectionTitle}>We Accept</Text>
            <View style={styles.payRow}>
              <View style={styles.payBadge}>
                <Text style={[styles.payBadgeText, { color: '#1A1F71' }]}>VISA</Text>
              </View>
              <View style={styles.payBadge}>
                <View style={styles.mcMark}>
                  <View style={[styles.mcCircle, { backgroundColor: '#EB001B' }]} />
                  <View style={[styles.mcCircle, styles.mcCircleRight, { backgroundColor: '#F79E1B' }]} />
                </View>
                <Text style={styles.payBadgeTextSmall}>Mastercard</Text>
              </View>
              <View style={styles.payBadge}>
                <CreditCard size={14} color={colors.gray700} />
                <Text style={styles.payBadgeTextSmall}>Credit Cards</Text>
              </View>
              <View style={styles.payBadge}>
                <Landmark size={14} color={colors.gray700} />
                <Text style={styles.payBadgeTextSmall}>Bank Transfer · Airwallex</Text>
              </View>
              <View style={styles.payBadge}>
                <Smartphone size={14} color={colors.gray700} />
                <Text style={styles.payBadgeTextSmall}>FPS 轉數快</Text>
              </View>
            </View>
          </View>

          <Text style={styles.footerCopy}>© 2026 Softgear. All rights reserved.</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  promoBar: {
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xs + 2,
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
  },
  promoText: { color: colors.white, fontSize: 12, fontWeight: '600', flex: 1, textAlign: 'center' },
  mainBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    backgroundColor: colors.white,
  },
  brandWrap: { alignItems: 'flex-start' },
  brandLogo: { width: 118, height: 24 },
  mainBarRight: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  countryBtn: {
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 3,
    borderRadius: borderRadius.sm + 2,
    backgroundColor: colors.gray100,
  },
  countryBtnInner: { alignItems: 'flex-start', gap: 0 },
  deliverLabel: { fontSize: 9, fontWeight: '600', color: colors.gray500, letterSpacing: 0.3 },
  countryBtnRow: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  countryCode: { fontSize: 13, fontWeight: '800', color: colors.gray900 },
  iconBtn: { position: 'relative', padding: 2 },
  badge: {
    position: 'absolute',
    top: -4,
    right: -6,
    color: colors.primary,
    fontSize: 12,
    fontWeight: '800',
  },
  catRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.gray100,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray200,
  },
  catRowText: { fontSize: 14, fontWeight: '600', color: colors.gray800 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  modalSheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    padding: spacing.lg,
    maxHeight: '70%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  modalTitle: { fontSize: 17, fontWeight: '700', color: colors.gray900 },
  countryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray100,
  },
  countryRowActive: { backgroundColor: colors.primaryLight },
  countryFlag: { fontSize: 22 },
  countryName: { flex: 1, fontSize: 15, fontWeight: '600', color: colors.gray800 },
  countryMode: { fontSize: 12, color: colors.gray500 },
  drawer: {
    position: 'absolute',
    top: 0,
    left: 0,
    bottom: 0,
    width: 280,
    backgroundColor: colors.white,
    paddingTop: spacing.xl,
    paddingHorizontal: spacing.md,
  },
  drawerTitle: { fontSize: 18, fontWeight: '800', color: colors.gray900, marginBottom: spacing.md },
  drawerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray100,
  },
  drawerItemText: { fontSize: 15, color: colors.gray800, fontWeight: '500' },
  drawerItemSub: { fontSize: 11, color: colors.gray500, lineHeight: 15, marginTop: 2, flexWrap: 'wrap' },
  drawerAdmin: {
    marginTop: spacing.lg,
    paddingVertical: spacing.sm + 4,
    borderRadius: borderRadius.md,
    backgroundColor: colors.gray100,
    alignItems: 'center',
  },
  drawerAdminText: { fontSize: 13, fontWeight: '600', color: colors.gray600 },
  hero: {
    backgroundColor: colors.secondary,
    padding: spacing.xl,
    paddingTop: spacing.xl + spacing.sm,
  },
  heroKicker: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: spacing.sm,
  },
  heroTitle: { color: colors.white, fontSize: 28, fontWeight: '800', lineHeight: 34 },
  heroSub: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 14,
    marginTop: spacing.sm,
    lineHeight: 21,
    marginBottom: spacing.lg,
  },
  heroCta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    backgroundColor: colors.primary,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.round,
  },
  heroCtaText: { color: colors.white, fontSize: 15, fontWeight: '700' },
  trustBar: {
    flexDirection: 'row',
    backgroundColor: colors.white,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray200,
  },
  trustItem: { flex: 1, alignItems: 'center', gap: 4 },
  trustText: { fontSize: 11, fontWeight: '600', color: colors.gray700, textAlign: 'center' },
  section: {
    backgroundColor: colors.white,
    marginTop: spacing.sm,
    padding: spacing.md,
  },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: colors.gray900 },
  sectionLink: { fontSize: 13, color: colors.primary, fontWeight: '600' },
  loadingText: { marginTop: spacing.md, color: colors.gray500, fontSize: 13 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm + 2, marginTop: spacing.sm },
  gridMobile: { justifyContent: 'center', alignSelf: 'stretch' },
  card: { width: (width - spacing.md * 2 - (spacing.sm + 2)) / 2, backgroundColor: colors.cardBg, borderRadius: borderRadius.md, overflow: 'hidden', borderWidth: 1, borderColor: colors.gray200 },
  cardMobile: { flexGrow: 1, flexBasis: '30%', minWidth: 150, maxWidth: '47%' },
  cardImgWrap: { position: 'relative' },
  cardImg: { width: '100%', height: 250, backgroundColor: colors.gray50 },
  cardInfo: { padding: spacing.sm + 2, gap: 2 },
  cardName: { fontSize: 13, fontWeight: '600', color: colors.gray800, lineHeight: 18 },
  cardPrice: { fontSize: 15, fontWeight: '800', color: colors.primary },
  cardPriceUnit: { fontSize: 11, fontWeight: '500', color: colors.gray500 },
  cardMoq: { fontSize: 11, color: colors.gray500 },
  whyRow: { marginBottom: spacing.md, gap: 2 },
  whyTitle: { fontSize: 14, fontWeight: '700', color: colors.gray800 },
  whyDesc: { fontSize: 13, color: colors.gray600, lineHeight: 19 },
  footer: { alignItems: 'center', paddingVertical: spacing.xl, gap: 2, backgroundColor: colors.gray900, paddingHorizontal: spacing.md },
  footerBrand: { fontSize: 17, fontWeight: '800', color: colors.white },
  footerTagline: { fontSize: 12, color: colors.gray300, marginTop: 2, marginBottom: spacing.sm },
  footerSection: { alignItems: 'center', gap: 2, marginTop: spacing.sm, maxWidth: 420 },
  footerSectionTitle: { fontSize: 11, fontWeight: '800', color: colors.white, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 4 },
  footerText: { fontSize: 12, color: colors.gray300, lineHeight: 18, textAlign: 'center' },
  payRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: spacing.sm, marginTop: spacing.xs },
  payBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.white,
    borderRadius: borderRadius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 5,
  },
  payBadgeText: { fontSize: 12, fontWeight: '900', fontStyle: 'italic', letterSpacing: 0.5 },
  payBadgeTextSmall: { fontSize: 10, fontWeight: '700', color: colors.gray800 },
  mcMark: { flexDirection: 'row', alignItems: 'center' },
  mcCircle: { width: 12, height: 12, borderRadius: 6 },
  mcCircleRight: { marginLeft: -5 },
  footerCopy: { fontSize: 11, color: colors.gray400, marginTop: spacing.md },
});
