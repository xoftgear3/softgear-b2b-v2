import { useMemo, useRef, useState, type ReactElement } from 'react';
import type { ChangeEvent } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Platform,
  Dimensions,
  PanResponder,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Svg, { Path, Ellipse, Rect } from 'react-native-svg';
import {
  ChevronLeft,
  Upload,
  Type,
  Layers,
  Download,
  Check,
  Trash2,
  ArrowUp,
  ArrowDown,
  Ruler,
  Palette,
  Sparkles,
} from 'lucide-react-native';
import { colors, spacing, borderRadius } from '@/constants/theme';
import { useStore } from '@/context/store';
import { useCatalog } from '@/lib/useCatalog';
import { formatLocal } from '@/lib/pricing';
import { countryByCode, type SizeRow } from '@/lib/types';

const { width: SCREEN_W } = Dimensions.get('window');
const CANVAS_W = Math.min(SCREEN_W - 48, 340);
const CANVAS_H = Math.round(CANVAS_W * 1.25);

type Zone = 'front' | 'back' | 'left-chest';

const ZONE_RECTS: Record<Zone, { xf: number; yf: number; wf: number; hf: number }> = {
  front: { xf: 0.3, yf: 0.2, wf: 0.4, hf: 0.3 },
  back: { xf: 0.27, yf: 0.17, wf: 0.46, hf: 0.36 },
  'left-chest': { xf: 0.34, yf: 0.23, wf: 0.13, hf: 0.13 },
};

const ZONE_LABELS: Record<Zone, string> = {
  front: 'FRONT PRINT AREA',
  back: 'BACK PRINT AREA',
  'left-chest': 'LEFT CHEST EMBROIDERY',
};

type Element =
  | { id: string; type: 'image'; src: string; x: number; y: number; w: number; h: number; rotation: number }
  | {
      id: string;
      type: 'text';
      text: string;
      font: string;
      color: string;
      x: number;
      y: number;
      w: number;
      h: number;
      size: number;
      rotation: number;
      align: 'left' | 'center' | 'right';
    };

type CraftMethod = {
  code: string;
  name: string;
  priceRmb: number;
  moq: number;
  placement: Zone;
};

const DEFAULT_METHODS: CraftMethod[] = [
  { code: 'SCREEN', name: 'Screen Printing', priceRmb: 8, moq: 31, placement: 'front' },
  { code: 'EMB', name: 'Embroidery', priceRmb: 12, moq: 31, placement: 'left-chest' },
  { code: 'GLOW', name: 'Glow / Night Print', priceRmb: 15, moq: 200, placement: 'front' },
  { code: 'BACK', name: 'Back Print', priceRmb: 10, moq: 31, placement: 'back' },
];

const FALLBACK_SIZES: SizeRow[] = [
  { label: 'S', height: '165–170 cm' },
  { label: 'M', height: '170–175 cm' },
  { label: 'L', height: '175–180 cm' },
  { label: 'XL', height: '180–185 cm' },
  { label: '2XL', height: '185–190 cm' },
  { label: '3XL', height: '190–195 cm' },
];

const FONT_OPTIONS = ['Impact', 'Georgia', 'Courier New', 'Arial', 'Verdana'];
const TEXT_COLORS = ['#111111', '#FFFFFF', '#C0282C', '#2448A8', '#F7D716', '#2C5A3C'];

const STEPS: { key: 'sizes' | 'craft' | 'print'; num: number; label: string; icon: ReactElement }[] = [
  { key: 'sizes', num: 1, label: 'Sizes & Qty', icon: <Ruler size={14} color={colors.white} /> },
  { key: 'craft', num: 2, label: 'Craft & Pricing', icon: <Palette size={14} color={colors.white} /> },
  { key: 'print', num: 3, label: 'Print Zone', icon: <Sparkles size={14} color={colors.white} /> },
];

const TEE_PATH =
  'M112 18 L92 26 L38 62 L16 112 L58 132 L74 104 L74 332 L226 332 L226 104 L242 132 L284 112 L262 62 L208 26 L188 18 C176 42 124 42 112 18 Z';
const SWEAT_PATH =
  'M114 18 L88 28 L34 66 L14 148 L56 162 L72 128 L72 322 Q72 338 88 338 L212 338 Q228 338 228 322 L228 128 L244 162 L286 148 L266 66 L212 28 L186 18 C174 44 126 44 114 18 Z';

function zoneRect(zone: Zone) {
  const z = ZONE_RECTS[zone];
  return {
    left: z.xf * CANVAS_W,
    top: z.yf * CANVAS_H,
    width: z.wf * CANVAS_W,
    height: z.hf * CANVAS_H,
  };
}

export default function DesignerScreen() {
  const router = useRouter();
  const { productId, colorEn, hex } = useLocalSearchParams<{
    productId: string;
    colorEn: string;
    hex: string;
  }>();
  const store = useStore();
  const { products, addons } = useCatalog();

  const [step, setStep] = useState<'sizes' | 'craft' | 'print'>('sizes');
  const [side, setSide] = useState<'front' | 'back'>('front');
  const [craftCode, setCraftCode] = useState<string | null>(null);
  const [qtyBySize, setQtyBySize] = useState<Record<string, number>>({});
  const [elementsBySide, setElementsBySide] = useState<Record<'front' | 'back', Element[]>>({
    front: [],
    back: [],
  });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [textInput, setTextInput] = useState('');
  const [textFont, setTextFont] = useState(FONT_OPTIONS[0]);
  const [textColor, setTextColor] = useState(TEXT_COLORS[0]);
  const [saved, setSaved] = useState(false);
  const [toolTab, setToolTab] = useState<'upload' | 'text' | 'layers'>('upload');
  const fileRef = useRef<HTMLInputElement | null>(null);

  const garmentColor = (hex as string) || '#FFFFFF';

  const product = useMemo(() => {
    const found = products.find((p) => p.id === productId);
    if (found) return found;
    return {
      id: productId ?? 'DEMO',
      item_code: productId ?? 'DEMO',
      name: 'Custom Garment',
      base_price_rmb: 45,
      unit_weight_g: 220,
      moq: 31,
      sizes: FALLBACK_SIZES,
    };
  }, [products, productId]);

  const craftMethods: CraftMethod[] = useMemo(() => {
    if (addons.length > 0) {
      return addons.map((a) => {
        const p = (a.placement_en || '').toLowerCase();
        const placement: Zone = p.includes('back')
          ? 'back'
          : p.includes('chest') || p.includes('embroid')
            ? 'left-chest'
            : 'front';
        return { code: a.code, name: a.name_en, priceRmb: a.price_rmb, moq: a.moq, placement };
      });
    }
    return DEFAULT_METHODS;
  }, [addons]);

  const sizes: SizeRow[] = (product.sizes as SizeRow[] | undefined)?.length
    ? (product.sizes as SizeRow[])
    : FALLBACK_SIZES;
  const moq = product.moq ?? 31;
  const totalQty = Object.values(qtyBySize).reduce((s, v) => s + v, 0);
  const moqMet = totalQty >= moq;

  const cc = countryByCode(store.country);
  const fx = store.fx;
  const unitRmb = product.base_price_rmb * fx.crafting_buffer;

  const activeElements = elementsBySide[side];
  const selected = activeElements.find((e) => e.id === selectedId) ?? null;
  const selectedMethod = craftMethods.find((m) => m.code === craftCode) ?? null;
  const activeZone: Zone = side === 'back' ? 'back' : selectedMethod?.placement ?? 'front';

  const isSweatshirt = (() => {
    const s = `${productId ?? ''} ${product.name}`.toLowerCase();
    return s.includes('89000') || s.includes('m015') || s.includes('sweat') || s.includes('hood');
  })();

  const setQty = (size: string, delta: number) => {
    setQtyBySize((prev) => {
      const next = Math.max(0, (prev[size] ?? 0) + delta);
      return { ...prev, [size]: next };
    });
  };

  const addImageElement = (dataUrl: string) => {
    const r = zoneRect(activeZone);
    const el: Element = {
      id: `img-${Date.now()}`,
      type: 'image',
      src: dataUrl,
      x: r.left + r.width * 0.15,
      y: r.top + r.height * 0.15,
      w: Math.min(120, r.width * 0.5),
      h: Math.min(120, r.height * 0.5),
      rotation: 0,
    };
    setElementsBySide((prev) => ({ ...prev, [side]: [...prev[side], el] }));
    setSelectedId(el.id);
    setStep('print');
  };

  const addTextElement = () => {
    if (!textInput.trim()) return;
    const r = zoneRect(activeZone);
    const el: Element = {
      id: `txt-${Date.now()}`,
      type: 'text',
      text: textInput.trim(),
      font: textFont,
      color: textColor,
      x: r.left + r.width * 0.15,
      y: r.top + r.height * 0.35,
      w: r.width * 0.7,
      h: 32,
      size: 24,
      rotation: 0,
      align: 'center',
    };
    setElementsBySide((prev) => ({ ...prev, [side]: [...prev[side], el] }));
    setTextInput('');
    setSelectedId(el.id);
    setStep('print');
  };

  const updateElement = (id: string, patch: Partial<Element>) => {
    setElementsBySide((prev) => ({
      ...prev,
      [side]: prev[side].map((e) => (e.id === id ? ({ ...e, ...patch } as Element) : e)),
    }));
  };

  const deleteSelected = () => {
    setElementsBySide((prev) => ({ ...prev, [side]: prev[side].filter((e) => e.id !== selectedId) }));
    setSelectedId(null);
  };

  const moveLayer = (dir: -1 | 1) => {
    setElementsBySide((prev) => {
      const list = prev[side];
      const idx = list.findIndex((e) => e.id === selectedId);
      const target = idx + dir;
      if (idx < 0 || target < 0 || target >= list.length) return prev;
      const next = [...list];
      [next[idx], next[target]] = [next[target], next[idx]];
      return { ...prev, [side]: next };
    });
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

  const selectCraft = (m: CraftMethod) => {
    if (totalQty < m.moq) return;
    setCraftCode(m.code);
    setSide(m.placement === 'back' ? 'back' : 'front');
  };

  // drag/resize gesture state shared by all element responders
  const dragRef = useRef<{
    id: string;
    mode: 'move' | 'resize';
    startX: number;
    startY: number;
    x: number;
    y: number;
    w: number;
    h: number;
    size: number;
    isText: boolean;
  } | null>(null);

  const makeResponder = (el: Element, mode: 'move' | 'resize') =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onStartShouldSetPanResponderCapture: () => false,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        setSelectedId(el.id);
        dragRef.current = {
          id: el.id,
          mode,
          startX: 0,
          startY: 0,
          x: el.x,
          y: el.y,
          w: el.w,
          h: el.h,
          size: el.type === 'text' ? el.size : 0,
          isText: el.type === 'text',
        };
      },
      onPanResponderMove: (_e, g) => {
        const d = dragRef.current;
        if (!d || d.id !== el.id) return;
        if (d.mode === 'move') {
          const nx = Math.min(Math.max(0, d.x + g.dx), CANVAS_W - d.w);
          const ny = Math.min(Math.max(0, d.y + g.dy), CANVAS_H - d.h);
          updateElement(el.id, { x: Math.round(nx), y: Math.round(ny) });
        } else {
          const ratio = Math.min(Math.max((d.w + g.dx) / d.w, 0.3), 3);
          if (d.isText) {
            const el0 = el as Extract<Element, { type: 'text' }>;
            updateElement(el.id, {
              w: Math.round(d.w * ratio),
              h: Math.round(d.h * ratio),
              size: Math.min(96, Math.max(10, Math.round(d.size * ratio))),
            } as Partial<Element>);
          } else {
            updateElement(el.id, {
              w: Math.max(30, Math.round(d.w * ratio)),
              h: Math.max(30, Math.round(d.h * ratio)),
            } as Partial<Element>);
          }
        }
      },
      onPanResponderRelease: () => {
        dragRef.current = null;
      },
      onPanResponderTerminate: () => {
        dragRef.current = null;
      },
    });

  const saveDesignPng = () => {
    if (Platform.OS !== 'web') return;
    const canvas = document.createElement('canvas');
    canvas.width = CANVAS_W;
    canvas.height = CANVAS_H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = garmentColor;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    activeElements.forEach((e) => {
      ctx.save();
      ctx.translate(e.x + e.w / 2, e.y + e.h / 2);
      ctx.rotate((e.rotation * Math.PI) / 180);
      if (e.type === 'image') {
        const img = new Image();
        img.src = e.src;
        ctx.drawImage(img, -e.w / 2, -e.h / 2, e.w, e.h);
      } else {
        ctx.fillStyle = e.color;
        ctx.font = `700 ${e.size}px ${e.font}`;
        ctx.textAlign = e.align as CanvasTextAlign;
        ctx.fillText(e.text, 0, 0);
      }
      ctx.restore();
    });

    const link = document.createElement('a');
    link.download = `softgear-design-${side}-${Date.now()}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  const confirmDesign = () => {
    if (activeElements.length === 0) return;
    store.setPendingDesign({
      side,
      garmentColor,
      elements: activeElements.map((e) =>
        e.type === 'image'
          ? { type: 'image', src: e.src, x: e.x, y: e.y, w: e.w, h: e.h, rotation: e.rotation }
          : {
              type: 'text',
              text: e.text,
              font: e.font,
              color: e.color,
              x: e.x,
              y: e.y,
              w: e.w,
              h: e.h,
              size: e.size,
              rotation: e.rotation,
              align: e.align,
            }
      ),
    });
    setSaved(true);
    setTimeout(() => router.back(), 700);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <ChevronLeft size={22} color={colors.gray800} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>2D Apparel Designer</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} bounces={false}>
        {/* Garment preview */}
        <View style={styles.canvasWrap}>
          <View style={[styles.canvas, { backgroundColor: colors.gray50 }]}>
            <Svg width={CANVAS_W} height={CANVAS_H} style={StyleSheet.absoluteFill} viewBox="0 0 300 350" preserveAspectRatio="xMidYMid meet">
              <Path
                d={isSweatshirt ? SWEAT_PATH : TEE_PATH}
                fill={garmentColor}
                stroke={colors.gray400}
                strokeWidth={2.5}
                strokeLinejoin="round"
              />
              <Ellipse cx={150} cy={30} rx={isSweatshirt ? 26 : 24} ry={isSweatshirt ? 11 : 9} fill="none" stroke={colors.gray400} strokeWidth={2} />
              <Rect
                x={74}
                y={isSweatshirt ? 322 : 316}
                width={152}
                height={16}
                fill="rgba(0,0,0,0.07)"
              />
            </Svg>

            {/* Print zones */}
            {(['front', 'back'] as Zone[]).map((z) => {
              const isActive = activeZone === z;
              const r = zoneRect(z);
              return (
                <View
                  key={z}
                  style={[
                    styles.zone,
                    r,
                    isActive ? styles.zoneActive : styles.zoneIdle,
                  ]}
                  pointerEvents="none"
                >
                  {isActive && <Text style={styles.zoneLabel}>{ZONE_LABELS[z]}</Text>}
                </View>
              );
            })}
            {activeZone === 'left-chest' && (
              <View style={[styles.zone, styles.zoneActive, zoneRect('left-chest')]} pointerEvents="none">
                <Text style={styles.zoneLabel}>{ZONE_LABELS['left-chest']}</Text>
              </View>
            )}

            {/* Draggable / resizable elements */}
            {activeElements.map((e) => {
              const isSel = selectedId === e.id;
              const moveResponder = makeResponder(e, 'move');
              const resizeResponder = makeResponder(e, 'resize');
              return (
                <View
                  key={e.id}
                  style={[
                    styles.el,
                    {
                      left: e.x,
                      top: e.y,
                      width: e.w,
                      height: e.h,
                      transform: [{ rotate: `${e.rotation}deg` }],
                      borderStyle: 'dashed',
                      borderWidth: isSel ? 2 : 0,
                      borderColor: colors.success,
                    },
                  ]}
                  {...moveResponder.panHandlers}
                >
                  {e.type === 'image' ? (
                    <img src={e.src} draggable={false} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                  ) : (
                    <Text
                      style={{
                        color: e.color,
                        fontFamily: e.font,
                        fontSize: e.size,
                        fontWeight: '700',
                        textAlign: e.align,
                        width: '100%',
                      }}
                    >
                      {e.text}
                    </Text>
                  )}
                  {isSel && (
                    <View
                      style={styles.resizeHandle}
                      {...resizeResponder.panHandlers}
                    >
                      <View style={styles.resizeHandleDot} />
                    </View>
                  )}
                </View>
              );
            })}
          </View>

          {/* Front/Back toggle */}
          <View style={styles.sideToggle}>
            {(['front', 'back'] as const).map((s) => (
              <TouchableOpacity
                key={s}
                style={[styles.sideChip, side === s && styles.sideChipActive]}
                onPress={() => setSide(s)}
              >
                <Text style={[styles.sideChipText, side === s && styles.sideChipTextActive]}>
                  {s === 'front' ? 'Front' : 'Back'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Step indicator */}
        <View style={styles.stepRow}>
          {STEPS.map((s) => {
            const active = step === s.key;
            return (
              <TouchableOpacity
                key={s.key}
                style={[styles.stepChip, active && styles.stepChipActive]}
                onPress={() => setStep(s.key)}
              >
                <View style={[styles.stepNum, active && styles.stepNumActive]}>
                  {active ? s.icon : <Text style={styles.stepNumText}>{s.num}</Text>}
                </View>
                <Text style={[styles.stepLabel, active && styles.stepLabelActive]}>{s.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Step 1: Sizes & Quantity */}
        {step === 'sizes' && (
          <View style={styles.panel}>
            <Text style={styles.panelTitle}>Step 1 · Sizes & Quantity</Text>
            <Text style={styles.panelHint}>
              Combine sizes freely toward the {moq}-pc MOQ. Final quantities are confirmed at checkout.
            </Text>
            {sizes.map((s) => (
              <View key={s.label} style={styles.sizeRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.sizeLabel}>{s.label}</Text>
                  <Text style={styles.sizeHeight}>{s.height}</Text>
                </View>
                <View style={styles.stepper}>
                  <TouchableOpacity style={styles.stepBtn} onPress={() => setQty(s.label, -1)}>
                    <Text style={styles.stepBtnText}>–</Text>
                  </TouchableOpacity>
                  <Text style={styles.stepValue}>{qtyBySize[s.label] ?? 0}</Text>
                  <TouchableOpacity style={styles.stepBtn} onPress={() => setQty(s.label, +1)}>
                    <Text style={styles.stepBtnText}>+</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
            <View style={[styles.moqBanner, moqMet ? styles.moqBannerMet : null]}>
              <Text style={[styles.moqText, moqMet && styles.moqTextMet]}>
                {moqMet
                  ? `MOQ reached — ${totalQty} pcs`
                  : `${totalQty} / ${moq} pcs — add ${moq - totalQty} more to reach the MOQ`}
              </Text>
            </View>
          </View>
        )}

        {/* Step 2: Craft & Pricing */}
        {step === 'craft' && (
          <View style={styles.panel}>
            <Text style={styles.panelTitle}>Step 2 · Craft & Pricing</Text>
            <Text style={styles.panelHint}>
              Pick a print or finishing method — the matching print zone lights up in Step 3.
            </Text>
            {craftMethods.map((m) => {
              const locked = totalQty < m.moq;
              const active = craftCode === m.code;
              return (
                <TouchableOpacity
                  key={m.code}
                  style={[styles.craftRow, active && styles.craftRowActive, locked && styles.craftRowLocked]}
                  onPress={() => selectCraft(m)}
                  disabled={locked}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.craftName, active && styles.craftNameActive]}>{m.name}</Text>
                    <Text style={styles.craftMeta}>
                      +{formatLocal(m.priceRmb, fx, cc.currency, cc.symbol)} / pc · MOQ {m.moq} pcs ·{' '}
                      {m.placement === 'left-chest' ? 'left chest' : `${m.placement} print`}
                    </Text>
                  </View>
                  <Text style={[styles.craftState, active && styles.craftStateActive]}>
                    {locked ? `Unlocks at ${m.moq}` : active ? 'Selected' : 'Select'}
                  </Text>
                </TouchableOpacity>
              );
            })}
            <View style={styles.tierCard}>
              <Text style={styles.tierTitle}>Bulk pricing (per piece, in {cc.currency})</Text>
              {[
                { label: `${moq}–199 pcs`, disc: 0 },
                { label: '200–899 pcs', disc: 0.05 },
                { label: '900+ pcs', disc: 0.1 },
              ].map((t) => (
                <View key={t.label} style={styles.tierRow}>
                  <Text style={styles.tierRange}>{t.label}</Text>
                  <Text style={styles.tierPrice}>
                    {formatLocal(unitRmb * (1 - t.disc), fx, cc.currency, cc.symbol)}
                    {t.disc > 0 ? ` · −${Math.round(t.disc * 100)}%` : ''}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Step 3: Print Zone tools */}
        {step === 'print' && (
          <View style={styles.panel}>
            <Text style={styles.panelTitle}>Step 3 · Print Zone</Text>
            <Text style={styles.panelHint}>
              Drag artwork or text to move it. Drag the green corner handle to resize. Tap an element to select it.
            </Text>
            <View style={styles.tabRow}>
              {(
                [
                  ['upload', 'Upload Artwork', <Upload key="u" size={16} color={colors.white} />],
                  ['text', 'Add Text', <Type key="t" size={16} color={colors.white} />],
                  ['layers', 'Layers', <Layers key="l" size={16} color={colors.white} />],
                ] as const
              ).map(([k, label, icon]) => (
                <TouchableOpacity
                  key={k}
                  style={[styles.tabBtn, toolTab === k && styles.tabBtnActive]}
                  onPress={() => setToolTab(k)}
                >
                  {icon}
                  <Text style={[styles.tabBtnText, toolTab === k && styles.tabBtnTextActive]}>{label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {toolTab === 'upload' && (
              <View style={{ gap: spacing.md }}>
                {Platform.OS === 'web' && (
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/png,image/jpeg"
                    onChange={handleFileChange}
                    style={{ display: 'none' }}
                  />
                )}
                <TouchableOpacity style={styles.actionBtn} onPress={() => fileRef.current?.click()}>
                  <Upload size={18} color={colors.white} />
                  <Text style={styles.actionBtnText}>Choose Artwork File</Text>
                </TouchableOpacity>
              </View>
            )}

            {toolTab === 'text' && (
              <View style={{ gap: spacing.md }}>
                <TextInput
                  style={styles.input}
                  placeholder="Type your text…"
                  placeholderTextColor={colors.gray500}
                  value={textInput}
                  onChangeText={setTextInput}
                />
                <View style={styles.fontRow}>
                  {FONT_OPTIONS.map((f) => (
                    <TouchableOpacity
                      key={f}
                      style={[styles.fontChip, textFont === f && styles.fontChipActive]}
                      onPress={() => setTextFont(f)}
                    >
                      <Text style={[styles.fontChipText, textFont === f && styles.fontChipTextActive]}>{f}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <View style={styles.colorRow}>
                  {TEXT_COLORS.map((c) => (
                    <TouchableOpacity
                      key={c}
                      style={[styles.colorDot, { backgroundColor: c }, textColor === c && styles.colorDotActive]}
                      onPress={() => setTextColor(c)}
                    />
                  ))}
                </View>
                <TouchableOpacity style={styles.actionBtn} onPress={addTextElement}>
                  <Type size={18} color={colors.white} />
                  <Text style={styles.actionBtnText}>Add Text Element</Text>
                </TouchableOpacity>
              </View>
            )}

            {toolTab === 'layers' && (
              <View style={{ gap: spacing.md }}>
                {activeElements.length === 0 && <Text style={styles.panelHint}>No elements on the {side} yet.</Text>}
                {activeElements.map((e, i) => (
                  <View key={e.id} style={[styles.layerRow, selectedId === e.id && styles.layerRowActive]}>
                    <TouchableOpacity style={{ flex: 1 }} onPress={() => setSelectedId(e.id)}>
                      <Text style={styles.layerText} numberOfLines={1}>
                        {i + 1}. {e.type === 'text' ? e.text : 'Artwork'}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => moveLayer(-1)}>
                      <ArrowUp size={16} color={colors.gray600} />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => moveLayer(1)}>
                      <ArrowDown size={16} color={colors.gray600} />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={deleteSelected}>
                      <Trash2 size={16} color={colors.error} />
                    </TouchableOpacity>
                  </View>
                ))}
                {selected && (
                  <View style={{ gap: spacing.sm }}>
                    {selected.type === 'text' && (
                      <>
                        <Text style={styles.panelHint}>Font size: {Math.round(selected.size)}px</Text>
                        <View style={styles.stepperRow}>
                          <TouchableOpacity
                            style={styles.stepperBtn}
                            onPress={() => updateElement(selected.id, { size: Math.max(10, selected.size - 2) } as Partial<Element>)}
                          >
                            <Text style={styles.stepBtnText}>–</Text>
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={styles.stepperBtn}
                            onPress={() => updateElement(selected.id, { size: Math.min(96, selected.size + 2) } as Partial<Element>)}
                          >
                            <Text style={styles.stepBtnText}>+</Text>
                          </TouchableOpacity>
                        </View>
                      </>
                    )}
                    <Text style={styles.panelHint}>Rotate: {Math.round(selected.rotation)}°</Text>
                    <View style={styles.stepperRow}>
                      <TouchableOpacity
                        style={styles.stepperBtn}
                        onPress={() => updateElement(selected.id, { rotation: selected.rotation - 5 } as Partial<Element>)}
                      >
                        <Text style={styles.stepBtnText}>↺</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.stepperBtn}
                        onPress={() => updateElement(selected.id, { rotation: selected.rotation + 5 } as Partial<Element>)}
                      >
                        <Text style={styles.stepBtnText}>↻</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                )}
              </View>
            )}
          </View>
        )}

        {/* Action Buttons */}
        <View style={styles.actionRow}>
          <TouchableOpacity
            style={[styles.saveBtn, activeElements.length === 0 && styles.ctaDisabled]}
            onPress={saveDesignPng}
            disabled={activeElements.length === 0}
          >
            <Download size={18} color={colors.white} />
            <Text style={styles.saveBtnText}>Save Design Image</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.confirmBtn, activeElements.length === 0 && styles.ctaDisabled]}
            onPress={confirmDesign}
            disabled={activeElements.length === 0}
          >
            <Check size={18} color={colors.white} />
            <Text style={styles.confirmBtnText}>{saved ? 'Attached' : 'Confirm & Attach to Order'}</Text>
          </TouchableOpacity>
        </View>

        <View style={{ height: spacing.xl }} />
      </ScrollView>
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
  canvasWrap: { alignItems: 'center', paddingVertical: spacing.md, backgroundColor: colors.white },
  canvas: {
    width: CANVAS_W,
    height: CANVAS_H,
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.gray200,
    backgroundColor: colors.gray50,
  },
  zone: { position: 'absolute', borderRadius: borderRadius.sm },
  zoneIdle: { borderWidth: 1, borderStyle: 'dashed', borderColor: colors.gray300 },
  zoneActive: { borderWidth: 2, borderStyle: 'dashed', borderColor: colors.success, backgroundColor: 'rgba(42,157,143,0.07)' },
  zoneLabel: {
    position: 'absolute',
    top: -16,
    left: 0,
    fontSize: 9,
    color: colors.success,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  el: { position: 'absolute' },
  resizeHandle: {
    position: 'absolute',
    right: -12,
    bottom: -12,
    width: 26,
    height: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resizeHandleDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.success,
    borderWidth: 2,
    borderColor: colors.white,
  },
  sideToggle: { flexDirection: 'row', justifyContent: 'center', gap: spacing.sm, paddingVertical: spacing.md, backgroundColor: colors.white },
  sideChip: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.round,
    backgroundColor: colors.gray100,
    borderWidth: 1,
    borderColor: colors.gray300,
  },
  sideChipActive: { backgroundColor: colors.secondary, borderColor: colors.secondary },
  sideChipText: { fontSize: 13, fontWeight: '600', color: colors.gray700 },
  sideChipTextActive: { color: colors.white },
  stepRow: {
    flexDirection: 'row',
    backgroundColor: colors.white,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  stepChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: spacing.sm + 2,
    borderRadius: borderRadius.md,
    backgroundColor: colors.gray100,
    borderWidth: 1,
    borderColor: colors.gray200,
  },
  stepChipActive: { backgroundColor: colors.secondary, borderColor: colors.secondary },
  stepNum: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.gray300,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumActive: { backgroundColor: 'rgba(255,255,255,0.25)' },
  stepNumText: { fontSize: 11, fontWeight: '800', color: colors.gray700 },
  stepLabel: { fontSize: 11, fontWeight: '700', color: colors.gray600 },
  stepLabelActive: { color: colors.white },
  panel: { backgroundColor: colors.white, padding: spacing.md, marginBottom: spacing.sm },
  panelTitle: { fontSize: 15, fontWeight: '700', color: colors.gray900, marginBottom: 4 },
  panelHint: { fontSize: 12, color: colors.gray500, lineHeight: 17, marginBottom: spacing.sm },
  sizeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.xs + 2,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray100,
  },
  sizeLabel: { fontSize: 15, fontWeight: '700', color: colors.gray800 },
  sizeHeight: { fontSize: 11, color: colors.gray500 },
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
  stepValue: { fontSize: 16, fontWeight: '700', color: colors.gray900, minWidth: 28, textAlign: 'center' },
  stepBtnText: { fontSize: 18, color: colors.gray800, fontWeight: '700' },
  moqBanner: {
    marginTop: spacing.md,
    padding: spacing.sm + 2,
    borderRadius: borderRadius.md,
    backgroundColor: colors.primaryLight,
  },
  moqBannerMet: { backgroundColor: 'rgba(42,157,143,0.12)' },
  moqText: { fontSize: 12, fontWeight: '700', color: colors.primary, textAlign: 'center' },
  moqTextMet: { color: colors.success },
  craftRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm + 2,
    borderRadius: borderRadius.md,
    backgroundColor: colors.gray50,
    borderWidth: 1,
    borderColor: colors.gray200,
    marginBottom: spacing.sm,
  },
  craftRowActive: { backgroundColor: colors.primaryLight, borderColor: colors.primary },
  craftRowLocked: { opacity: 0.55 },
  craftName: { fontSize: 14, fontWeight: '700', color: colors.gray800 },
  craftNameActive: { color: colors.primary },
  craftMeta: { fontSize: 11, color: colors.gray500, marginTop: 2 },
  craftState: { fontSize: 11, fontWeight: '700', color: colors.gray600 },
  craftStateActive: { color: colors.primary },
  tierCard: {
    marginTop: spacing.sm,
    padding: spacing.sm + 2,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.gray200,
    backgroundColor: colors.gray50,
  },
  tierTitle: { fontSize: 13, fontWeight: '700', color: colors.gray800, marginBottom: spacing.xs },
  tierRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 3 },
  tierRange: { fontSize: 12, color: colors.gray600 },
  tierPrice: { fontSize: 12, fontWeight: '700', color: colors.primary },
  tabRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.md,
    backgroundColor: colors.gray100,
  },
  tabBtnActive: { backgroundColor: colors.secondary },
  tabBtnText: { fontSize: 11, fontWeight: '600', color: colors.gray700 },
  tabBtnTextActive: { color: colors.white },
  input: {
    borderWidth: 1,
    borderColor: colors.gray300,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    fontSize: 15,
    color: colors.gray900,
    backgroundColor: colors.gray50,
  },
  fontRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  fontChip: {
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs + 2,
    borderRadius: borderRadius.round,
    backgroundColor: colors.gray50,
    borderWidth: 1,
    borderColor: colors.gray300,
  },
  fontChipActive: { backgroundColor: colors.secondary, borderColor: colors.secondary },
  fontChipText: { fontSize: 12, color: colors.gray700 },
  fontChipTextActive: { color: colors.white },
  colorRow: { flexDirection: 'row', gap: spacing.sm },
  colorDot: { width: 28, height: 28, borderRadius: 14, borderWidth: 1, borderColor: colors.gray300 },
  colorDotActive: { borderWidth: 3, borderColor: colors.primary },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.secondary,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.round,
  },
  actionBtnText: { color: colors.white, fontWeight: '700', fontSize: 14 },
  layerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm + 2,
    paddingHorizontal: spacing.sm,
    borderRadius: borderRadius.md,
    backgroundColor: colors.gray50,
  },
  layerRowActive: { backgroundColor: colors.primaryLight },
  layerText: { fontSize: 13, color: colors.gray800, flex: 1 },
  stepperRow: { flexDirection: 'row', gap: spacing.md },
  stepperBtn: {
    width: 44,
    height: 36,
    borderRadius: borderRadius.sm,
    backgroundColor: colors.gray100,
    borderWidth: 1,
    borderColor: colors.gray300,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionRow: { paddingHorizontal: spacing.md, gap: spacing.sm, marginBottom: spacing.xl },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.grace,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.round,
  },
  saveBtnText: { color: colors.white, fontWeight: '700', fontSize: 15 },
  confirmBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.success,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.round,
  },
  confirmBtnText: { color: colors.white, fontWeight: '700', fontSize: 15 },
  ctaDisabled: { backgroundColor: colors.gray400 },
});
