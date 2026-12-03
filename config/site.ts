import fs from 'node:fs';
import path from 'node:path';
import tcExclusionsFile from './tc-exclusions.json';
import siteFeaturesFile from './site-features.json';
import { getRunConfig, type AppEnvironment } from './run.config';
import type { ProductType, ResolvedProduct, ResolvedServiceFlag } from './sku-cache';

export interface AppIdentity {
  packageName: string;
  activity: string;
}

/** 사이트별 APK. CN/IN/US가 아니면 GLOBAL. */
export const appBySite: Record<'CN' | 'IN' | 'US' | 'GLOBAL', AppIdentity> = {
  CN: { packageName: 'com.jv.samsungeshop', activity: 'com.samsung.ecomm.global.shop_app.MainActivity' },
  IN: { packageName: 'com.samsung.ecomm.global.in', activity: 'com.samsung.ecomm.global.shop_app.MainActivity' },
  US: { packageName: 'com.samsung.ecomm', activity: 'com.samsung.ecomm.global.shop_app.MainActivity' },
  GLOBAL: { packageName: 'com.samsung.ecomm.global.gbr', activity: 'com.samsung.ecomm.global.shop_app.MainActivity' },
};

export type SiteFeatureName =
  | 'tradeIn'
  | 'tradeUp'
  | 'scPlus'
  | 'eup'
  | 'sim'
  | 'rewards'
  | 'wishlist';

export type SiteFeatures = Partial<Record<SiteFeatureName, boolean>>;

/** Default feature flags. site-features.json may override only differences. */
export const DEFAULT_SITE_FEATURES: Required<SiteFeatures> = {
  tradeIn: true,
  tradeUp: true,
  scPlus: true,
  eup: false,
  sim: false,
  rewards: true,
  wishlist: true,
};

/**
 * Site fixtures = data/sites-data/{SITE}.json
 * Products = data/products/{prod|stg2}/{SITE}.json (array) — overrides site.product when present
 *   prod ← CALL_API; stg2 ← manual (canBuy only here)
 * Flagship = data/products/flagship/{SITE}.json (see flagship-sku.helper)
 * Features / searchApiPath = DEFAULT_* + config/site-features.json
 * Exclusions = config/tc-exclusions.json
 */
export interface Site {
  siteCode: string;
  countryName?: string;
  phoneCountryCode?: string;
  initialSetup?: {
    trustArcCookie?: boolean; //AT, BE, CA, CZ, DE, ES, FR, HU, IT, NL, PL, PT, RO, SE, TR, UK, US
    cookiePopup?: boolean;
  };
  excludedTcs?: string[];
  menus?: Record<string, boolean>;
  customer: {
    firstName: string;
    lastName?: string;
    email: string;
    mobile: string;
    birthYear?: string;
    documentType?: string;
    documentNumber?: string;
    vatNumber?: string;
  };
  shipping: {
    address1: string;
    address2?: string;
    /** CO secondary street number (line2_d). */
    address3?: string;
    apartment?: string;
    district?: string;
    floor?: string;
    landmark?: string;
    postalCode?: string;
    town?: string;
    searchText?: string;
    companyName?: string;
    companyId?: string;
    commercializeTxt?: string;
    taxNumber?: string;
    email?: string;
  };
  product: {
    haSku?: string;
    vdSku?: string;
    imSku: string;
    deviceName: string;
    color: string;
    storage: string;
  };
  search: {
    localKeyword: string;
  };
  tradeIn?: {
    brand?: string;
    category?: string;
    model?: string;
    subseries?: string;
    device?: string;
    storage?: string;
    color?: string;
    screenSize?: string;
    imei?: string;
    zipCode?: string;
    purchaseFrom?: string;
  };
  tradeUp?: {
    postalCode?: string;
  };
  checkout?: {
    fiscalCode?: string;
    iban?: string;
    eupImei?: string;
  };
  /** My Page menus shown on the site — product menus (myProducts ~ myAddresses) and bottom menus (support ~ logout) vary by country */
  mypageMenuList?: {
    myProducts?: boolean;
    myOrders?: boolean;
    myRepairs?: boolean;
    myReferrals?: boolean;
    myQRCode?: boolean;
    inbox?: boolean;
    legalNotice?: boolean;
    mySmartThings?: boolean;
    orderSupport?: boolean;
    myAddresses?: boolean;
    support?: boolean;
    policy?: boolean;
    smartThings?: boolean;
    settings?: boolean;
    accountManagement?: boolean;
    logout?: boolean;
  };
  /** Shop main menus shown on the site; customerSupport = has the expandable Customer Support (any sub_ menu) — its items are counted at runtime */
  shopMenuList?: {
    studentStore?: boolean;
    corporateStore?: boolean;
    vipStore?: boolean;
    inStoreMode?: boolean;
    samsungPlus?: boolean;
    samsungCarePlus?: boolean;
    samsungLive?: boolean;
    moreSamsungApps?: boolean;
    customerSupport?: boolean;
    offer?: boolean;
  };
}

export type LoadedSite = Site & {
  appPackage: string;
  appActivity: string;
  searchApiPath: string;
  features: SiteFeatures;
  excludedTcs: string[];
};

const SITES_DIR = path.join(__dirname, '../data/sites-data');
const PRODUCTS_DIR = path.join(__dirname, '../data/products');
const DEFAULT_SEARCH_API_PATH = 'global';

/** --env stg → stg2 folder; prod → prod. Flagship uses data/products/flagship via its own helper. */
const PRODUCT_DIR_BY_ENV: Record<AppEnvironment, string> = {
  prod: 'prod',
  stg: 'stg2',
};

/** One row in data/products/{prod|stg2}/{SITE}.json */
export type EnvProduct = {
  sku: string;
  type: ProductType;
  subType?: string;
  color?: string;
  name?: string;
  storage?: string;
  /** missing = buyable */
  canBuy?: boolean;
  scp?: boolean;
  tradeIn?: boolean;
  tradeUp?: boolean;
  sim?: boolean;
  eup?: boolean;
  warranty?: boolean;
};

const SERVICE_TYPE_ORDER: Record<ResolvedServiceFlag, ProductType[]> = {
  scp: ['IM'],
  tradeIn: ['IM'],
  sim: ['IM'],
  eup: ['IM'],
  tradeUp: ['VD', 'HA'],
  warranty: ['VD', 'HA'],
};

const SERVICE_FLAGS = Object.keys(SERVICE_TYPE_ORDER) as ResolvedServiceFlag[];

/** Candidate must keep every service flag that is true on `required`. */
function hasSameServices(candidate: EnvProduct, required: EnvProduct): boolean {
  return SERVICE_FLAGS.every((flag) => required[flag] !== true || candidate[flag] === true);
}

type ExclusionFile = {
  _comment?: string;
  [siteCode: string]: string[] | string | undefined;
};

type SiteFeaturesOverride = {
  searchApiPath?: string;
  features?: SiteFeatures;
};

type SiteFeaturesFile = {
  _comment?: string;
  [siteCode: string]: SiteFeaturesOverride | string | undefined;
};

const exclusionFile = tcExclusionsFile as ExclusionFile;
const featuresFile = siteFeaturesFile as SiteFeaturesFile;

function getSiteFeaturesOverride(siteCode: string): SiteFeaturesOverride {
  const raw = featuresFile[siteCode];
  if (!raw || typeof raw === 'string') {
    return {};
  }
  return raw;
}

export function getAppIdentity(siteCode: string): AppIdentity {
  const code = siteCode.toUpperCase();
  if (code === 'CN' || code === 'IN' || code === 'US') {
    return appBySite[code];
  }
  return appBySite.GLOBAL;
}

export function getAppPackage(siteCode: string): string {
  return getAppIdentity(siteCode).packageName;
}

export function getAppActivity(siteCode: string): string {
  return getAppIdentity(siteCode).activity;
}

export function resolveFeatures(siteCode: string): SiteFeatures {
  return {
    ...DEFAULT_SITE_FEATURES,
    ...(getSiteFeaturesOverride(siteCode).features ?? {}),
  };
}

export function resolveSearchApiPath(siteCode: string): string {
  return getSiteFeaturesOverride(siteCode).searchApiPath ?? DEFAULT_SEARCH_API_PATH;
}

function resolveExcludedTcs(siteCode: string, siteJsonExcluded?: string[]): string[] {
  const raw = exclusionFile[siteCode];
  const fromFile = Array.isArray(raw) ? raw : [];
  const merged = [...fromFile, ...(siteJsonExcluded ?? [])];
  return [...new Set(merged)];
}

const loadedSites = new Map<string, LoadedSite>();
const TYPE_ORDER: ProductType[] = ['IM', 'VD', 'HA'];

function envProductPath(siteCode: string, env = getRunConfig().environment): string {
  return path.join(PRODUCTS_DIR, PRODUCT_DIR_BY_ENV[env], `${siteCode.toUpperCase()}.json`);
}

function readJsonFile<T>(filePath: string): T {
  const raw = fs.readFileSync(filePath, 'utf8').trim();
  if (!raw) {
    throw new Error(`Empty JSON file: ${filePath}`);
  }
  return JSON.parse(raw) as T;
}

function readProductsFile(filePath: string): EnvProduct[] | undefined {
  if (!fs.existsSync(filePath)) {
    return undefined;
  }
  const raw = fs.readFileSync(filePath, 'utf8').trim();
  if (!raw) {
    return undefined;
  }
  const data = JSON.parse(raw) as EnvProduct[];
  if (!Array.isArray(data) || data.length === 0) {
    return undefined;
  }
  return data;
}

/** Product list for current --env. Missing/empty → undefined. */
export function readEnvProducts(siteCode: string): EnvProduct[] | undefined {
  return readProductsFile(envProductPath(siteCode));
}

/** canBuy is stg2-only; prod / missing flag = buyable. */
function isBuyable(p: EnvProduct): boolean {
  if (!p.sku) {
    return false;
  }
  if (getRunConfig().environment !== 'stg') {
    return true;
  }
  return p.canBuy !== false;
}

function firstOfType(products: EnvProduct[], type: ProductType): EnvProduct | undefined {
  return products.find((p) => p.type === type && isBuyable(p));
}

function toSiteProduct(products: EnvProduct[], siteCode: string): Site['product'] {
  const im = firstOfType(products, 'IM');
  if (!im) {
    throw new Error(`No IM sku in ${envProductPath(siteCode)}`);
  }
  const vd = firstOfType(products, 'VD');
  const ha = firstOfType(products, 'HA');
  return {
    imSku: im.sku,
    deviceName: im.name ?? '',
    color: im.color ?? '',
    storage: im.storage ?? '',
    ...(vd?.sku ? { vdSku: vd.sku } : {}),
    ...(ha?.sku ? { haSku: ha.sku } : {}),
  };
}

/** First SKU with service===true and canBuy (stg2); undefined if no env file. */
export function findEnvSkuWithService(siteCode: string, service: ResolvedServiceFlag): string | undefined {
  const products = readEnvProducts(siteCode);
  if (!products) {
    return undefined;
  }
  for (const type of SERVICE_TYPE_ORDER[service]) {
    const hit = products.find((p) => p.type === type && isBuyable(p) && p[service] === true);
    if (hit?.sku) {
      return hit.sku;
    }
  }
  throw new Error(
    `No buyable ${SERVICE_TYPE_ORDER[service].join('/')} SKU with ${service}=true for ${siteCode} (${PRODUCT_DIR_BY_ENV[getRunConfig().environment]})`
  );
}

export function isSkuBuyable(siteCode: string, sku: string): boolean {
  if (getRunConfig().environment !== 'stg') {
    return true;
  }
  const products = readEnvProducts(siteCode);
  if (!products) {
    return true;
  }
  const hit = products.find((p) => p.sku === sku);
  if (!hit) {
    return true;
  }
  return hit.canBuy !== false;
}

/**
 * Next buyable sibling on stg2: same type, canBuy, and every service flag
 * that was true on the failed SKU (so scp/tradeIn fallbacks never pick a no-service row).
 */
export function resolveBuyableSku(siteCode: string, sku: string): string | undefined {
  if (isSkuBuyable(siteCode, sku)) {
    return sku;
  }
  const products = readEnvProducts(siteCode);
  if (!products) {
    return undefined;
  }
  const hit = products.find((p) => p.sku === sku);
  if (!hit) {
    return undefined;
  }
  return products.find(
    (p) => p.type === hit.type && p.sku !== sku && isBuyable(p) && hasSameServices(p, hit)
  )?.sku;
}

/** Persists canBuy=false on stg2 only. No-op on prod. */
export function markSkuNotBuyable(siteCode: string, sku: string): void {
  if (getRunConfig().environment !== 'stg') {
    return;
  }
  const filePath = envProductPath(siteCode, 'stg');
  const data = readProductsFile(filePath);
  if (!data) {
    return;
  }
  let changed = false;
  for (let i = 0; i < data.length; i += 1) {
    if (data[i].sku === sku) {
      data[i] = { ...data[i], canBuy: false };
      changed = true;
    }
  }
  if (!changed) {
    return;
  }
  fs.writeFileSync(filePath, `${JSON.stringify(data, null, 4)}\n`, 'utf8');
  console.log(`[markSkuNotBuyable] ${siteCode} sku=${sku} canBuy=false (stg2)`);
}

/**
 * CALL_API → data/products/prod/{SITE}.json (same array shape as stg2, no canBuy).
 * Replaces existing rows of the same type.
 */
export function writeProdProductEntry(siteCode: string, type: ProductType, product: ResolvedProduct): void {
  const filePath = envProductPath(siteCode, 'prod');
  const current = readProductsFile(filePath) ?? [];
  const entry: EnvProduct = {
    sku: product.sku,
    type,
    ...(product.color ? { color: product.color } : {}),
    ...(product.name ? { name: product.name } : {}),
    ...(product.storage ? { storage: product.storage } : {}),
    ...(product.scp !== undefined ? { scp: product.scp } : {}),
    ...(product.tradeIn !== undefined ? { tradeIn: product.tradeIn } : {}),
    ...(product.tradeUp !== undefined ? { tradeUp: product.tradeUp } : {}),
    ...(product.sim !== undefined ? { sim: product.sim } : {}),
    ...(product.eup !== undefined ? { eup: product.eup } : {}),
    ...(product.warranty !== undefined ? { warranty: product.warranty } : {}),
  };
  const merged = [...current.filter((p) => p.type !== type), entry].sort(
    (a, b) => TYPE_ORDER.indexOf(a.type) - TYPE_ORDER.indexOf(b.type)
  );
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `${JSON.stringify(merged, null, 4)}\n`, 'utf8');
}

function loadSiteJson(siteCode: string): LoadedSite {
  const code = siteCode.toUpperCase();
  const cached = loadedSites.get(code);
  if (cached) {
    return cached;
  }

  const filePath = path.join(SITES_DIR, `${code}.json`);
  if (!fs.existsSync(filePath)) {
    throw new Error(`Site data not found: ${code} (${filePath})`);
  }

  const data = readJsonFile<Site>(filePath);
  const site: LoadedSite = {
    ...data,
    siteCode: code,
    appPackage: getAppPackage(code),
    appActivity: getAppActivity(code),
    searchApiPath: resolveSearchApiPath(code),
    features: resolveFeatures(code),
    excludedTcs: resolveExcludedTcs(code, data.excludedTcs),
  };
  loadedSites.set(code, site);
  return site;
}

/**
 * data/products/{env} overlays sites-data.product when present.
 * stg: stg2 file is required (never fall back to sites-data / prod SKUs).
 * prod: missing products/prod → keep sites-data until CALL_API writes it.
 */
function withEnvProduct(site: LoadedSite): LoadedSite {
  const env = getRunConfig().environment;
  const envProducts = readEnvProducts(site.siteCode);
  if (!envProducts) {
    if (env === 'stg') {
      throw new Error(
        `Missing stg2 products file for ${site.siteCode}: ${envProductPath(site.siteCode, 'stg')}`
      );
    }
    return site;
  }
  return {
    ...site,
    product: toSiteProduct(envProducts, site.siteCode),
  };
}

/** 파일을 읽어 메모리에 올립니다. wdio.conf 시작 시 한 번 호출합니다. */
export function loadSite(siteCode: string): LoadedSite {
  return withEnvProduct(loadSiteJson(siteCode));
}

/**
 * 이미 로드된 현재 실행 사이트. JSON은 다시 읽지 않습니다.
 * (워커에서 아직 loadSite가 안 불렸으면 그때 한 번 로드합니다.)
 */
export function getSiteData(): LoadedSite {
  return loadSite(getRunConfig().siteCode);
}

export function listSiteCodes(): string[] {
  return fs
    .readdirSync(SITES_DIR)
    .filter((name) => name.endsWith('.json') && !name.startsWith('_'))
    .map((name) => path.basename(name, '.json'))
    .sort();
}

/** Official regression target sites (43). */
export const REGRESSION_SITE_CODES = [
  'AT', 'ES', 'HU', 'IT', 'SE', 'PT', 'FR', 'NL', 'BE', 'BE_FR', 'CZ', 'PL', 'RO', 'UK', 'DE',
  'AE', 'AE_AR', 'SA', 'SA_EN', 'TR', 'IN', 'IL', 'ZA',
  'AU', 'JP', 'HK', 'HK_EN', 'ID', 'MY', 'NZ', 'PH', 'SG', 'TH', 'TW', 'VN', 'CN',
  'CL', 'CO', 'MX', 'PE', 'CA', 'CA_FR', 'US',
] as const;

export function listRegressionSiteCodes(): string[] {
  return [...REGRESSION_SITE_CODES];
}

export function resolveSiteCodes(siteEnv?: string): string[] {
  if (!siteEnv || siteEnv.trim() === '' || siteEnv.trim().toUpperCase() === 'ALL') {
    return listRegressionSiteCodes();
  }

  return siteEnv
    .split(',')
    .map((code) => code.trim().toUpperCase())
    .filter((code) => code.length > 0)
    .map((code) => {
      loadSite(code);
      return code;
    });
}
