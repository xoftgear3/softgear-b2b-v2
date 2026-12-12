import type { ColorRow, ProductRow } from './types';

// Measured pixel dimensions of the static catalog artwork, by filename.
// Used to lay images out full-width at their true aspect ratio (no letterboxing).
const IMAGE_RATIOS: Record<string, number> = {
  'detail_89000_1.jpg': 764 / 529,
  'detail_89000_2.jpg': 774 / 672,
  'detail_89000_3.jpg': 774 / 682,
  'detail_89000_size_chart.jpg': 790 / 852,
  'detail_ag40_1.jpg': 755 / 505,
  'detail_ag40_2.jpg': 763 / 570,
  'detail_ag40_3.jpg': 764 / 548,
  'detail_ag40_size_chart.jpg': 790 / 852,
  'detail_m015_1.jpg': 1053 / 714,
  'detail_m015_2.jpg': 1053 / 704,
  'detail_m015_3.jpg': 1053 / 724,
  'detail_m015_4.jpg': 1053 / 724,
  'detail_m015_size__chart.jpg': 790 / 994,
  'detail_m061_1.jpg': 1200 / 896,
  'detail_m061_2.jpg': 1200 / 896,
  'detail_m061_3.jpg': 1200 / 896,
  'detail_m061_4.jpg': 1200 / 896,
  'detail_m061_size_chart.jpg': 790 / 1394,
  'Custom_Print_Methods.jpg': 682 / 726,
  'flowchart_desktop.jpg': 986 / 720,
};

const DEFAULT_RATIO = 1200 / 896;

export function imageAspectRatio(path: string): number {
  const name = path.split('/').pop() ?? '';
  return IMAGE_RATIOS[name] ?? DEFAULT_RATIO;
}

export function colorSlug(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]/g, '');
}

export function productImageBase(product: ProductRow): string {
  if (product.id === 'M061-KIDS') return 'm061_kids';
  const parts = product.item_code.split('-');
  return (parts.length > 1 ? parts[parts.length - 1] : product.item_code).toLowerCase();
}

export function modelImagePath(product: ProductRow): string | null {
  return product.images?.model ? `/images/${product.images.model}` : null;
}

export function detailImagePaths(product: ProductRow): string[] {
  return (product.images?.details ?? []).map((f) => `/images/${f}`);
}

export function sizeChartImagePath(product: ProductRow): string | null {
  return product.images?.size_chart ? `/images/${product.images.size_chart}` : null;
}

export function colorThumbPath(product: ProductRow, c: ColorRow): string {
  return `/images/thumb_${productImageBase(product)}_${colorSlug(c.name_en)}.jpg`;
}

export function colorMainPath(product: ProductRow, c: ColorRow): string {
  return `/images/main_${productImageBase(product)}_${colorSlug(c.name_en)}.jpg`;
}
