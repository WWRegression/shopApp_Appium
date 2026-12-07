import fs from 'node:fs';
import path from 'node:path';
import { getRunConfig } from './run.config';
import { envProductPath, firstBuyableOfType, readEnvProducts, type EnvProduct } from './products';
import {
  APPS,
  CLUSTERS,
  DEFAULT_PROFILE,
  SITE_PROFILES,
  type AppIdentity,
  type ClusterName,
  type Region,
  type SiteCode,
  type SiteFeatures,
  type SiteProfile,
} from './site-profile';

export type { AppIdentity, SiteFeatureName, SiteFeatures } from './site-profile';

/**
 * Site data = config/site-profile.ts (cluster, app, features, searchApiPath, N/A TCs)
 *           + data/sites-data/{SITE}.json (test input/expected data)
 *           + data/products/{prod|stg2}/{SITE}.json — overrides site.product when present (file access: config/products.ts)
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
  cluster: ClusterName;
  region: Region;
  appPackage: string;
  appActivity: string;
  searchApiPath: string;
  features: SiteFeatures;
  excludedTcs: string[];
};

const SITES_DIR = path.join(__dirname, '../data/sites-data');

// ═══════════════════════════════════════════════════════════════
// Site profile lookups (data: config/site-profile.ts)
// ═══════════════════════════════════════════════════════════════

/** A site's profile with every default filled in. */
export interface ResolvedSiteProfile {
  cluster: ClusterName;
  region: Region;
  app: AppIdentity;
  searchApiPath: string;
  features: Required<SiteFeatures>;
  excludedTcs: string[];
}

export function isSiteCode(code: string): code is SiteCode {
  return Object.prototype.hasOwnProperty.call(SITE_PROFILES, code.toUpperCase());
}

/** SITE_PROFILES[site] merged over DEFAULT_PROFILE; an unknown site throws. */
export function getSiteProfile(siteCode: string): ResolvedSiteProfile {
  const code = siteCode.toUpperCase();
  if (!isSiteCode(code)) {
    throw new Error(`Site ${code} is not in config/site-profile.ts (SITE_PROFILES)`);
  }
  const profile: SiteProfile = SITE_PROFILES[code];
  return {
    cluster: profile.cluster,
    region: CLUSTERS[profile.cluster].region,
    app: APPS[profile.app ?? DEFAULT_PROFILE.app],
    searchApiPath: profile.searchApiPath ?? DEFAULT_PROFILE.searchApiPath,
    features: { ...DEFAULT_PROFILE.features, ...profile.features },
    excludedTcs: [...(profile.excludedTcs ?? [])],
  };
}

/** Sites in SITE_PROFILES order; a cluster ('SMN') or region ('EU') narrows the list. */
export function listSites(group?: ClusterName | Region): SiteCode[] {
  const sites = Object.keys(SITE_PROFILES) as SiteCode[];
  if (!group) {
    return sites;
  }
  return sites.filter((code) => {
    const { cluster } = SITE_PROFILES[code];
    return cluster === group || CLUSTERS[cluster].region === group;
  });
}

export function getAppIdentity(siteCode: string): AppIdentity {
  return getSiteProfile(siteCode).app;
}

export function getAppPackage(siteCode: string): string {
  return getAppIdentity(siteCode).packageName;
}

export function getAppActivity(siteCode: string): string {
  return getAppIdentity(siteCode).activity;
}

export function resolveFeatures(siteCode: string): SiteFeatures {
  return getSiteProfile(siteCode).features;
}

export function resolveSearchApiPath(siteCode: string): string {
  return getSiteProfile(siteCode).searchApiPath;
}

/** N/A TCs from the site profile, plus any a sites-data file still lists. */
function resolveExcludedTcs(siteCode: string, siteJsonExcluded?: string[]): string[] {
  return [...new Set([...getSiteProfile(siteCode).excludedTcs, ...(siteJsonExcluded ?? [])])];
}

const loadedSites = new Map<string, LoadedSite>();

function readJsonFile<T>(filePath: string): T {
  const raw = fs.readFileSync(filePath, 'utf8').trim();
  if (!raw) {
    throw new Error(`Empty JSON file: ${filePath}`);
  }
  return JSON.parse(raw) as T;
}

function toSiteProduct(products: EnvProduct[], siteCode: string): Site['product'] {
  const im = firstBuyableOfType(products, 'IM');
  if (!im) {
    throw new Error(`No IM sku in ${envProductPath(siteCode)}`);
  }
  const vd = firstBuyableOfType(products, 'VD');
  const ha = firstBuyableOfType(products, 'HA');
  return {
    imSku: im.sku,
    deviceName: im.name ?? '',
    color: im.color ?? '',
    storage: im.storage ?? '',
    ...(vd?.sku ? { vdSku: vd.sku } : {}),
    ...(ha?.sku ? { haSku: ha.sku } : {}),
  };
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
  const profile = getSiteProfile(code);
  const site: LoadedSite = {
    ...data,
    siteCode: code,
    cluster: profile.cluster,
    region: profile.region,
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

/** Official regression target sites: every site in config/site-profile.ts, in alphabetical order. */
export const REGRESSION_SITE_CODES = listSites();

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
