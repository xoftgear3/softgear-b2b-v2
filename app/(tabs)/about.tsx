import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Church, HeartHandshake, Tag, ShieldCheck } from 'lucide-react-native';
import { colors, spacing, borderRadius } from '@/constants/theme';
import { useRouter } from 'expo-router';

export default function AboutScreen() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Founder Story & About Us</Text>
        <Text style={styles.headerSub}>Why Softgear exists</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} bounces={false}>
        <View style={styles.section}>
          <Text style={styles.brandTitle}>Softgear — softgear.pro</Text>
          <Text style={styles.bodyText}>
            Softgear supplies bulk custom apparel to churches, schools, and organizations across
            Australia, the USA, New Zealand, Singapore, South Korea, and Japan. We buy directly
            from trusted factories in RMB, publish honest landed-cost pricing in your currency,
            and handle freight, customs, and delivery door-to-door.
          </Text>
        </View>

        <View style={styles.storyCard}>
          <View style={styles.storyIcon}>
            <Church size={24} color={colors.secondary} />
          </View>
          <Text style={styles.storyTitle}>The Founder's Story</Text>
          <Text style={styles.bodyText}>
            Our founder grew up serving in church and youth ministry, where he learned that the
            things we make with our hands — a warm hoodie, a printed tee for the youth group —
            can carry real comfort and belonging. Softgear began as a way to serve those same
            communities with quality they could afford.
          </Text>
          <Text style={styles.bodyText}>
            Every order, from 31-piece youth camp runs to 3,000-piece school uniforms, is handled
            with the same care: honest pricing, real cotton, and clear communication from artwork
            to doorstep.
          </Text>
        </View>

        <View style={styles.discountCard}>
          <View style={styles.discountHeader}>
            <Tag size={20} color={colors.white} />
            <Text style={styles.discountTitle}>Lutheran & Christian Fellowship Sale</Text>
          </View>
          <Text style={styles.discountText}>
            Lutheran Church members and groups receive 30% off bulk orders. Use code{' '}
            <Text style={{ fontWeight: '800' }}>CHURCH20</Text> at the product page for an
            additional 20% off — ministry families and mission teams both qualify.
          </Text>
          <TouchableOpacity style={styles.discountBtn} onPress={() => router.push('/(tabs)/products')}>
            <Text style={styles.discountBtnText}>Start a group order</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>What we believe</Text>
          {[
            'Direct-from-factory pricing with no hidden middlemen.',
            'True landed-cost pricing: FX buffer, freight, and duties shown before you order.',
            'Free built-in 2D designer so anyone can preview their print.',
            'One-click Chinese factory sheets so nothing is lost in translation.',
          ].map((item) => (
            <View key={item} style={styles.beliefRow}>
              <Text style={styles.bullet}>·</Text>
              <Text style={styles.beliefText}>{item}</Text>
            </View>
          ))}
        </View>

        <View style={styles.section}>
          <View style={styles.privacyHeader}>
            <ShieldCheck size={18} color={colors.success} />
            <Text style={styles.sectionTitle}>How we handle your artwork</Text>
          </View>
          <Text style={styles.bodyText}>
            Designs uploaded through our 2D designer are used solely to produce your order. They
            are never shared, reused, or resold — and are deleted after production is complete.
          </Text>
        </View>

        <View style={styles.ctaSection}>
          <HeartHandshake size={28} color={colors.white} />
          <Text style={styles.ctaTitle}>Thank you for being here</Text>
          <Text style={styles.ctaDesc}>
            Whether you are dressing a youth group or a whole school, we are honored to serve you.
          </Text>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerBrand}>Softgear</Text>
          <Text style={styles.footerLine}>Bulk Custom Apparel · softgear.pro</Text>
          <Text style={styles.footerLine}>HK BR No.: [To Be Updated]</Text>
          <Text style={styles.footerLine}>[Hong Kong Registered Address]</Text>
          <Text style={styles.footerLegal}>Supported by Hong Kong Legal Counsel</Text>
          <Text style={styles.footerContact}>WhatsApp: +852 5303 3741</Text>
          <Text style={styles.footerContact}>louischan@softgear.pro</Text>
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
  section: { backgroundColor: colors.white, padding: spacing.md, marginTop: spacing.sm },
  brandTitle: { fontSize: 19, fontWeight: '800', color: colors.secondary, marginBottom: spacing.sm },
  storyCard: {
    backgroundColor: colors.graceLight,
    margin: spacing.sm,
    marginTop: spacing.sm + 4,
    padding: spacing.lg,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: 'rgba(107, 78, 113, 0.2)',
  },
  storyIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  storyTitle: { fontSize: 17, fontWeight: '700', color: colors.graceDark, marginBottom: spacing.sm },
  bodyText: { fontSize: 14, color: colors.gray700, lineHeight: 22, marginBottom: spacing.sm },
  discountCard: {
    backgroundColor: colors.secondary,
    margin: spacing.sm,
    padding: spacing.lg,
    borderRadius: borderRadius.lg,
  },
  discountHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm },
  discountTitle: { fontSize: 17, fontWeight: '700', color: colors.white },
  discountText: { fontSize: 14, color: 'rgba(255,255,255,0.88)', lineHeight: 21, marginBottom: spacing.md },
  discountBtn: {
    backgroundColor: colors.white,
    paddingVertical: spacing.sm + 4,
    borderRadius: borderRadius.round,
    alignItems: 'center',
  },
  discountBtnText: { color: colors.secondary, fontWeight: '700', fontSize: 14 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: colors.gray900, marginBottom: spacing.md },
  beliefRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm, paddingVertical: spacing.xs + 2 },
  bullet: { fontSize: 16, color: colors.primary, fontWeight: '800' },
  beliefText: { flex: 1, fontSize: 14, color: colors.gray700, lineHeight: 20 },
  privacyHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm },
  ctaSection: {
    margin: spacing.sm,
    marginTop: spacing.sm + 4,
    backgroundColor: colors.grace,
    borderRadius: borderRadius.lg,
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.sm,
  },
  ctaTitle: { fontSize: 18, fontWeight: '700', color: colors.white },
  ctaDesc: { fontSize: 13, color: 'rgba(255,255,255,0.85)', textAlign: 'center', lineHeight: 19 },
  footer: { alignItems: 'center', paddingVertical: spacing.lg, gap: 2, backgroundColor: colors.white },
  footerBrand: { fontSize: 15, fontWeight: '800', color: colors.gray800 },
  footerLine: { fontSize: 12, color: colors.gray600 },
  footerLegal: { fontSize: 10, color: colors.gray400, marginTop: spacing.xs, fontStyle: 'italic' },
  footerContact: { fontSize: 12, color: colors.primary, fontWeight: '600' },
});
