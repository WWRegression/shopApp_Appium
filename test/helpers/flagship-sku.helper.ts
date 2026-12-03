import fs from 'node:fs';
import path from 'node:path';
import { ShopCategory } from '../locators/shop.locator';
import { SelectedDisplayValues } from '../pages/bc.page';
import { CartItemOptions } from '../pages/cart.page';

const SKUS_DIR = path.join(__dirname, '../../data/products/flagship');

/** Phone row in data/products/flagship/{SITE}.json (array format). */
export type FlagshipPhoneProduct = {
  sku: string;
  type: 'IM';
  subType: 'Phone';
  name: string;
  color: string;
  storage: string;
  ram: string;
  isPFDefaultSKU: boolean;
  /** US carrier chip from sku-from-csv (XAA/VZW/ATT/XAU). */
  connectivity?: string;
};

/** Watch row in data/products/flagship/{SITE}.json. */
export type FlagshipWatchProduct = {
  sku: string;
  type: 'IM';
  subType: 'Watch';
  name: string;
  color: string;
  caseSize: string;
  connectivity: string;
  isBespokeSKU: boolean;
  isPFDefaultSKU: boolean;
};

export type FlagshipProduct = FlagshipPhoneProduct | FlagshipWatchProduct;

let cache: Map<string, FlagshipProduct[]> | undefined;

function isWatch(p: FlagshipProduct): p is FlagshipWatchProduct {
  return p.subType === 'Watch';
}

/** Flagship products for a site (`data/products/flagship/{SITE}.json` array). Missing file → []. */
export function loadFlagshipProducts(siteCode: string): FlagshipProduct[] {
  const code = siteCode.toUpperCase();
  if (!cache) {
    cache = new Map();
  }
  const cached = cache.get(code);
  if (cached) {
    return cached;
  }

  const filePath = path.join(SKUS_DIR, `${code}.json`);
  if (!fs.existsSync(filePath)) {
    cache.set(code, []);
    return [];
  }

  const payload = JSON.parse(fs.readFileSync(filePath, 'utf8')) as FlagshipProduct[];
  const products = Array.isArray(payload) ? payload : [];
  cache.set(code, products);
  return products;
}

export function toShopCategory(product: FlagshipProduct): ShopCategory {
  return isWatch(product) ? 'watch' : 'mobile';
}

/** Cart line fields aligned with BC verifyOptionFields (sku checked separately via verifySku). */
export function toCartItemOptions(
  product: FlagshipProduct,
  selected?: SelectedDisplayValues
): CartItemOptions {
  if (isWatch(product)) {
    return {
      deviceName: selected?.device ?? product.name,
      color: selected?.color ?? product.color,
      caseSize: selected?.caseSize ?? product.caseSize,
      connectivity: selected?.connectivity ?? product.connectivity,
    };
  }
  return {
    deviceName: selected?.device ?? product.name,
    color: selected?.color ?? product.color,
    storage: product.storage, // cart shows capacity only, not BC "256 GB｜12 GB"
    ...(product.connectivity || selected?.connectivity
      ? { connectivity: selected?.connectivity ?? product.connectivity }
      : {}),
  };
}

export function getSummaryOptions(
  product: FlagshipProduct,
  selected: SelectedDisplayValues | undefined
): CartItemOptions {
  return toCartItemOptions(product, selected);
}
