/**
 * Test environment helpers.
 *
 * FlagshipUAT  → environment: stg  (WDS login, stg URL)
 * FlagshipPost → environment: prod (PostUnpack)
 */
import { getRunConfig, TEST_TYPES, type AppEnvironment, type TestType } from '../../config/run.config';

export function currentTestType(): TestType {
  return getRunConfig().testType;
}

export function currentEnvironment(): AppEnvironment {
  return getRunConfig().environment;
}

export function isFlagshipTest(): boolean {
  return TEST_TYPES[currentTestType()].group === 'flagship';
}

export function isStgEnvironment(): boolean {
  return currentEnvironment() === 'stg';
}

/** Flagship group on stg (FlagshipUAT). */
export function isFlagshipStg(): boolean {
  return isFlagshipTest() && isStgEnvironment();
}

/**
 * Shop web base URL (product info API, etc.).
 */
export function getShopBaseUrl(siteCode = getRunConfig().siteCode): string {
  const code = siteCode.toLowerCase();
  if (isStgEnvironment()) {
    if (code === 'cn') {
      // CN stg URL to be updated; keeps the CDN for now.
      return 'https://p1-smz-api-cdn.shop.samsung.com.cn';
    }
    return 'https://stg2.shop.samsung.com';
  }

  if (code === 'cn') {
    return 'https://p1-smz-api-cdn.shop.samsung.com.cn';
  }
  return 'https://shop.samsung.com';
}

/**
 * Product search/API host.
 * Same host on stg and prod, since both use api.shop.samsung.com for some calls.
 * Shop HTML / simple product API use getShopBaseUrl().
 */
export function getProductApiBase(siteCode = getRunConfig().siteCode): string {
  if (siteCode.toUpperCase() === 'CN') {
    return 'https://p1-smz-api-cdn.shop.samsung.com.cn';
  }
  return 'https://api.shop.samsung.com';
}

export function getSimpleProductInfoUrl(
  sku: string,
  siteCode = getRunConfig().siteCode
): string {
  const base = getShopBaseUrl(siteCode);
  const code = siteCode.toLowerCase();
  return `${base}/${code}/servicesv2/getSimpleProductsInfo?productCodes=${encodeURIComponent(sku)}`;
}
