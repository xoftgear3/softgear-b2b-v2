import { useMemo, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  Modal,
  PanResponder,
  Dimensions,
} from 'react-native';
import Svg, { Path, Ellipse, Rect } from 'react-native-svg';
import { X, Minus, Plus, Check, Lock, Upload, Type, Info } from 'lucide-react-native';
import { colors, spacing, borderRadius } from '@/constants/theme';
import { useStore } from '@/context/store';
import { useCatalog } from '@/lib/useCatalog';
import { colorThumbPath } from '@/lib/images';
import { useImageExists } from '@/hooks/useImageExists';
import { formatLocal } from '@/lib/pricing';
import { countryByCode, type ColorRow, type DesignElement, type ProductRow } from '@/lib/types';

const { width: SCREEN_W } = Dimensions.get('window');
const CANVAS_W = Math.min(SCREEN_W - 64, 320);
const CANVAS_H = Math.round(CANVAS_W * 1.2);
const MOQ = 31;

const TEE_PATH =
  'M112 14 L92 22 L36 58 L14 110 L58 130 L74 100 L74 326 Q74 340 88 340 L212 340 Q226 340 226 326 L226 100 L242 130 L286 110 L264 58 L208 22 L188 14 C176 40 124 40 112 14 Z';

type PlacementKey = 'front' | 'left-chest' | 'back' | 'sleeve';

const PLACEMENTS: {
  key: PlacementKey;
  name: string;
  dims: string;
  zone: { xf: number; yf: number; wf: number; hf: number };
}[] = [
  { key: 'front', name: 'Front Center', dims: '28 × 38 cm', zone: { xf: 0.34, yf: 0.2, wf: 0.32, hf: 0.4 } },
  { key: 'left-chest', name: 'Left Chest', dims: '10 × 10 cm', zone: { xf: 0.58, yf: 0.22, wf: 0.11, hf: 0.11 } },
  { key: 'back', name: 'Full Back', dims: '30 × 40 cm', zone: { xf: 0.33, yf: 0.18, wf: 0.34, hf: 0.44 } },
  { key: 'sleeve', name: 'Sleeve', dims: '8 × 8 cm', zone: { xf: 0.63, yf: 0.13, wf: 0.1, hf: 0.1 } },
];

const ADULT_SIZES = ['S', 'M', 'L', 'XL', '2XL', '3XL'];
const KIDS_SIZES = ['110', '120', '130', '140', '150'];

const FALLBACK_COLORS: (ColorRow & { hasKidsSizes: boolean })[] = [
  { id: 'f-white', product_id: '', name_en: 'White', name_zh: '白色', hex: '#FFFFFF', variant: 'adult', sort_order: 0, hasKidsSizes: true },
  { id: 'f-pink', product_id: '', name_en: 'Pink', name_zh: '粉色', hex: '#F6A9C0', variant: 'adult', sort_order: 1, hasKidsSizes: true },
  { id: 'f-yellow', product_id: '', name_en: 'Yellow', name_zh: '黄色', hex: '#F7D716', variant: 'adult', sort_order: 2, hasKidsSizes: true },
  { id: 'f-skyblue', product_id: '', name_en: 'Sky Blue', name_zh: '天蓝', hex: '#A8D8F0', variant: 'adult', sort_order: 3, hasKidsSizes: true },
  { id: 'f-mint', product_id: '', name_en: 'Mint Green', name_zh: '薄荷绿', hex: '#BFE8D5', variant: 'adult', sort_order: 4, hasKidsSizes: true },
  { id: 'f-lavender', product_id: '', name_en: 'Lavender', name_zh: '薰衣草紫', hex: '#C9B8E8', variant: 'adult', sort_order: 5, hasKidsSizes: true },
  { id: 'f-peach', product_id: '', name_en: 'Peach', name_zh: '蜜桃色', hex: '#FFD5B8', variant: 'adult', sort_order: 6, hasKidsSizes: true },
  { id: 'f-lightgrey', product_id: '', name_en: 'Light Grey', name_zh: '浅灰', hex: '#CBD0D4', variant: 'adult', sort_order: 7, hasKidsSizes: true },
  { id: 'f-coral', product_id: '', name_en: 'Coral', name_zh: '珊瑚红', hex: '#F88379', variant: 'adult', sort_order: 8, hasKidsSizes: true },
  { id: 'f-lemon', product_id: '', name_en: 'Lemon', name_zh: '柠檬黄', hex: '#F2E27A', variant: 'adult', sort_order: 9, hasKidsSizes: true },
  { id: 'f-babyblue', product_id: '', name_en: 'Baby Blue', name_zh: '婴儿蓝', hex: '#B8D8F8', variant: 'adult', sort_order: 10, hasKidsSizes: true },
  { id: 'f-charcoal', product_id: '', name_en: 'Charcoal', name_zh: '碳灰', hex: '#4A4E54', variant: 'adult', sort_order: 11, hasKidsSizes: false },
  { id: 'f-navy', product_id: '', name_en: 'Navy', name_zh: '藏青', hex: '#23364F', variant: 'adult', sort_order: 12, hasKidsSizes: false },
  { id: 'f-wine', product_id: '', name_en: 'Wine Red', name_zh: '酒红', hex: '#6E1423', variant: 'adult', sort_order: 13, hasKidsSizes: false },
  { id: 'f-forest', product_id: '', name_en: 'Forest Green', name_zh: '墨绿', hex: '#2C5A3C', variant: 'adult', sort_order: 14, hasKidsSizes: false },
  { id: 'f-sand', product_id: '', name_en: 'Sand', name_zh: '沙色', hex: '#D8C39A', variant: 'adult', sort_order: 15, hasKidsSizes: false },
  { id: 'f-black', product_id: '', name_en: 'Black', name_zh: '黑色', hex: '#16181D', variant: 'adult', sort_order: 16, hasKidsSizes: false },
];

const TEXT_COLORS = ['#111111', '#C0282C', '#2448A8', '#2C5A3C', '#F7D716'];

type Element = {
  id: string;
  kind: 'image' | 'text';
  src?: string;
  text?: string;
  color?: string;
  fontSize?: number;
  x: number;
  y: number;
  w: number;
  h: number;
  committed: boolean;
};

type QtyState = Record<string, Record<string, number>>;

type Props = {
  visible: boolean;
  onClose: () => void;
  adultProductId: string;
  kidsProductId: string | null;
};

const STEP_LABELS = ['Colors', 'Size & Qty', 'Placement', 'Print Area', 'Edit & Save'];

export default function BulkDesignFlow({ visible, onClose, adultProductId, kidsProductId }: Props) {
  const store = useStore();
  const { products, colors: allColors, fx } = useCatalog();
  const cc = countryByCode(store.country);

  const [step, setStep] = useState(1);
  const [activeColorId, setActiveColorId] = useState<string | null>(null);
  const [qty, setQty] = useState<QtyState>({});
  const [placement, setPlacement] = useState<PlacementKey>('front');
  const [elements, setElements] = useState<Element[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [textInput, setTextInput] = useState('');
  const [textColor, setTextColor] = useState(TEXT_COLORS[0]);
  const [saved, setSaved] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const adult = useMemo<ProductRow | undefined>(
    () => products.find((p) => p.id === adultProductId),
    [products, adultProductId]
  );

  const colorGroups = useMemo(() => {
    if (allColors.length > 0 && adult) {
      const adultColors = allColors.filter((c) => c.product_id === adultProductId);
      const kidsNames = new Set(
        kidsProductId
          ? allColors.filter((c) => c.product_id === kidsProductId).map((c) => c.name_en)
          : []
      );
      const shared = adultColors
        .filter((c) => kidsNames.has(c.name_en))
        .map((c) => ({ ...c, hasKidsSizes: true }));
      const adultOnly = adultColors
        .filter((c) => !kidsNames.has(c.name_en))
        .map((c) => ({ ...c, hasKidsSizes: false }));
      if (shared.length >= 2) return [...shared, ...adultOnly];
    }
    return FALLBACK_COLORS;
  }, [allColors, adult, adultProductId, kidsProductId]);

  const kidsGroup = colorGroups.filter((c) => c.hasKidsSizes);
  const adultOnlyGroup = colorGroups.filter((c) => !c.hasKidsSizes);

  const activeColor = colorGroups.find((c) => c.id === activeColorId) ?? kidsGroup[0] ?? colorGroups[0];
  const activeSizes = activeColor?.hasKidsSizes ? [...KIDS_SIZES, ...ADULT_SIZES] : ADULT_SIZES;

  const colorSubtotal = (colorId: string) =>
    Object.values(qty[colorId] ?? {}).reduce((s, v) => s + v, 0);
  const grandTotal = colorGroups.reduce((s, c) => s + colorSubtotal(c.id), 0);
  const moqMet = grandTotal >= MOQ;

  const unitRmb = (adult?.base_price_rmb ?? 45) * fx.crafting_buffer;
  const unitWeightG = adult?.unit_weight_g ?? 220;

  const selectedPlacement = PLACEMENTS.find((p) => p.key === placement)!;
  const zone = {
    left: selectedPlacement.zone.xf * CANVAS_W,
    top: selectedPlacement.zone.yf * CANVAS_H,
    width: selectedPlacement.zone.wf * CANVAS_W,
    height: selectedPlacement.zone.hf * CANVAS_H,
  };

  const swatchThumbs = useMemo(
    () => colorGroups.map((c) => (adult ? colorThumbPath(adult, c) : null)),
    [colorGroups, adult]
  );
  const thumbExists = useImageExists(swatchThumbs.filter((s): s is string => !!s));

  const setQtyValue = (colorId: string, size: string, value: number) => {
    setQty((prev) => ({
      ...prev,
      [colorId]: { ...(prev[colorId] ?? {}), [size]: Math.max(0, Math.min(999, value)) },
    }));
  };

  const stepQty = (colorId: string, size: string, delta: number) => {
    setQtyValue(colorId, size, (qty[colorId]?.[size] ?? 0) + delta);
  };

  const addImageElement = (dataUrl: string) => {
    const el: Element = {
      id: `img-${Date.now()}`,
      kind: 'image',
      src: dataUrl,
      x: zone.width * 0.15,
      y: zone.height * 0.15,
      w: zone.width * 0.5,
      h: zone.height * 0.5,
      committed: false,
    };
    setElements((prev) => [...prev, el]);
    setSelectedId(el.id);
  };

  const addTextElement = () => {
    if (!textInput.trim()) return;
    const el: Element = {
      id: `txt-${Date.now()}`,
      kind: 'text',
      text: textInput.trim(),
      color: textColor,
      fontSize: Math.round(zone.height * 0.14),
      x: zone.width * 0.1,
      y: zone.height * 0.35,
      w: zone.width * 0.8,
      h: zone.height * 0.22,
      committed: false,
    };
    setElements((prev) => [...prev, el]);
    setTextInput('');
    setSelectedId(el.id);
  };

  const updateElement = (id: string, patch: Partial<Element>) => {
    setElements((prev) => prev.map((e) => (e.id === id ? { ...e, ...patch } : e)));
  };

  const confirmEdit = () => {
    if (!selectedId) return;
    setElements((prev) => prev.map((e) => (e.id === selectedId ? { ...e, committed: true } : e)));
    setSelectedId(null);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => addImageElement(reader.result as string);
    reader.readAsDataURL(file);
    input.value = '';
  };

  const dragRef = useRef<{
    id: string;
    mode: 'move' | 'resize';
    x: number;
    y: number;
    w: number;
    h: number;
    fontSize: number;
  } | null>(null);

  const makeResponder = (el: Element, mode: 'move' | 'resize') =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        setSelectedId(el.id);
        dragRef.current = {
          id: el.id,
          mode,
          x: el.x,
          y: el.y,
          w: el.w,
          h: el.h,
          fontSize: el.fontSize ?? 0,
        };
      },
      onPanResponderMove: (_e, g) => {
        const d = dragRef.current;
        if (!d || d.id !== el.id) return;
        if (d.mode === 'move') {
          updateElement(el.id, {
            x: Math.round(Math.min(Math.max(-d.w * 0.5, d.x + g.dx), zone.width - d.w * 0.5)),
            y: Math.round(Math.min(Math.max(-d.h * 0.5, d.y + g.dy), zone.height - d.h * 0.5)),
          });
        } else {
          const ratio = Math.min(Math.max((d.w + g.dx) / d.w, 0.3), 3);
          updateElement(el.id, {
            w: Math.max(24, Math.round(d.w * ratio)),
            h: Math.max(24, Math.round(d.h * ratio)),
            fontSize: d.fontSize ? Math.max(10, Math.round(d.fontSize * ratio)) : undefined,
          });
        }
      },
      onPanResponderRelease: () => {
        dragRef.current = null;
      },
      onPanResponderTerminate: () => {
        dragRef.current = null;
      },
    });

  const hasUncommitted = elements.some((e) => !e.committed);

  const saveDesign = () => {
    if (elements.length === 0) return;
    const designElements: DesignElement[] = elements
      .filter((e) => e.committed)
      .map((e) =>
        e.kind === 'image'
          ? {
              type: 'image' as const,
              src: e.src!,
              x: zone.left + e.x,
              y: zone.top + e.y,
              w: e.w,
              h: e.h,
              rotation: 0,
            }
          : {
              type: 'text' as const,
              text: e.text!,
              font: 'Arial',
              color: e.color ?? '#111111',
              x: zone.left + e.x,
              y: zone.top + e.y,
              w: e.w,
              h: e.h,
              size: e.fontSize ?? 24,
              rotation: 0,
              align: 'center' as const,
            }
      );
    const design = {
      side: 'front' as const,
      garmentColor: '#FFFFFF',
      elements: designElements,
    };

    const selectedColors = colorGroups
      .map((c) => ({ color: c, sizes: qty[c.id] ?? {} }))
      .filter((g) => Object.values(g.sizes).some((v) => v > 0));

    selectedColors.forEach((g, idx) => {
      const colorQty = Object.values(g.sizes).reduce((s, v) => s + v, 0);
      const breakdown = Object.entries(g.sizes)
        .filter(([, v]) => v > 0)
        .map(([size, v]) => `${size}×${v}`)
        .join(' / ');
      store.addLine({
        productId: adultProductId,
        productName: adult?.name ?? 'Custom T-Shirt',
        itemCode: adult?.item_code ?? adultProductId,
        colorEn: g.color.name_en,
        colorZh: g.color.name_zh,
        size: breakdown,
        qty: colorQty,
        unitPriceRmb: unitRmb,
        addons: [],
        design: idx === 0 ? design : null,
        unitWeightG,
      });
    });

    setSaved(true);
    setTimeout(() => {
      setSaved(false);
      onClose();
    }, 900);
  };

  const goStep = (s: number) => {
    if (s >= 3 && !moqMet) return;
    setStep(s);
  };

  if (!visible) return null;

  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <X size={20} color={colors.gray800} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>2D Designer & Bulk Order</Text>
          <View style={{ width: 36 }} />
        </View>

        <ScrollView showsVerticalScrollIndicator={false} bounces={false}>
          {/* Step chips */}
          <View style={styles.stepRow}>
            {STEP_LABELS.map((label, i) => {
              const n = i + 1;
              const locked = n >= 3 && !moqMet;
              return (
                <TouchableOpacity
                  key={label}
                  style={[styles.stepChip, step === n && styles.stepChipActive, locked && styles.stepChipLocked]}
                  onPress={() => goStep(n)}
                  disabled={locked}
                >
                  <Text style={[styles.stepNum, step === n && styles.stepNumActive]}>{n}</Text>
                  <Text style={[styles.stepLabel, step === n && styles.stepLabelActive]} numberOfLines={1}>
                    {label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* White tee canvas with green print zone (always visible) */}
          <View style={styles.canvasWrap}>
            <View style={[styles.canvas, { width: CANVAS_W, height: CANVAS_H }]}>
              <Svg width={CANVAS_W} height={CANVAS_H} style={StyleSheet.absoluteFill} viewBox="0 0 300 352">
                <Path d={TEE_PATH} fill="#FFFFFF" stroke={colors.gray300} strokeWidth={2.5} strokeLinejoin="round" />
                <Ellipse cx={150} cy={27} rx={24} ry={9} fill="none" stroke={colors.gray300} strokeWidth={2} />
                <Path d="M112 14 C124 40 176 40 188 14" fill="none" stroke={colors.gray300} strokeWidth={1.5} />
              </Svg>
              <View
                style={[
                  styles.printZone,
                  {
                    left: zone.left,
                    top: zone.top,
                    width: zone.width,
                    height: zone.height,
                  },
                ]}
              >
                <Text style={styles.zoneLabel}>
                  {selectedPlacement.name} · {selectedPlacement.dims}
                </Text>
                {elements.map((e) => {
                  const isSel = selectedId === e.id && !e.committed;
                  const moveResponder = makeResponder(e, 'move');
                  const resizeResponder = makeResponder(e, 'resize');
                  return (
                    <View
                      key={e.id}
                      style={[
                        styles.element,
                        { left: e.x, top: e.y, width: e.w, height: e.h },
                        isSel && styles.elementSelected,
                      ]}
                      {...moveResponder.panHandlers}
                    >
                      {e.kind === 'image' ? (
                        <img
                          src={e.src}
                          draggable={false}
                          style={{ width: '100%', height: '100%', objectFit: 'contain', pointerEvents: 'none' }}
                        />
                      ) : (
                        <Text
                          style={{
                            color: e.color,
                            fontSize: e.fontSize,
                            fontWeight: '700',
                            textAlign: 'center',
                            width: '100%',
                          }}
                        >
                          {e.text}
                        </Text>
                      )}
                      {isSel && (
                        <View style={styles.resizeHandle} {...resizeResponder.panHandlers}>
                          <View style={styles.resizeHandleDot} />
                        </View>
                      )}
                    </View>
                  );
                })}
              </View>
            </View>
            <Text style={styles.canvasNote}>
              Design preview on a white tee — your order mixes any garment colors; the print applies to all of them.
            </Text>
          </View>

          {/* Step 1: Color swatches with quantity badges */}
          <View style={styles.panel}>
            <Text style={styles.panelTitle}>Step 1 · Choose Colors & Mix Quantities</Text>
            <Text style={styles.panelHint}>
              Tap a color, then set its size quantities in Step 2. Mix as many colors as you like under one design.
            </Text>
            <Text style={styles.groupLabel}>Kids & Adult Colors (sizes 110–150 + S–3XL)</Text>
            <View style={styles.swatchRow}>
              {kidsGroup.map((c) => (
                <Swatch
                  key={c.id}
                  color={c}
                  active={activeColor?.id === c.id}
                  count={colorSubtotal(c.id)}
                  thumb={swatchThumbs[colorGroups.indexOf(c)]}
                  thumbExists={!!(swatchThumbs[colorGroups.indexOf(c)] && thumbExists[swatchThumbs[colorGroups.indexOf(c)]!])}
                  onPress={() => {
                    setActiveColorId(c.id);
                    setStep(2);
                  }}
                />
              ))}
            </View>
            {adultOnlyGroup.length > 0 && (
              <>
                <Text style={styles.groupLabel}>Adult-Only Colors (S–3XL)</Text>
                <View style={styles.swatchRow}>
                  {adultOnlyGroup.map((c) => (
                    <Swatch
                      key={c.id}
                      color={c}
                      active={activeColor?.id === c.id}
                      count={colorSubtotal(c.id)}
                      thumb={swatchThumbs[colorGroups.indexOf(c)]}
                      thumbExists={
                        !!(swatchThumbs[colorGroups.indexOf(c)] && thumbExists[swatchThumbs[colorGroups.indexOf(c)]!])
                      }
                      onPress={() => {
                        setActiveColorId(c.id);
                        setStep(2);
                      }}
                    />
                  ))}
                </View>
              </>
            )}
          </View>

          {/* Step 2: Size & quantity matrix for active color */}
          <View style={styles.panel}>
            <Text style={styles.panelTitle}>Step 2 · Sizes for {activeColor?.name_en}</Text>
            {!activeColor?.hasKidsSizes && (
              <Text style={styles.panelHint}>Adult-only color — kids sizes 110–150 are not available.</Text>
            )}
            {activeColor?.hasKidsSizes && (
              <>
                <Text style={styles.groupLabel}>Kids (110–150)</Text>
                {KIDS_SIZES.map((s) => (
                  <SizeRow key={s} size={s} value={qty[activeColor.id]?.[s] ?? 0} onSet={(v) => setQtyValue(activeColor.id, s, v)} onStep={(d) => stepQty(activeColor.id, s, d)} />
                ))}
              </>
            )}
            <Text style={styles.groupLabel}>Adult (S–3XL)</Text>
            {ADULT_SIZES.map((s) => (
              <SizeRow key={s} size={s} value={qty[activeColor?.id ?? '']?.[s] ?? 0} onSet={(v) => activeColor && setQtyValue(activeColor.id, s, v)} onStep={(d) => activeColor && stepQty(activeColor.id, s, d)} />
            ))}

            {/* Grand total bar */}
            <View style={[styles.totalBar, moqMet && styles.totalBarMet]}>
              <Text style={[styles.totalText, moqMet && styles.totalTextMet]}>
                {moqMet
                  ? `Grand Total ${grandTotal} pcs — custom printing unlocked`
                  : `Mix any colors — reach ${MOQ} pcs total to unlock custom printing (Current: ${grandTotal} / ${MOQ} pcs)`}
              </Text>
              <View style={styles.pillRow}>
                {colorGroups
                  .filter((c) => colorSubtotal(c.id) > 0)
                  .map((c) => (
                    <View key={c.id} style={styles.pill}>
                      <View style={[styles.pillDot, { backgroundColor: c.hex }]} />
                      <Text style={styles.pillText}>
                        {c.name_en} ({colorSubtotal(c.id)})
                      </Text>
                    </View>
                  ))}
              </View>
            </View>
          </View>

          {/* Step 3: Placement selector */}
          <View style={styles.panel}>
            <View style={styles.panelTitleRow}>
              <Text style={styles.panelTitle}>Step 3 · Print Placement</Text>
              {!moqMet && <Lock size={14} color={colors.gray500} />}
            </View>
            {moqMet ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.placementRow}>
                {PLACEMENTS.map((p) => {
                  const active = placement === p.key;
                  return (
                    <TouchableOpacity
                      key={p.key}
                      style={[styles.placementCard, active && styles.placementCardActive]}
                      onPress={() => setPlacement(p.key)}
                    >
                      <View style={styles.miniTee}>
                        <Svg width={44} height={50} viewBox="0 0 300 352">
                          <Path d={TEE_PATH} fill="#FFFFFF" stroke={colors.gray400} strokeWidth={10} />
                          <Rect
                            x={p.zone.xf * 300}
                            y={p.zone.yf * 352}
                            width={p.zone.wf * 300}
                            height={p.zone.hf * 352}
                            fill="rgba(42,157,143,0.5)"
                            stroke="#2A9D8F"
                            strokeWidth={6}
                          />
                        </Svg>
                      </View>
                      <Text style={[styles.placementName, active && styles.placementNameActive]}>{p.name}</Text>
                      <Text style={styles.placementDims}>{p.dims}</Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            ) : (
              <View style={styles.lockBox}>
                <Lock size={16} color={colors.gray500} />
                <Text style={styles.lockText}>Reach {MOQ} pcs total (Step 2) to unlock print placement.</Text>
              </View>
            )}
          </View>

          {/* Step 4/5: Editor controls */}
          <View style={styles.panel}>
            <View style={styles.panelTitleRow}>
              <Text style={styles.panelTitle}>Step 4–5 · Artwork, Text & Save</Text>
              {!moqMet && <Lock size={14} color={colors.gray500} />}
            </View>
            {moqMet ? (
              <>
                <View style={styles.toolRow}>
                  {Platform_web(fileRef, handleFileChange)}
                  <TouchableOpacity style={styles.toolBtn} onPress={() => fileRef.current?.click()}>
                    <Upload size={16} color={colors.white} />
                    <Text style={styles.toolBtnText}>+ Add Image</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.toolBtn}
                    onPress={() => {
                      if (textInput.trim()) addTextElement();
                    }}
                  >
                    <Type size={16} color={colors.white} />
                    <Text style={styles.toolBtnText}>+ Add Text</Text>
                  </TouchableOpacity>
                </View>
                <TextInput
                  style={styles.input}
                  placeholder="Type text to add…"
                  placeholderTextColor={colors.gray500}
                  value={textInput}
                  onChangeText={setTextInput}
                />
                <View style={styles.textColorRow}>
                  {TEXT_COLORS.map((c) => (
                    <TouchableOpacity
                      key={c}
                      style={[styles.colorDot, { backgroundColor: c }, textColor === c && styles.colorDotActive]}
                      onPress={() => setTextColor(c)}
                    />
                  ))}
                </View>
                <View style={styles.editHintRow}>
                  <Info size={13} color={colors.gray500} />
                  <Text style={styles.editHint}>
                    Drag artwork or text to move; drag the green corner handle to resize. Content outside the green
                    print box is clipped away.
                  </Text>
                </View>

                {/* Bottom-left Confirm Edit / bottom-right Save Design */}
                <View style={styles.actionRow}>
                  <TouchableOpacity
                    style={[styles.confirmEditBtn, !selectedId && styles.ctaDisabled]}
                    onPress={confirmEdit}
                    disabled={!selectedId}
                  >
                    <Check size={16} color={colors.white} />
                    <Text style={styles.actionBtnText}>Confirm Edit</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.saveDesignBtn, (elements.length === 0 || hasUncommitted) && styles.ctaDisabled]}
                    onPress={saveDesign}
                    disabled={elements.length === 0 || hasUncommitted}
                  >
                    <Check size={16} color={colors.white} />
                    <Text style={styles.actionBtnText}>{saved ? 'Saved!' : 'Save Design'}</Text>
                  </TouchableOpacity>
                </View>
                {hasUncommitted && (
                  <Text style={styles.commitHint}>Tap an element, then Confirm Edit to lock it before saving.</Text>
                )}
                <Text style={styles.priceLine}>
                  {grandTotal} pcs × {formatLocal(unitRmb, fx, cc.currency, cc.symbol)} /pc ={' '}
                  {formatLocal(grandTotal * unitRmb, fx, cc.currency, cc.symbol)} (excl. shipping)
                </Text>
              </>
            ) : (
              <View style={styles.lockBox}>
                <Lock size={16} color={colors.gray500} />
                <Text style={styles.lockText}>Reach {MOQ} pcs total (Step 2) to unlock the designer canvas.</Text>
              </View>
            )}
          </View>

          <View style={{ height: spacing.xl }} />
        </ScrollView>
      </View>
    </Modal>
  );
}

function Platform_web(
  fileRef: React.RefObject<HTMLInputElement | null>,
  handler: (e: ChangeEvent<HTMLInputElement>) => void
) {
  return (
    <input ref={fileRef} type="file" accept="image/png,image/jpeg" onChange={handler} style={{ display: 'none' }} />
  );
}

function Swatch({
  color,
  active,
  count,
  thumb,
  thumbExists,
  onPress,
}: {
  color: ColorRow;
  active: boolean;
  count: number;
  thumb: string | null;
  thumbExists: boolean;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity style={styles.swatchCell} onPress={onPress}>
      <View style={[styles.swatchRing, active && styles.swatchRingActive]}>
        <View style={[styles.swatch, { backgroundColor: color.hex }]}>
          {thumb && thumbExists && (
            <Image source={{ uri: thumb }} style={styles.swatchImg} resizeMode="cover" />
          )}
        </View>
        {count > 0 && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{count}</Text>
          </View>
        )}
      </View>
      <Text style={[styles.swatchName, active && styles.swatchNameActive]} numberOfLines={1}>
        {color.name_en}
      </Text>
    </TouchableOpacity>
  );
}

function SizeRow({
  size,
  value,
  onSet,
  onStep,
}: {
  size: string;
  value: number;
  onSet: (v: number) => void;
  onStep: (d: number) => void;
}) {
  return (
    <View style={styles.sizeRow}>
      <Text style={styles.sizeLabel}>{size}</Text>
      <View style={styles.stepper}>
        <TouchableOpacity style={styles.stepBtn} onPress={() => onStep(-1)}>
          <Minus size={14} color={colors.gray700} />
        </TouchableOpacity>
        <TextInput
          style={styles.sizeInput}
          keyboardType="numbers-and-punctuation"
          value={String(value)}
          onChangeText={(t) => onSet(parseInt(t.replace(/[^0-9]/g, ''), 10) || 0)}
        />
        <TouchableOpacity style={styles.stepBtn} onPress={() => onStep(1)}>
          <Plus size={14} color={colors.gray700} />
        </TouchableOpacity>
      </View>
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
  closeBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 16, fontWeight: '700', color: colors.gray900 },
  stepRow: {
    flexDirection: 'row',
    backgroundColor: colors.white,
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.sm,
    gap: spacing.xs,
  },
  stepChip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.xs + 2,
    borderRadius: borderRadius.sm,
    backgroundColor: colors.gray100,
    borderWidth: 1,
    borderColor: colors.gray200,
  },
  stepChipActive: { backgroundColor: colors.secondary, borderColor: colors.secondary },
  stepChipLocked: { opacity: 0.5 },
  stepNum: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.gray300,
    color: colors.gray700,
    fontSize: 10,
    fontWeight: '800',
    textAlign: 'center',
    lineHeight: 18,
    overflow: 'hidden',
  },
  stepNumActive: { backgroundColor: 'rgba(255,255,255,0.3)', color: colors.white },
  stepLabel: { fontSize: 9, fontWeight: '700', color: colors.gray600, marginTop: 2 },
  stepLabelActive: { color: colors.white },
  canvasWrap: { alignItems: 'center', paddingVertical: spacing.md, backgroundColor: colors.white },
  canvas: {
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.gray200,
    backgroundColor: colors.gray50,
  },
  printZone: {
    position: 'absolute',
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.success,
    backgroundColor: 'rgba(42,157,143,0.10)',
    overflow: 'hidden',
    borderRadius: 2,
  },
  zoneLabel: {
    position: 'absolute',
    top: 0,
    left: 0,
    fontSize: 8,
    color: colors.success,
    fontWeight: '700',
    backgroundColor: 'rgba(255,255,255,0.85)',
    paddingHorizontal: 3,
    paddingVertical: 1,
    overflow: 'hidden',
  },
  element: { position: 'absolute' },
  elementSelected: { borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.success },
  resizeHandle: {
    position: 'absolute',
    right: -10,
    bottom: -10,
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resizeHandleDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.success,
    borderWidth: 2,
    borderColor: colors.white,
  },
  canvasNote: { fontSize: 11, color: colors.gray500, textAlign: 'center', marginTop: spacing.sm, paddingHorizontal: spacing.md, lineHeight: 15 },
  panel: { backgroundColor: colors.white, padding: spacing.md, marginBottom: spacing.sm },
  panelTitle: { fontSize: 15, fontWeight: '700', color: colors.gray900 },
  panelTitleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  panelHint: { fontSize: 12, color: colors.gray500, lineHeight: 17, marginVertical: spacing.xs },
  groupLabel: { fontSize: 12, fontWeight: '700', color: colors.gray700, marginTop: spacing.sm, marginBottom: spacing.xs },
  swatchRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  swatchCell: { width: 56, alignItems: 'center', gap: 3 },
  swatchRing: {
    width: 46,
    height: 46,
    borderRadius: 23,
    padding: 2,
    borderWidth: 2,
    borderColor: colors.gray300,
    position: 'relative',
  },
  swatchRingActive: { borderColor: colors.primary, borderWidth: 3 },
  swatch: { width: '100%', height: '100%', borderRadius: 21, overflow: 'hidden', borderWidth: 1, borderColor: colors.gray200 },
  swatchImg: { width: '100%', height: '100%' },
  badge: {
    position: 'absolute',
    top: -6,
    right: -6,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#F97316',
    borderWidth: 2,
    borderColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: { color: colors.white, fontSize: 10, fontWeight: '800' },
  swatchName: { fontSize: 9, color: colors.gray600, textAlign: 'center' },
  swatchNameActive: { color: colors.gray900, fontWeight: '700' },
  sizeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray100,
  },
  sizeLabel: { fontSize: 14, fontWeight: '700', color: colors.gray800, minWidth: 36 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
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
  sizeInput: {
    width: 46,
    height: 32,
    borderWidth: 1,
    borderColor: colors.gray300,
    borderRadius: borderRadius.sm,
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '700',
    color: colors.gray900,
    backgroundColor: colors.gray50,
    paddingVertical: 0,
  },
  totalBar: {
    marginTop: spacing.md,
    padding: spacing.sm + 2,
    borderRadius: borderRadius.md,
    backgroundColor: colors.primaryLight,
    gap: spacing.xs,
  },
  totalBarMet: { backgroundColor: 'rgba(42,157,143,0.12)' },
  totalText: { fontSize: 12, fontWeight: '700', color: colors.primary, textAlign: 'center' },
  totalTextMet: { color: colors.success },
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, justifyContent: 'center' },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.white,
    borderRadius: borderRadius.round,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: colors.gray200,
  },
  pillDot: { width: 10, height: 10, borderRadius: 5, borderWidth: 1, borderColor: colors.gray300 },
  pillText: { fontSize: 11, fontWeight: '600', color: colors.gray700 },
  placementRow: { gap: spacing.sm, paddingVertical: spacing.xs },
  placementCard: {
    width: 108,
    alignItems: 'center',
    gap: 4,
    padding: spacing.sm,
    borderRadius: borderRadius.md,
    backgroundColor: colors.gray50,
    borderWidth: 2,
    borderColor: colors.gray200,
  },
  placementCardActive: { borderColor: colors.success, backgroundColor: 'rgba(42,157,143,0.08)' },
  miniTee: { width: 44, height: 50 },
  placementName: { fontSize: 11, fontWeight: '700', color: colors.gray700, textAlign: 'center' },
  placementNameActive: { color: colors.success },
  placementDims: { fontSize: 10, color: colors.gray500 },
  lockBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm + 2,
    borderRadius: borderRadius.md,
    backgroundColor: colors.gray100,
  },
  lockText: { flex: 1, fontSize: 12, color: colors.gray600 },
  toolRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.sm },
  toolBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: colors.secondary,
    paddingVertical: spacing.sm + 2,
    borderRadius: borderRadius.md,
  },
  toolBtnText: { color: colors.white, fontSize: 12, fontWeight: '700' },
  input: {
    borderWidth: 1,
    borderColor: colors.gray300,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    fontSize: 14,
    color: colors.gray900,
    backgroundColor: colors.gray50,
  },
  textColorRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  colorDot: { width: 24, height: 24, borderRadius: 12, borderWidth: 1, borderColor: colors.gray300 },
  colorDotActive: { borderWidth: 3, borderColor: colors.primary },
  editHintRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 4, marginTop: spacing.sm },
  editHint: { flex: 1, fontSize: 11, color: colors.gray500, lineHeight: 15 },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  confirmEditBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: colors.grace,
    paddingVertical: spacing.sm + 4,
    borderRadius: borderRadius.round,
  },
  saveDesignBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: colors.success,
    paddingVertical: spacing.sm + 4,
    borderRadius: borderRadius.round,
  },
  actionBtnText: { color: colors.white, fontWeight: '700', fontSize: 13 },
  commitHint: { fontSize: 11, color: colors.primary, marginTop: spacing.xs, textAlign: 'center' },
  priceLine: { fontSize: 12, fontWeight: '600', color: colors.gray700, textAlign: 'center', marginTop: spacing.sm },
  ctaDisabled: { backgroundColor: colors.gray400 },
});
