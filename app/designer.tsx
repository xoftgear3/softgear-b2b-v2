import { useRef, useState } from 'react';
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
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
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
} from 'lucide-react-native';
import { colors, spacing, borderRadius } from '@/constants/theme';
import { useStore } from '@/context/store';

const { width: SCREEN_W } = Dimensions.get('window');
const CANVAS_W = Math.min(SCREEN_W - 48, 360);
const CANVAS_H = CANVAS_W * 1.25;
const PRINT_BOX = { x: CANVAS_W * 0.22, y: CANVAS_H * 0.22, w: CANVAS_W * 0.56, h: CANVAS_H * 0.4 };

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

const FONT_OPTIONS = ['Impact', 'Georgia', 'Courier New', 'Arial', 'Verdana'];
const TEXT_COLORS = ['#111111', '#FFFFFF', '#C0282C', '#2448A8', '#F7D716', '#2C5A3C'];

export default function DesignerScreen() {
  const router = useRouter();
  const { productId, colorEn, hex } = useLocalSearchParams<{
    productId: string;
    colorEn: string;
    hex: string;
  }>();
  const store = useStore();

  const [side, setSide] = useState<'front' | 'back'>('front');
  const [tab, setTab] = useState<'upload' | 'text' | 'layers'>('upload');
  const [elements, setElements] = useState<Element[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [textInput, setTextInput] = useState('');
  const [textFont, setTextFont] = useState(FONT_OPTIONS[0]);
  const [textColor, setTextColor] = useState(TEXT_COLORS[0]);
  const [saved, setSaved] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const garmentColor = (hex as string) || '#FFFFFF';

  const addImageElement = (dataUrl: string) => {
    const el: Element = {
      id: `img-${Date.now()}`,
      type: 'image',
      src: dataUrl,
      x: PRINT_BOX.x + 20,
      y: PRINT_BOX.y + 20,
      w: 120,
      h: 120,
      rotation: 0,
    };
    setElements((prev) => [...prev, el]);
    setSelectedId(el.id);
  };

  const addTextElement = () => {
    if (!textInput.trim()) return;
    const el: Element = {
      id: `txt-${Date.now()}`,
      type: 'text',
      text: textInput.trim(),
      font: textFont,
      color: textColor,
      x: PRINT_BOX.x + PRINT_BOX.w / 2 - 60,
      y: PRINT_BOX.y + PRINT_BOX.h / 2,
      w: 120,
      h: 32,
      size: 24,
      rotation: 0,
      align: 'center',
    };
    setElements((prev) => [...prev, el]);
    setTextInput('');
    setSelectedId(el.id);
  };

  const updateSelected = (patch: Partial<Element>) => {
    setElements((prev) =>
      prev.map((e) => (e.id === selectedId ? ({ ...e, ...patch } as Element) : e))
    );
  };

  const deleteSelected = () => {
    setElements((prev) => prev.filter((e) => e.id !== selectedId));
    setSelectedId(null);
  };

  const moveLayer = (dir: -1 | 1) => {
    setElements((prev) => {
      const idx = prev.findIndex((e) => e.id === selectedId);
      const target = idx + dir;
      if (idx < 0 || target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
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

  const saveDesignPng = () => {
    if (Platform.OS !== 'web') return;
    const canvas = document.createElement('canvas');
    canvas.width = CANVAS_W;
    canvas.height = CANVAS_H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = garmentColor;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    elements.forEach((e) => {
      ctx.save();
      ctx.translate(e.x + e.w / 2, e.y + e.h / 2);
      ctx.rotate((e.rotation * Math.PI) / 180);
      if (e.type === 'image') {
        const img = new Image();
        img.src = e.src;
        ctx.drawImage(img, -e.w / 2, -e.h / 2, e.w, e.h);
      } else {
        ctx.fillStyle = e.color;
        ctx.font = `${e.size}px ${e.font}`;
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
    store.setPendingDesign({
      side,
      garmentColor,
      elements: elements.map((e) =>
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

  const selected = elements.find((e) => e.id === selectedId);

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
        {/* Canvas */}
        <View style={styles.canvasWrap}>
          <View style={[styles.canvas, { backgroundColor: garmentColor }]}>
            {elements.map((e) =>
              e.type === 'image' ? (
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
                      borderWidth: selectedId === e.id ? 2 : 0,
                      borderColor: colors.success,
                    },
                  ]}
                  onTouchStart={() => setSelectedId(e.id)}
                >
                  {/* web-only img element inside RN View on web */}
                  <img src={e.src} draggable={false} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                </View>
              ) : (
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
                      borderWidth: selectedId === e.id ? 2 : 0,
                      borderColor: colors.success,
                      alignItems: 'center',
                      justifyContent: 'center',
                    },
                  ]}
                  onTouchStart={() => setSelectedId(e.id)}
                >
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
                </View>
              )
            )}
            <View style={[styles.printBox, { left: PRINT_BOX.x, top: PRINT_BOX.y, width: PRINT_BOX.w, height: PRINT_BOX.h }]}>
              <Text style={styles.printBoxLabel}>{side === 'front' ? 'FRONT PRINT AREA' : 'BACK PRINT AREA'}</Text>
            </View>
          </View>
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

        {/* Vertical Tabs */}
        <View style={styles.tabRow}>
          {(
            [
              ['upload', 'Upload Artwork', <Upload key="u" size={16} color={tab === 'upload' ? colors.white : colors.gray700} />],
              ['text', 'Add Text', <Type key="t" size={16} color={tab === 'text' ? colors.white : colors.gray700} />],
              ['layers', 'Layers', <Layers key="l" size={16} color={tab === 'layers' ? colors.white : colors.gray700} />],
            ] as const
          ).map(([k, label, icon]) => (
            <TouchableOpacity key={k} style={[styles.tabBtn, tab === k && styles.tabBtnActive]} onPress={() => setTab(k as typeof tab)}>
              {icon}
              <Text style={[styles.tabBtnText, tab === k && styles.tabBtnTextActive]}>{label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.tabPanel}>
          {tab === 'upload' && (
            <View style={{ gap: spacing.md }}>
              <Text style={styles.panelHint}>PNG or JPG. Placed inside the green print area.</Text>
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

          {tab === 'text' && (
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

          {tab === 'layers' && (
            <View style={{ gap: spacing.md }}>
              {elements.length === 0 && <Text style={styles.panelHint}>No elements yet.</Text>}
              {elements.map((e, i) => (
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
                      <Text style={styles.panelHint}>Size: {Math.round(selected.size)}px</Text>
                      <View style={styles.stepperRow}>
                        <TouchableOpacity style={styles.stepperBtn} onPress={() => updateSelected({ size: Math.max(10, selected.size - 2) } as Partial<Element>)}>
                          <Text style={styles.stepperBtnText}>–</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.stepperBtn} onPress={() => updateSelected({ size: Math.min(72, selected.size + 2) } as Partial<Element>)}>
                          <Text style={styles.stepperBtnText}>+</Text>
                        </TouchableOpacity>
                      </View>
                    </>
                  )}
                  <Text style={styles.panelHint}>Rotate: {Math.round(selected.rotation)}°</Text>
                  <View style={styles.stepperRow}>
                    <TouchableOpacity style={styles.stepperBtn} onPress={() => updateSelected({ rotation: selected.rotation - 5 } as Partial<Element>)}>
                      <Text style={styles.stepperBtnText}>↺</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.stepperBtn} onPress={() => updateSelected({ rotation: selected.rotation + 5 } as Partial<Element>)}>
                      <Text style={styles.stepperBtnText}>↻</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </View>
          )}
        </View>

        {/* Action Buttons */}
        <View style={styles.actionRow}>
          <TouchableOpacity style={[styles.saveBtn, elements.length === 0 && styles.ctaDisabled]} onPress={saveDesignPng} disabled={elements.length === 0}>
            <Download size={18} color={colors.white} />
            <Text style={styles.saveBtnText}>Save Design Image</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.confirmBtn, elements.length === 0 && styles.ctaDisabled]} onPress={confirmDesign} disabled={elements.length === 0}>
            {saved ? <Check size={18} color={colors.white} /> : <Check size={18} color={colors.white} />}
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
    borderColor: colors.gray300,
  },
  el: { position: 'absolute' },
  elText: { fontWeight: '700' },
  printBox: {
    position: 'absolute',
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.success,
    borderRadius: borderRadius.sm,
    alignItems: 'flex-start',
    justifyContent: 'flex-start',
  },
  printBoxLabel: {
    fontSize: 9,
    color: colors.success,
    fontWeight: '700',
    marginTop: 2,
    marginLeft: 4,
    letterSpacing: 0.5,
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
  tabRow: { flexDirection: 'row', backgroundColor: colors.white, paddingHorizontal: spacing.md, gap: spacing.sm, paddingBottom: spacing.sm },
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
  tabBtnText: { fontSize: 12, fontWeight: '600', color: colors.gray700 },
  tabBtnTextActive: { color: colors.white },
  tabPanel: { backgroundColor: colors.white, padding: spacing.md, marginBottom: spacing.sm },
  panelHint: { fontSize: 12, color: colors.gray500 },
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
  stepperBtnText: { fontSize: 18, color: colors.gray800, fontWeight: '700' },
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
