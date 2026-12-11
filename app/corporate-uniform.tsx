import { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  Linking,
  Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  ChevronLeft,
  ChevronRight,
  Users,
  Sparkles,
  Palette,
  Tag,
  MessageCircle,
  Mail,
  X,
} from 'lucide-react-native';
import { colors, spacing, borderRadius } from '@/constants/theme';

const GALLERY = [
  'uniform-polo-front.jpg',
  'uniform-shirt-front-back.jpg',
  'uniform-tee-front.jpg',
  'uniform-tee-front-back.jpg',
  'uniform-jacket-front.jpg',
  'uniform-vest-front-back.jpg',
  'uniform-extra-1.jpg',
  'uniform-extra-2.jpg',
  'uniform-extra-3.jpg',
  'uniform-extra-4.jpg',
];

export default function CorporateUniformScreen() {
  const router = useRouter();
  const [hiddenFiles, setHiddenFiles] = useState<Record<string, boolean>>({});
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const { width: screenW, height: screenH } = Dimensions.get('window');

  const visibleGallery = GALLERY.filter((file) => !hiddenFiles[file]);

  useEffect(() => {
    if (lightboxIndex === null || visibleGallery.length === 0) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIndex(null);
      if (e.key === 'ArrowLeft') {
        setLightboxIndex((i) =>
          i === null ? null : (i - 1 + visibleGallery.length) % visibleGallery.length
        );
      }
      if (e.key === 'ArrowRight') {
        setLightboxIndex((i) => (i === null ? null : (i + 1) % visibleGallery.length));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxIndex, visibleGallery.length]);

  const closeLightbox = useCallback(() => setLightboxIndex(null), []);

  const handleHideBroken = useCallback((file: string) => {
    setHiddenFiles((prev) => ({ ...prev, [file]: true }));
  }, []);

  const handleWhatsApp = () => {
    const msg = encodeURIComponent('Hello Softgear, I would like a corporate uniform quote.');
    Linking.openURL(`https://wa.me/85253033741?text=${msg}`);
  };

  const activeFile =
    lightboxIndex !== null && visibleGallery.length > 0
      ? visibleGallery[lightboxIndex % visibleGallery.length]
      : null;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <ChevronLeft size={22} color={colors.gray800} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Corporate Uniform</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} bounces={false}>
        <View style={styles.intro}>
          <Text style={styles.title}>Custom corporate uniforms, made to order.</Text>
          <View style={styles.quoteTag}>
            <Tag size={14} color={colors.white} />
            <Text style={styles.quoteTagText}>Custom Quote by Quantity</Text>
          </View>
          <Text style={styles.subtitle}>
            Polos, shirts, tees, jackets, and vests for teams of any size. Fabrics, colors, and
            branding are specified with you directly — pricing scales with quantity and fabric
            choice.
          </Text>
        </View>

        {/* Gallery */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Uniform Mockups</Text>
          <View style={styles.galleryGrid}>
            {visibleGallery.map((file, idx) => (
              <TouchableOpacity
                key={file}
                style={styles.galleryCard}
                activeOpacity={0.85}
                onPress={() => setLightboxIndex(idx)}
              >
                <Image
                  source={{ uri: `/images/corporate-uniform/${file}` }}
                  style={styles.galleryImg}
                  resizeMode="cover"
                  onError={() => handleHideBroken(file)}
                />
              </TouchableOpacity>
            ))}
          </View>
          {visibleGallery.length === 0 && (
            <Text style={styles.hint}>
              Uniform photos coming soon — contact us for the latest mockups.
            </Text>
          )}
        </View>

        {/* Notes */}
        <View style={styles.section}>
          <View style={styles.noteHeader}>
            <Palette size={18} color={colors.secondary} />
            <Text style={styles.sectionTitle}>Color-coding by role or department</Text>
          </View>
          <Text style={styles.noteText}>
            Use color-coding to distinguish roles, ranks, or departments at a glance — for example,
            navy for supervisors, grey for floor staff, and accent-trimmed polos for front-of-house.
            We can map your org chart to a simple color system across the same garment cut, so the
            whole team looks unified while staying easy to identify.
          </Text>
        </View>

        <View style={styles.section}>
          <View style={styles.noteHeader}>
            <Sparkles size={18} color={colors.secondary} />
            <Text style={styles.sectionTitle}>Reflective print, done comfortably</Text>
          </View>
          <Text style={styles.noteText}>
            Instead of stiff sewn-on reflective strips, we can print reflective ink directly onto
            the fabric — left chest for a logo, or a vertical back print for visibility from
            behind. Printed reflection moves with the garment and stays comfortable on long shifts.
            Note: non-certified reflective print is for general visibility only — it is not a
            replacement for regulated high-visibility safety gear or certified workwear.
          </Text>
        </View>

        <View style={styles.section}>
          <View style={styles.noteHeader}>
            <Users size={18} color={colors.secondary} />
            <Text style={styles.sectionTitle}>Branding options that scale</Text>
          </View>
          <Text style={styles.noteText}>
            For company branding we offer screen printing, sublimation, and CVC (cotton-rich
            blended) fabric options. Screen printing suits bold logos on cotton; sublimation
            handles all-over color and patterns on performance fabrics; CVC blends give you the
            look of cotton with better shape retention for daily-wash uniforms. Mix all three
            across one order to fit each department's needs.
          </Text>
        </View>

        {/* CTA */}
        <View style={styles.ctaCard}>
          <Text style={styles.ctaTitle}>Request a quote</Text>
          <Text style={styles.ctaDesc}>
            Tell us your headcount, garment mix, and branding needs — we reply with a per-piece
            quote by quantity.
          </Text>
          <TouchableOpacity style={styles.ctaBtn} onPress={handleWhatsApp}>
            <MessageCircle size={18} color={colors.white} />
            <Text style={styles.ctaBtnText}>WhatsApp us</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.ctaBtn, styles.ctaBtnAlt]}
            onPress={() =>
              Linking.openURL('mailto:louischan@softgear.pro?subject=Corporate%20Uniform%20Quote')
            }
          >
            <Mail size={18} color={colors.secondary} />
            <Text style={[styles.ctaBtnText, { color: colors.secondary }]}>
              Email louischan@softgear.pro
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerBrand}>Softgear</Text>
          <Text style={styles.footerLine}>Corporate Uniforms · softgear.pro</Text>
          <Text style={styles.footerCopy}>© 2026 Softgear. All rights reserved.</Text>
        </View>
      </ScrollView>

      {/* Full-screen lightbox overlay */}
      {activeFile && (
        <View style={styles.lbBackdrop}>
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={closeLightbox}
          />
          <View style={styles.lbStage} pointerEvents="box-none">
            <Image
              source={{ uri: `/images/corporate-uniform/${activeFile}` }}
              style={{
                width: Math.max(240, screenW - spacing.lg * 2),
                height: Math.max(240, Math.min(screenH - 160, ((screenW - spacing.lg * 2) * 4) / 3)),
              }}
              resizeMode="contain"
            />
          </View>
          <TouchableOpacity style={styles.lbClose} onPress={closeLightbox}>
            <X size={24} color={colors.white} />
          </TouchableOpacity>
          {visibleGallery.length > 1 && (
            <>
              <TouchableOpacity
                style={[styles.lbNav, styles.lbNavLeft]}
                onPress={() =>
                  setLightboxIndex((i) =>
                    i === null ? null : (i - 1 + visibleGallery.length) % visibleGallery.length
                  )
                }
              >
                <ChevronLeft size={26} color={colors.white} />
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.lbNav, styles.lbNavRight]}
                onPress={() =>
                  setLightboxIndex((i) =>
                    i === null ? null : (i + 1) % visibleGallery.length
                  )
                }
              >
                <ChevronRight size={26} color={colors.white} />
              </TouchableOpacity>
            </>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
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
  headerTitle: { fontSize: 16, fontWeight: '700', color: colors.gray900 },
  intro: { backgroundColor: colors.white, padding: spacing.md, marginBottom: spacing.sm, gap: spacing.sm },
  title: { fontSize: 20, fontWeight: '800', color: colors.gray900, lineHeight: 26 },
  quoteTag: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    backgroundColor: colors.secondary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: borderRadius.round,
  },
  quoteTagText: { color: colors.white, fontSize: 12, fontWeight: '700' },
  subtitle: { fontSize: 14, color: colors.gray600, lineHeight: 21 },
  section: { backgroundColor: colors.white, padding: spacing.md, marginBottom: spacing.sm },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: colors.gray900 },
  hint: { fontSize: 12, color: colors.gray500, marginTop: spacing.sm },
  galleryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  galleryCard: { width: '47%' },
  galleryImg: {
    width: '100%',
    height: 170,
    borderRadius: borderRadius.md,
    backgroundColor: colors.gray100,
  },
  lbBackdrop: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 999,
    elevation: 999,
    backgroundColor: 'rgba(0,0,0,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  lbStage: { alignItems: 'center', justifyContent: 'center' },
  lbClose: { position: 'absolute', top: 44, right: spacing.lg, padding: spacing.sm, zIndex: 1001 },
  lbNav: {
    position: 'absolute',
    bottom: 40,
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1001,
  },
  lbNavLeft: { left: spacing.lg },
  lbNavRight: { right: spacing.lg },
  noteHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm },
  noteText: { fontSize: 14, color: colors.gray600, lineHeight: 21 },
  ctaCard: {
    margin: spacing.sm,
    backgroundColor: colors.primaryLight,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: 'rgba(230, 57, 70, 0.2)',
    gap: spacing.sm,
  },
  ctaTitle: { fontSize: 18, fontWeight: '800', color: colors.gray900 },
  ctaDesc: { fontSize: 13, color: colors.gray600, lineHeight: 19 },
  ctaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.primary,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.round,
  },
  ctaBtnAlt: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.secondary },
  ctaBtnText: { color: colors.white, fontWeight: '700', fontSize: 15 },
  footer: { alignItems: 'center', paddingVertical: spacing.lg, gap: 2, backgroundColor: colors.white },
  footerBrand: { fontSize: 15, fontWeight: '800', color: colors.gray800 },
  footerLine: { fontSize: 12, color: colors.gray600 },
  footerCopy: { fontSize: 11, color: colors.gray400, marginTop: spacing.xs },
});
