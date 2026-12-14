import { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  Modal,
  Alert,
  Dimensions,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ChevronLeft,
  Menu,
  ShoppingBag,
  Minus,
  Plus,
  Home,
  Layers,
  Ruler,
  Truck,
  Info,
  Tag,
  Check,
  X,
  Shirt,
} from 'lucide-react-native';
import { colors, spacing, borderRadius } from '@/constants/theme';
import { useStore } from '@/context/store';
import { useCatalog } from '@/lib/useCatalog';
import { useImageExists } from '@/hooks/useImageExists';
import { modelImagePath, detailImagePaths, sizeChartImagePath, colorThumbPath, colorMainPath, imageAspectRatio } from '@/lib/images';
import BulkDesignFlow from '@/components/BulkDesignFlow';
import { formatLocal, calcFreight, FREIGHT_DISCLAIMER } from '@/lib/pricing';
import { countryByCode, type ColorRow, type FreightRoute, type SizeRow } from '@/lib/types';

const { width: screenW } = Dimensions.get('window');
const HERO_W = screenW - spacing.sm * 2;
const HERO_H = Math.round((HERO_W * 4) / 3);
const IMG_PAD = spacing.sm; // tight 8px side padding for full-bleed brochure images
const IMG_W = screenW - IMG_PAD * 2;

function freightTitle(route: FreightRoute, countryName: string): string {
  if (route.tax_included) {
    return `All-Inclusive Air Freight to ${countryName} (Tax & Duty Included)`;
  }
  return route.label;
}

export default function ProductDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const store = useStore();
  const { products, colors: allColors, addons, fx, loading, error } = useCatalog();

  const product = products.find((p) => p.id === id);
  const family = useMemo(
    () => products.filter((p) => p.id === id || (id?.startsWith('M061') && p.id.startsWith('M061'))),
    [products, id]
  );

  const [activeProductId, setActiveProductId] = useState<string>(id ?? '');
  const activeProduct = family.find((p) => p.id === activeProductId) ?? product;
  const activeColors = allColors.filter((c) => c.product_id === activeProductId);
  const [activeColor, setActiveColor] = useState<ColorRow | undefined>(undefined);
  const color = activeColor && activeColors.find((c) => c.id === activeColor.id) ? activeColor : activeColors[0];

  const [qtyBySize, setQtyBySize] = useState<Record<string, number>>({});
  const [selectedAddons, setSelectedAddons] = useState<Record<string, boolean>>({});
  const [promoApplied, setPromoApplied] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetMode, setSheetMode] = useState<'cart' | 'order'>('cart');
  const [drawerMenuOpen, setDrawerMenuOpen] = useState(false);
  const [selectedImageKey, setSelectedImageKey] = useState<string>('model');
  const [designerOpen, setDesignerOpen] = useState(false);

  const isM061 = id?.startsWith('M061') ?? false;
  const designerAdultId = isM061 ? 'M061-ADULT' : activeProductId ?? '';
  const designerKidsId = isM061 ? 'M061-KIDS' : null;

  useEffect(() => {
    setSelectedImageKey('model');
  }, [activeProductId]);

  const modelSrc = activeProduct ? modelImagePath(activeProduct) : null;
  const colorThumbs = activeProduct ? activeColors.map((c) => colorThumbPath(activeProduct, c)) : [];
  const colorMains = activeProduct ? activeColors.map((c) => colorMainPath(activeProduct, c)) : [];
  const detailSrcs = activeProduct ? detailImagePaths(activeProduct) : [];
  const sizeChartSrc = activeProduct ? sizeChartImagePath(activeProduct) : null;
  const imageExists = useImageExists(
    useMemo(
      () => [modelSrc, ...colorThumbs, ...colorMains, ...detailSrcs, sizeChartSrc].filter((s): s is string => !!s),
      [modelSrc, colorThumbs.join('|'), colorMains.join('|'), detailSrcs.join('|'), sizeChartSrc]
    )
  );

  const thumbItems = useMemo(() => {
    if (!activeProduct) return [] as { key: string; thumb: string; full: string; color?: ColorRow }[];
    const items: { key: string; thumb: string; full: string; color?: ColorRow }[] = [];
    if (modelSrc && imageExists[modelSrc]) {
      items.push({ key: 'model', thumb: modelSrc, full: modelSrc });
    }
    activeColors.forEach((c, i) => {
      const t = colorThumbs[i];
      if (!t || !imageExists[t]) return;
      const m = colorMains[i];
      items.push({ key: c.id, thumb: t, full: m && imageExists[m] ? m : t, color: c });
    });
    return items;
  }, [activeProduct, activeColors, modelSrc, imageExists]);

  const activeImage =
    thumbItems.find((t) => t.key === selectedImageKey) ?? thumbItems[0] ?? null;

  if (!product || !activeProduct) {
    return (
      <View style={styles.center}>
        <Text style={styles.notFoundText}>{loading ? 'Loading…' : 'Product not found'}</Text>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backLink}>Go back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>Failed to load catalog: {error}</Text>
      </View>
    );
  }

  const cc = countryByCode(store.country);
  const sizes: SizeRow[] = activeProduct.sizes ?? [];
  const totalQty = Object.values(qtyBySize).reduce((s, v) => s + v, 0);

  const unitRmb = activeProduct.base_price_rmb * fx.crafting_buffer;
  const subtotalRmb = totalQty * unitRmb;
  const addonRmb = Object.entries(selectedAddons).reduce((s, [code, on]) => {
    const a = addons.find((ad) => ad.code === code);
    return s + (on && a ? a.price_rmb : 0);
  }, 0);
  const totalRmb = subtotalRmb + addonRmb;
  const totalWeightG = totalQty * activeProduct.unit_weight_g;
  const freight = calcFreight(store.country, totalWeightG, fx, activeProduct.unit_weight_g);

  const related = (() => {
    const seenNames = new Set<string>([activeProduct?.name ?? '']);
    const seenModels = new Set<string>(
      [activeProduct ? modelImagePath(activeProduct) : null].filter((s): s is string => !!s)
    );
    return products
      .filter((p) => {
        if (seenNames.has(p.name)) return false;
        seenNames.add(p.name);
        const m = modelImagePath(p);
        if (m && seenModels.has(m)) return false;
        if (m) seenModels.add(m);
        return true;
      })
      .slice(0, 3);
  })();

  const isM061Family = activeProduct.id.startsWith('M061');
  const moq = activeProduct.moq;
  const moqMet = totalQty >= moq;
  const eligibleAddons = addons.filter((a) => totalQty >= a.moq);
  const lockedAddons = addons.filter((a) => totalQty < a.moq);

  const setQty = (size: string, delta: number) => {
    setQtyBySize((prev) => {
      const next = Math.max(0, (prev[size] ?? 0) + delta);
      return { ...prev, [size]: next };
    });
  };

  const openSheet = (mode: 'cart' | 'order') => {
    setSheetMode(mode);
    setSheetOpen(true);
  };

  const confirmSheet = () => {
    if (totalQty === 0 || !moqMet) return;
    store.addLine({
      productId: activeProduct.id,
      productName: activeProduct.name,
      itemCode: activeProduct.item_code,
      colorEn: color?.name_en ?? '',
      colorZh: color?.name_zh ?? '',
      size: 'mixed',
      qty: totalQty,
      unitPriceRmb: unitRmb,
      addons: Object.entries(selectedAddons)
        .filter(([code, on]) => on && totalQty >= (addons.find((ad) => ad.code === code)?.moq ?? Infinity))
        .map(([code]) => {
          const a = addons.find((ad) => ad.code === code)!;
          return { code, nameEn: a.name_en, nameZh: a.name_zh, qty: 1 };
        }),
      design: store.pendingDesign,
      unitWeightG: activeProduct.unit_weight_g,
    });
    store.setPendingDesign(null);
    const goCheckout = sheetMode === 'order';
    setQtyBySize({});
    setSelectedAddons({});
    setSheetOpen(false);
    if (goCheckout) {
      router.push('/checkout');
    } else {
      Alert.alert('Added to cart', `${totalQty} pcs of ${activeProduct.name} (${color?.name_en}) added.`);
    }
  };

  const applyPromo = () => {
    if (promoApplied) return;
    setPromoApplied(true);
    Alert.alert('Promo applied', 'CHURCH20 — 20% off will be applied at checkout.');
  };


  return (
    <View style={styles.container}>
      {/* Top bar: back + logo | menu + cart */}
      <View style={styles.headerRow1}>
        <View style={styles.headerLeft}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <ChevronLeft size={22} color={colors.gray800} />
          </TouchableOpacity>
          <Image
            source={{ uri: '/images/softgear-logo.png' }}
            style={styles.headerLogo}
            resizeMode="contain"
          />
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity onPress={() => setDrawerMenuOpen(true)} style={styles.iconBtn}>
            <Menu size={20} color={colors.gray800} />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => router.push('/checkout')} style={styles.iconBtn}>
            <ShoppingBag size={20} color={colors.gray800} />
            {store.totalPcs > 0 && <Text style={styles.badge}>{store.totalPcs}</Text>}
          </TouchableOpacity>
        </View>
      </View>

      {/* Breadcrumb */}
      <View style={styles.headerRow2}>
        <Text style={styles.breadcrumb}>
          All / {activeProduct.category.replace(/s$/, '')}
        </Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} bounces={false}>
        {/* Main image + thumbnail switcher */}
        <View style={styles.mediaBlock}>
          {activeImage ? (
            <Image
              source={{ uri: activeImage.full }}
              style={[styles.heroImg, { width: HERO_W, height: HERO_H }]}
              resizeMode="contain"
            />
          ) : (
            <View style={[styles.heroImg, styles.heroImgPlaceholder, { width: HERO_W, height: HERO_H }]} />
          )}
          {thumbItems.length > 1 && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.thumbStrip}
            >
              {thumbItems.map((t) => {
                const selected = activeImage?.key === t.key;
                return (
                  <TouchableOpacity
                    key={t.key}
                    style={[styles.thumb, selected && styles.thumbActive]}
                    onPress={() => {
                      setSelectedImageKey(t.key);
                      if (t.color) setActiveColor(t.color);
                    }}
                  >
                    <Image source={{ uri: t.thumb }} style={styles.thumbImg} resizeMode="cover" />
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          )}
        </View>

        {/* Title + subtitle */}
        <View style={styles.titleBlock}>
          <Text style={styles.title}>{activeProduct.name}</Text>
          <Text style={styles.subtitle}>{activeProduct.subtitle}</Text>
          <View style={styles.specRow}>
            <View style={styles.specChip}>
              <Text style={styles.specText}>MOQ {activeProduct.moq} pcs</Text>
            </View>
            <View style={styles.specChip}>
              <Text style={styles.specText}>{activeProduct.unit_weight_g}g/pc</Text>
            </View>
          </View>
        </View>

        {/* Tiered bulk pricing */}
        <View style={[styles.section, styles.padMd]}>
          <Text style={styles.sectionTitle}>Bulk Pricing (per piece, in {cc.currency})</Text>
          <View style={styles.tierRow}>
            <Text style={styles.tierRange}>{moq}–199 pieces</Text>
            <Text style={styles.tierPrice}>{formatLocal(unitRmb, fx, cc.currency, cc.symbol)}</Text>
          </View>
          <View style={styles.tierRow}>
            <Text style={styles.tierRange}>200–899 pieces</Text>
            <Text style={styles.tierPrice}>
              {formatLocal(unitRmb, fx, cc.currency, cc.symbol)}
              <Text style={styles.tierNote}>  ·  ask us for the volume rate</Text>
            </Text>
          </View>
          {/* Promo banner strip */}
          <View style={[styles.promoBanner, promoApplied && styles.promoBannerApplied]}>
            <Tag size={16} color={promoApplied ? colors.white : colors.accent} />
            <Text style={[styles.promoBannerText, promoApplied && styles.promoBannerTextApplied]}>
              Church Group 20% Off
            </Text>
            <TouchableOpacity
              style={[styles.promoApplyBtn, promoApplied && styles.promoApplyBtnDone]}
              onPress={applyPromo}
            >
              {promoApplied ? (
                <>
                  <Check size={14} color={colors.white} />
                  <Text style={styles.promoApplyText}>Applied</Text>
                </>
              ) : (
                <Text style={styles.promoApplyText}>Apply</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* CTA Buttons */}
        <View style={styles.ctaBlock}>
          <TouchableOpacity
            style={styles.ctaSecondary}
            onPress={() => openSheet('cart')}
          >
            <Text style={styles.ctaSecondaryText}>Add to Cart</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.ctaPrimary} onPress={() => openSheet('order')}>
            <Text style={styles.ctaPrimaryText}>ORDER NOW</Text>
          </TouchableOpacity>
          <Text style={styles.moqHint}>Select sizes & quantity to reach the {moq}-pc MOQ</Text>
        </View>

        {/* Detail images stacked in order */}
        <View style={[styles.section, styles.padSm]}>
          <Text style={styles.sectionTitle}>Detail Images</Text>
          {detailSrcs.filter((s) => imageExists[s]).length > 0 ? (
            <View style={styles.detailStack}>
              {detailSrcs.map(
                (s) =>
                  imageExists[s] && (
                    <Image
                      key={s}
                      source={{ uri: s }}
                      style={[
                        styles.detailStackImg,
                        { height: Math.round(IMG_W / imageAspectRatio(s)) },
                      ]}
                      resizeMode="contain"
                    />
                  )
              )}
            </View>
          ) : (
            <View style={[styles.detailStackImg, styles.placeholderTile]} />
          )}
        </View>

        {/* Size chart */}
        <View style={[styles.section, styles.padSm]}>
          <View style={styles.sectionHeaderRow}>
            <Ruler size={18} color={colors.secondary} />
            <Text style={styles.sectionTitle}>Size Chart & Height Guide</Text>
          </View>
          {sizeChartSrc && imageExists[sizeChartSrc] ? (
            <Image
              source={{ uri: sizeChartSrc }}
              style={[styles.sizeChartImg, { height: Math.round(IMG_W / imageAspectRatio(sizeChartSrc)) }]}
              resizeMode="contain"
            />
          ) : (
            <View style={[styles.sizeChartImg, styles.placeholderTile]} />
          )}
        </View>

        {/* Size & add-ons are chosen in the Order sheet after tapping ORDER NOW / Add to Cart */}

        {/* 2D Designer & Bulk Order CTA — prominent, right below Size Chart */}
        {isM061 && (
          <View style={[styles.section, styles.padMd]}>
            <TouchableOpacity style={styles.bulkDesignerBtn} onPress={() => setDesignerOpen(true)} activeOpacity={0.85}>
              <Shirt size={22} color={colors.white} />
              <Text style={styles.bulkDesignerBtnText}>2D Designer & Bulk Order</Text>
              <Text style={styles.bulkDesignerBtnSub}>Mix colors · sizes · print & save — 31 pc MOQ</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* 2D Designer CTA */}
        <View style={[styles.section, styles.padMd]}>
          <View style={styles.sectionHeaderRow}>
            <Info size={18} color={colors.grace} />
            <Text style={styles.sectionTitle}>2D Apparel Designer</Text>
          </View>
          <Text style={styles.hint}>
            Upload artwork, add text, and preview it on the garment — all in your browser.
          </Text>
          {!isM061 && (
            <TouchableOpacity
              style={styles.designerBtn}
              onPress={() =>
                router.push({
                  pathname: '/designer',
                  params: { productId: activeProduct.id, colorEn: color?.name_en ?? '', hex: color?.hex ?? '#FFFFFF' },
                })
              }
            >
              <Text style={styles.designerBtnText}>Open 2D Designer</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Custom print methods */}
        <View style={[styles.section, styles.padSm]}>
          <Text style={styles.sectionTitle}>Custom Print Methods</Text>
          <Image
            source={{ uri: '/images/Custom_Print_Methods.jpg' }}
            style={[styles.flowchartImg, { height: Math.round(IMG_W / imageAspectRatio('/images/Custom_Print_Methods.jpg')) }]}
            resizeMode="contain"
          />
        </View>

        {/* Flowchart */}
        <View style={[styles.section, styles.padSm]}>
          <Text style={styles.sectionTitle}>How Ordering Works</Text>
          <Image
            source={{ uri: '/images/flowchart_desktop.jpg' }}
            style={[styles.flowchartImg, { height: Math.round(IMG_W / imageAspectRatio('/images/flowchart_desktop.jpg')) }]}
            resizeMode="contain"
          />
        </View>

        {/* Related */}
        {related.length > 0 && (
          <View style={[styles.section, styles.padSm]}>
            <Text style={styles.sectionTitle}>You May Also Like</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.relatedRow}>
              {related.map((rp) => (
                  <TouchableOpacity
                    key={rp.id}
                    style={styles.relatedCard}
                    onPress={() => router.push(`/product/${rp.id}`)}
                  >
                    <Image
                      source={
                        rp.images?.model
                          ? { uri: `/images/${rp.images.model}` }
                          : { uri: 'https://placehold.co/240x300/F5F5F5/F5F5F5' }
                      }
                      style={styles.relatedImg}
                      resizeMode="contain"
                    />
                    <Text style={styles.relatedName} numberOfLines={2}>{rp.name}</Text>
                    <Text style={styles.relatedPrice}>
                      {formatLocal(rp.base_price_rmb * fx.crafting_buffer, fx, cc.currency, cc.symbol)}
                    </Text>
                  </TouchableOpacity>
                ))}
            </ScrollView>
          </View>
        )}

        {/* Freight note */}
        <View style={[styles.section, styles.padMd]}>
          <View style={styles.sectionHeaderRow}>
            <Truck size={18} color={colors.secondary} />
            <Text style={styles.sectionTitle}>Freight (indicative)</Text>
          </View>
          {freight ? (
            <>
              <Text style={styles.freightLabel}>{freightTitle(freight.route, cc.name)}</Text>
              {freight.tier === 'bulk-ddp' && (
                <Text style={styles.freightValue}>
                  {formatLocal(freight.costRmb, fx, cc.currency, cc.symbol)} · {freight.totalKg.toFixed(2)} kg (buffered)
                </Text>
              )}
              {freight.tier === 'small-parcel' && (
                <Text style={styles.freightValue}>
                  Under {freight.route.min_kg} kg — small-parcel rate applies. Add ~{freight.shortfallPcs} more pcs to
                  unlock bulk Door-to-Door Air Shipping (all taxes & duties included).
                </Text>
              )}
              {freight.tier === 'optional' && (
                <Text style={styles.freightValue}>Optional route — quote on request.</Text>
              )}
            </>
          ) : (
            <Text style={styles.hint}>Select a delivery country on the home page to see freight.</Text>
          )}
          <Text style={styles.disclaimer}>{FREIGHT_DISCLAIMER}</Text>
        </View>

        {/* B2B Footer */}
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

      {/* Bulk 2D Designer flow (M061 multi-color mix) */}
      <BulkDesignFlow
        visible={designerOpen}
        onClose={() => setDesignerOpen(false)}
        adultProductId={designerAdultId}
        kidsProductId={designerKidsId}
      />

      {/* Order customization sheet (1688-style) */}
      <Modal visible={sheetOpen} transparent animationType="slide" onRequestClose={() => setSheetOpen(false)}>
        <View style={styles.modalOverlay}>
          <TouchableOpacity style={StyleSheet.absoluteFill} activeOpacity={1} onPress={() => setSheetOpen(false)} />
          <View style={styles.orderSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {sheetMode === 'order' ? 'Select sizes & quantity' : 'Add to cart'}
              </Text>
              <TouchableOpacity onPress={() => setSheetOpen(false)}>
                <X size={20} color={colors.gray700} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.orderSheetBody} showsVerticalScrollIndicator={false}>
              <Text style={styles.orderSheetHint}>
                Combine sizes freely toward the {moq}-pc MOQ. Colors selectable in the thumbnails above.
              </Text>
              {sizes.map((s) => (
                <View key={s.label} style={styles.sizeRow}>
                  <View>
                    <Text style={styles.sizeLabel}>{s.label}</Text>
                    <Text style={styles.sizeHeight}>{s.height}</Text>
                  </View>
                  <View style={styles.stepper}>
                    <TouchableOpacity style={styles.stepBtn} onPress={() => setQty(s.label, -1)}>
                      <Minus size={14} color={colors.gray700} />
                    </TouchableOpacity>
                    <Text style={styles.stepValue}>{qtyBySize[s.label] ?? 0}</Text>
                    <TouchableOpacity style={styles.stepBtn} onPress={() => setQty(s.label, +1)}>
                      <Plus size={14} color={colors.gray700} />
                    </TouchableOpacity>
                  </View>
                </View>
              ))}

              <View style={styles.sheetSummary}>
                <View style={styles.sheetSummaryRow}>
                  <Text style={styles.sheetSummaryLabel}>
                    {totalQty} pcs × {formatLocal(unitRmb, fx, cc.currency, cc.symbol)}
                  </Text>
                  <Text style={styles.sheetSummaryValue}>{formatLocal(subtotalRmb, fx, cc.currency, cc.symbol)}</Text>
                </View>
                {eligibleAddons.map((a) => {
                  const on = selectedAddons[a.code] ?? false;
                  return (
                    <View key={a.code} style={styles.sheetSummaryRow}>
                      <TouchableOpacity
                        style={styles.addonToggle}
                        onPress={() => setSelectedAddons((prev) => ({ ...prev, [a.code]: !on }))}
                      >
                        <View style={[styles.addonCheck, on && styles.addonCheckOn]}>
                          {on && <Check size={13} color={colors.white} />}
                        </View>
                        <Text style={styles.sheetSummaryLabel}>{a.name_en}</Text>
                      </TouchableOpacity>
                      <Text style={styles.sheetSummaryValue}>
                        +{formatLocal(a.price_rmb, fx, cc.currency, cc.symbol)}
                      </Text>
                    </View>
                  );
                })}
                {lockedAddons.length > 0 && (
                  <Text style={styles.addonLockedHint}>
                    More print methods unlock at higher quantities — see Craft & Print notes below.
                  </Text>
                )}
                <View style={[styles.sheetSummaryRow, styles.sheetTotalRow]}>
                  <Text style={styles.sheetTotalLabel}>Total</Text>
                  <Text style={styles.sheetTotalValue}>{formatLocal(totalRmb, fx, cc.currency, cc.symbol)}</Text>
                </View>
                {!moqMet && (
                  <Text style={styles.moqWarning}>
                    {moq - totalQty} more pcs needed to reach the {moq}-piece MOQ.
                  </Text>
                )}
              </View>
            </ScrollView>

            <TouchableOpacity
              style={[styles.sheetConfirmBtn, !moqMet && styles.ctaDisabled]}
              onPress={confirmSheet}
            >
              <Text style={styles.sheetConfirmText}>
                {sheetMode === 'order' ? 'Confirm & Checkout' : 'Add to Cart'}
                {totalQty > 0 ? ` · ${totalQty} pcs` : ''}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Category Drawer Menu */}
      <Modal visible={drawerMenuOpen} transparent animationType="fade" onRequestClose={() => setDrawerMenuOpen(false)}>
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setDrawerMenuOpen(false)}>
          <View style={styles.drawer}>
            {['Home', 'T-Shirts', 'Sweatshirts', 'Hoodies', 'Polo Shirts', 'Corporate Uniform', 'Founder Story & About Us', 'Track Order'].map(
              (l) => (
                <TouchableOpacity
                  key={l}
                  style={styles.drawerItem}
                  onPress={() => {
                    setDrawerMenuOpen(false);
                    if (l === 'Home') router.push('/(tabs)');
                    else if (l === 'Founder Story & About Us') router.push('/(tabs)/about');
                    else if (l === 'Track Order') router.push('/(tabs)/track');
                    else if (l === 'Corporate Uniform') router.push('/corporate-uniform');
                    else router.push('/(tabs)/products');
                  }}
                >
                  <Text style={styles.drawerItemText}>{l}</Text>
                </TouchableOpacity>
              )
            )}
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Sticky Bottom Bar */}
      <View style={styles.bottomBar}>
        <TouchableOpacity style={styles.bottomBtn} onPress={() => router.push('/(tabs)')}>
          <Home size={20} color={colors.gray700} />
          <Text style={styles.bottomBtnText}>Home</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.bottomBtn}
          onPress={() => router.push('/(tabs)/products')}
        >
          <Layers size={20} color={colors.gray700} />
          <Text style={styles.bottomBtnText}>Category</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.bottomAddBtn}
          onPress={() => openSheet('cart')}
        >
          <Text style={styles.bottomAddText}>Add To Cart</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.bottomOrderBtn} onPress={() => openSheet('order')}>
          <Text style={styles.bottomOrderText}>ORDER NOW</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md },
  notFoundText: { fontSize: 17, color: colors.gray600 },
  errorText: { color: colors.error, fontSize: 14, textAlign: 'center', paddingHorizontal: spacing.lg },
  backLink: { fontSize: 15, color: colors.primary, fontWeight: '600' },
  headerRow1: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray200,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  backBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  headerLogo: { width: 100, height: 22 },
  iconBtn: { position: 'relative', padding: 4 },
  badge: {
    position: 'absolute',
    top: -2,
    right: -4,
    color: colors.primary,
    fontSize: 11,
    fontWeight: '800',
  },
  headerRow2: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray100,
  },
  breadcrumb: { fontSize: 12, color: colors.gray500, fontWeight: '500' },
  mediaBlock: { backgroundColor: colors.white },
  heroImg: { alignSelf: 'center', marginVertical: spacing.xs },
  heroImgPlaceholder: { backgroundColor: colors.gray100 },
  thumbStrip: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, gap: spacing.sm, alignItems: 'center' },
  thumb: {
    width: 56,
    height: 70,
    borderRadius: borderRadius.sm,
    borderWidth: 2,
    borderColor: colors.gray200,
    overflow: 'hidden',
    backgroundColor: colors.gray50,
  },
  thumbActive: { borderColor: colors.primary },
  thumbImg: { width: '100%', height: '100%' },
  titleBlock: { backgroundColor: colors.white, padding: spacing.md, marginBottom: spacing.sm, gap: spacing.xs },
  title: { fontSize: 19, fontWeight: '800', color: colors.gray900, lineHeight: 24 },
  subtitle: { fontSize: 13, color: colors.gray600, lineHeight: 19 },
  specRow: { flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap', marginTop: spacing.xs },
  specChip: {
    backgroundColor: colors.gray100,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 3,
    borderRadius: borderRadius.round,
  },
  specText: { fontSize: 11, fontWeight: '600', color: colors.gray700 },
  section: { backgroundColor: colors.white, paddingVertical: spacing.md, marginBottom: spacing.sm },
  padSm: { paddingHorizontal: spacing.sm },
  padMd: { paddingHorizontal: spacing.md },
  sectionHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: colors.gray900 },
  tierRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray100,
  },
  tierRange: { fontSize: 14, fontWeight: '600', color: colors.gray800 },
  tierPrice: { fontSize: 16, fontWeight: '800', color: colors.primary },
  tierNote: { fontSize: 11, fontWeight: '500', color: colors.gray500 },
  promoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.md,
    padding: spacing.sm + 2,
    borderRadius: borderRadius.md,
    backgroundColor: colors.primaryLight,
    borderWidth: 1,
    borderColor: 'rgba(230, 57, 70, 0.25)',
  },
  promoBannerApplied: { backgroundColor: colors.primary, borderColor: colors.primary },
  promoBannerText: { flex: 1, fontSize: 13, fontWeight: '700', color: colors.gray900 },
  promoBannerTextApplied: { color: colors.white },
  promoApplyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#F97316',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: borderRadius.round,
  },
  promoApplyBtnDone: { backgroundColor: 'rgba(255,255,255,0.25)' },
  promoApplyText: { color: colors.white, fontSize: 12, fontWeight: '800' },
  ctaBlock: { paddingHorizontal: spacing.md, paddingVertical: spacing.md, gap: spacing.sm, backgroundColor: colors.white, marginBottom: spacing.sm },
  ctaPrimary: { backgroundColor: '#F97316', paddingVertical: spacing.md, borderRadius: borderRadius.round, alignItems: 'center' },
  ctaPrimaryText: { color: colors.white, fontWeight: '800', fontSize: 16, letterSpacing: 0.5 },
  ctaSecondary: {
    flexDirection: 'row',
    backgroundColor: colors.white,
    borderWidth: 2,
    borderColor: colors.secondary,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.round,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  ctaSecondaryText: { color: colors.secondary, fontWeight: '700', fontSize: 15 },
  ctaDisabled: { backgroundColor: colors.gray400, borderColor: colors.gray400 },
  moqHint: { fontSize: 11, color: colors.gray500, textAlign: 'center' },
  hint: { fontSize: 12, color: colors.gray500, marginBottom: spacing.sm, lineHeight: 17 },
  orderSheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    maxHeight: '85%',
    paddingBottom: spacing.lg,
  },
  orderSheetBody: { paddingHorizontal: spacing.md },
  orderSheetHint: { fontSize: 12, color: colors.gray500, marginBottom: spacing.sm, lineHeight: 17 },
  sheetSummary: {
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.gray200,
    gap: spacing.xs,
  },
  sheetSummaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.xs,
  },
  sheetSummaryLabel: { fontSize: 13, color: colors.gray700, flex: 1 },
  sheetSummaryValue: { fontSize: 13, fontWeight: '700', color: colors.gray900 },
  addonToggle: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flex: 1 },
  addonCheck: {
    width: 20,
    height: 20,
    borderRadius: borderRadius.sm,
    borderWidth: 2,
    borderColor: colors.gray300,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addonCheckOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  addonLockedHint: { fontSize: 11, color: colors.gray500, fontStyle: 'italic', paddingVertical: spacing.xs },
  sheetTotalRow: { borderTopWidth: 1, borderTopColor: colors.gray100, marginTop: spacing.xs },
  sheetTotalLabel: { fontSize: 15, fontWeight: '800', color: colors.gray900 },
  sheetTotalValue: { fontSize: 17, fontWeight: '800', color: colors.primary },
  moqWarning: { fontSize: 12, color: colors.primary, fontWeight: '600' },
  sheetConfirmBtn: {
    marginHorizontal: spacing.md,
    marginTop: spacing.sm,
    backgroundColor: '#F97316',
    paddingVertical: spacing.md,
    borderRadius: borderRadius.round,
    alignItems: 'center',
  },
  sheetConfirmText: { color: colors.white, fontWeight: '800', fontSize: 15, letterSpacing: 0.3 },
  sizeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.xs + 2,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray100,
  },
  sizeLabel: { fontSize: 15, fontWeight: '700', color: colors.gray800 },
  sizeHeight: { fontSize: 11, color: colors.gray500 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  designerBtn: {
    backgroundColor: colors.grace,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.round,
    alignItems: 'center',
    marginTop: spacing.xs,
  },
  designerBtnText: { color: colors.white, fontWeight: '700', fontSize: 15 },
  bulkDesignerBtn: {
    backgroundColor: colors.primary,
    paddingVertical: spacing.md + 4,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
    gap: 4,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
  },
  bulkDesignerBtnText: { color: colors.white, fontWeight: '800', fontSize: 17, letterSpacing: 0.3 },
  bulkDesignerBtnSub: { color: 'rgba(255,255,255,0.85)', fontSize: 11, fontWeight: '600' },
  detailStack: { gap: spacing.xs, marginTop: spacing.xs },
  detailStackImg: { width: '100%', borderRadius: 0 },
  placeholderTile: { backgroundColor: colors.gray100 },
  sizeChartImg: { width: '100%', borderRadius: 0 },
  flowchartImg: { width: '100%', borderRadius: 0 },
  relatedRow: { gap: spacing.md },
  relatedCard: { width: 120, gap: spacing.xs },
  relatedImg: { width: 120, height: 150, borderRadius: borderRadius.md, backgroundColor: colors.gray50 },
  relatedName: { fontSize: 12, color: colors.gray700, lineHeight: 16 },
  relatedPrice: { fontSize: 13, fontWeight: '700', color: colors.primary },
  freightLabel: { fontSize: 14, fontWeight: '600', color: colors.gray800 },
  freightValue: { fontSize: 13, color: colors.gray600, marginTop: spacing.xs },
  disclaimer: { fontSize: 11, color: colors.gray500, fontStyle: 'italic', marginTop: spacing.sm, lineHeight: 16 },
  footer: { alignItems: 'center', paddingVertical: spacing.lg, gap: 2, backgroundColor: colors.white, marginBottom: 80 },
  footerBrand: { fontSize: 15, fontWeight: '800', color: colors.gray800 },
  footerLine: { fontSize: 12, color: colors.gray600 },
  footerLegal: { fontSize: 10, color: colors.gray400, marginTop: spacing.xs, fontStyle: 'italic' },
  footerContact: { fontSize: 12, color: colors.primary, fontWeight: '600' },
  stepBtn: {
    width: 30,
    height: 30,
    borderRadius: borderRadius.sm,
    backgroundColor: colors.gray100,
    borderWidth: 1,
    borderColor: colors.gray300,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepValue: { fontSize: 16, fontWeight: '700', color: colors.gray900, minWidth: 28, textAlign: 'center' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  modalSheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    padding: spacing.lg,
    maxHeight: '70%',
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.md },
  modalTitle: { fontSize: 17, fontWeight: '700', color: colors.gray900 },
  modalClose: { fontSize: 14, color: colors.primary, fontWeight: '600' },
  breakdownRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.sm + 2 },
  breakdownText: { fontSize: 14, color: colors.gray800 },
  breakdownWeight: { fontSize: 14, fontWeight: '600', color: colors.gray700 },
  breakdownDivider: { height: 1, backgroundColor: colors.gray200, marginVertical: spacing.sm },
  breakdownTotal: { fontSize: 15, fontWeight: '800', color: colors.gray900 },
  drawer: {
    position: 'absolute',
    top: 0,
    left: 0,
    bottom: 0,
    width: 260,
    backgroundColor: colors.white,
    paddingTop: spacing.xl,
    paddingHorizontal: spacing.md,
  },
  drawerItem: {
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray100,
  },
  drawerItemText: { fontSize: 15, color: colors.gray800, fontWeight: '500' },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.gray200,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    paddingBottom: spacing.md,
    gap: spacing.sm,
  },
  bottomBtn: { alignItems: 'center', gap: 2, paddingHorizontal: spacing.xs },
  bottomBtnText: { fontSize: 10, color: colors.gray700 },
  bottomAddBtn: {
    flex: 1,
    backgroundColor: colors.white,
    borderWidth: 2,
    borderColor: colors.secondary,
    paddingVertical: spacing.sm + 4,
    borderRadius: borderRadius.round,
    alignItems: 'center',
  },
  bottomAddText: { color: colors.secondary, fontWeight: '700', fontSize: 13 },
  bottomOrderBtn: {
    flex: 1,
    backgroundColor: '#F97316',
    paddingVertical: spacing.sm + 4,
    borderRadius: borderRadius.round,
    alignItems: 'center',
  },
  bottomOrderText: { color: colors.white, fontWeight: '800', fontSize: 13, letterSpacing: 0.5 },
});
