import type { ColorRow, ProductRow } from './types';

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
