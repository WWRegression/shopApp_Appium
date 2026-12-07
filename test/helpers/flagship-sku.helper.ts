import type { FlagshipProduct, FlagshipWatchProduct } from '../../config/products';
import { ShopCategory } from '../locators/shop.locator';
import { SelectedDisplayValues } from '../pages/bc.page';
import { CartItemOptions } from '../pages/cart.page';

/** Flagship product → shop category / cart options. Product file and types: config/products.ts. */

function isWatch(p: FlagshipProduct): p is FlagshipWatchProduct {
  return p.subType === 'Watch';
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
