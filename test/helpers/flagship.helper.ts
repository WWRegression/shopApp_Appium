import { FLAGSHIP_ONLINE_EXCLUSIVE_COLORS, type FlagshipProduct, type FlagshipWatchProduct } from '../../config/products';
import type { LoadedSite } from '../../config/site';
import { normalizeText } from './data.helper';
import { isSkuInStock } from './api.helper';
import { getLastResult, markFailedAndStop } from './report.helper';
import { assertEqual } from './validation.helper';
import { fetchNaSkus } from './db.helper';
import { ShopCategory } from '../locators/shop.locator';
import type { PfCardQuery } from '../pages/pf.page';
import { SelectedDisplayValues } from '../pages/bc.page';
import { CartItemOptions } from '../pages/cart.page';

/** Flagship (FS) shared steps and rules: PF card, N/A TCs, BC→cart precondition, stock. Product file and types: config/products.ts. */

function isWatch(p: FlagshipProduct): p is FlagshipWatchProduct {
  return p.subType === 'Watch';
}

export function toShopCategory(product: FlagshipProduct): ShopCategory {
  return isWatch(product) ? 'watch' : 'mobile';
}

/** PF card of the SKU: watches by name + connectivity + case size (Ultra, SM-L7, by name only); phones by name, online colors on the online-exclusive card. */
export function toPfCardQuery(product: FlagshipProduct): PfCardQuery {
  if (isWatch(product)) {
    return product.sku.startsWith('SM-L7')
      ? { mode: 'exact', product: product.name }
      : { mode: 'watch', device: product.name, connectivity: product.connectivity, caseSize: product.caseSize };
  }
  return {
    mode: 'exact',
    product: product.name,
    exclusiveOnly: FLAGSHIP_ONLINE_EXCLUSIVE_COLORS.includes(normalizeText(product.color)),
  };
}

/** Cart TC start: the BC TC of the same SKU must have passed (it runs right before in the same spec). */
export async function checkPrecondition(bcTcId: string): Promise<void> {
  const bcResult = getLastResult(bcTcId);
  // selectPfCard fails with "PF card not matched" when the SKU has no PF card
  const blockedBy = bcResult?.error.includes('PF card not matched') ? 'No PF card' : 'Unable to proceed to cart';
  await markFailedAndStop(async () => assertEqual(bcResult?.passed, true), `Incomplete precondition (${blockedBy})`);
}

/** Checks stock via the stock API; an out-of-stock SKU stops the TC with the Katalon OOS reason. */
export async function checkOutOfStock(site: LoadedSite, sku: string): Promise<void> {
  const inStock = await isSkuInStock(site, sku);
  await markFailedAndStop(async () => assertEqual(inStock, true), '[OutOfStock] Product out of stock (Checked via API)');
}

let naSkus: Promise<Set<string>> | undefined;

/** Every N/A rule of a FS TC in one place: SKU set N/A in the DB, watch Trade-In / SC+ / SIM limits per site, US unlocked SIM. */
export async function isNotApplicable(tcId: string, product: FlagshipProduct, siteCode: string): Promise<boolean> {
  // Read once per run, like Katalon skipIfNASKU
  naSkus ??= fetchNaSkus(siteCode);
  if ((await naSkus).has(product.sku)) return true;

  const watch = isWatch(product);
  switch (tcId) {
    case 'UAT_APP_03':
    case 'UAT_APP_04':
      return watch && ['TH', 'PH'].includes(siteCode);
    case 'UAT_APP_05':
    case 'UAT_APP_06':
      return watch && (siteCode === 'NZ' || (siteCode === 'PT' && product.sku.endsWith('WEU')));
    case 'UAT_APP_07':
    case 'UAT_APP_08':
      if (siteCode === 'US' && (normalizeText(product.connectivity) === 'unlocked' || product.sku.endsWith('XAA'))) return true;
      return watch && (normalizeText(product.connectivity) === 'bluetooth' || siteCode === 'AT');
    default:
      return false;
  }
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
