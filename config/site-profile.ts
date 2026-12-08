/**
 * Site profile (data only): what each site IS and SUPPORTS — cluster, app, features, search API path, N/A TCs.
 *
 * - Test input/expected data (customer, shipping, products, keywords, menus) is in data/sites-data/{SITE}.json.
 * - A site lists only what differs from DEFAULT_PROFILE.
 * - The site list and its order come from SITE_PROFILES.
 * - Lookups (getSiteProfile, listSites) are in config/site.ts.
 */

// ═══════════════════════════════════════════════════════════════
// Clusters and regions
// ═══════════════════════════════════════════════════════════════

export type Region = 'EU' | 'MENA' | 'APAC' | 'LATAM';

/** Backend cluster of each site group; cluster runs and the stg URL (later) are keyed by it. */
export const CLUSTERS = {
  SMN: { region: 'EU' },
  SMN2: { region: 'EU' },
  SMN3: { region: 'EU' },
  SMN4: { region: 'EU' },
  SMN5: { region: 'EU' },
  SMI: { region: 'MENA' },
  SMA: { region: 'APAC' },
  SMZ: { region: 'APAC' },
  SMS: { region: 'APAC' },
  SMB: { region: 'LATAM' },
  SMC: { region: 'LATAM' },
  SMU: { region: 'LATAM' },
} as const satisfies Record<string, { region: Region }>;

export type ClusterName = keyof typeof CLUSTERS;

// ═══════════════════════════════════════════════════════════════
// Apps
// ═══════════════════════════════════════════════════════════════

export interface AppIdentity {
  packageName: string;
  activity: string;
}

const MAIN_ACTIVITY = 'com.samsung.ecomm.global.shop_app.MainActivity';

/** CN, IN and US have their own APK; every other site uses GLOBAL. */
export const APPS = {
  GLOBAL: { packageName: 'com.samsung.ecomm.global.gbr', activity: MAIN_ACTIVITY },
  CN: { packageName: 'com.jv.samsungeshop', activity: MAIN_ACTIVITY },
  IN: { packageName: 'com.samsung.ecomm.global.in', activity: MAIN_ACTIVITY },
  US: { packageName: 'com.samsung.ecomm', activity: MAIN_ACTIVITY },
} as const satisfies Record<string, AppIdentity>;

export type AppName = keyof typeof APPS;

// ═══════════════════════════════════════════════════════════════
// Features and defaults
// ═══════════════════════════════════════════════════════════════

export type SiteFeatureName = 'tradeIn' | 'tradeUp' | 'scPlus' | 'eup' | 'sim' | 'rewards' | 'wishlist';

export type SiteFeatures = Partial<Record<SiteFeatureName, boolean>>;

export interface SiteProfile {
  cluster: ClusterName;
  /** Default GLOBAL. */
  app?: AppName;
  /** Search API path segment (searchapi.samsung.com/.../finder/{path}); default 'global'. */
  searchApiPath?: string;
  /** Only the flags that differ from DEFAULT_PROFILE.features. */
  features?: SiteFeatures;
  /** TCs not applicable to the site (reported as N/A). Feature-gated TCs are covered by features here + requiredFeatures in the TC catalog. */
  excludedTcs?: string[];
}

export const DEFAULT_PROFILE = {
  app: 'GLOBAL',
  searchApiPath: 'global',
  features: {
    tradeIn: true,
    tradeUp: true,
    scPlus: true,
    eup: false,
    sim: false,
    rewards: true,
    wishlist: true,
  },
} as const satisfies { app: AppName; searchApiPath: string; features: Required<SiteFeatures> };

// ═══════════════════════════════════════════════════════════════
// Sites (alphabetical; cluster → region via CLUSTERS)
// ═══════════════════════════════════════════════════════════════

export const SITE_PROFILES = {
  AE: {
    cluster: 'SMI',
    features: { wishlist: false },
    excludedTcs: ['PROD_BACKWARD_02', 'PROD_BUY_06', 'PROD_LOGIN_06', 'PROD_LOGIN_07', 'UAT_APP_07'],
  },
  AE_AR: {
    cluster: 'SMI',
    features: { wishlist: false },
    excludedTcs: ['PROD_BACKWARD_02', 'PROD_BUY_06', 'PROD_LOGIN_06', 'PROD_LOGIN_07', 'UAT_APP_07'],
  },
  AT: {
    cluster: 'SMN', searchApiPath: 'hybris',
    features: { sim: true },
    excludedTcs: ['PROD_BUY_06', 'PROD_LOGIN_06', 'PROD_LOGIN_07'],
  },
  AU: {
    cluster: 'SMA',
    features: { sim: true },
    excludedTcs: ['PROD_BUY_06', 'PROD_LOGIN_06', 'PROD_LOGIN_07', 'PROD_MYPAGE_06'],
  },
  BE: {
    cluster: 'SMN2', searchApiPath: 'newhybris',
    excludedTcs: ['PROD_BUY_06', 'PROD_LOGIN_06', 'PROD_LOGIN_07', 'PROD_MYPAGE_07', 'UAT_APP_07'],
  },
  BE_FR: {
    cluster: 'SMN2', searchApiPath: 'newhybris',
    excludedTcs: ['PROD_BUY_06', 'PROD_LOGIN_06', 'PROD_LOGIN_07', 'PROD_MYPAGE_07', 'UAT_APP_07'],
  },
  CA: {
    cluster: 'SMC',
    features: { tradeUp: false },
    excludedTcs: ['PROD_BUY_06', 'PROD_LOGIN_06', 'PROD_LOGIN_07', 'UAT_APP_07'],
  },
  CA_FR: {
    cluster: 'SMC',
    features: { tradeUp: false },
    excludedTcs: ['PROD_BUY_06', 'PROD_LOGIN_06', 'PROD_LOGIN_07', 'UAT_APP_07'],
  },
  CL: {
    cluster: 'SMB', searchApiPath: 'newhybris',
    excludedTcs: ['PROD_BUY_06', 'PROD_LOGIN_06', 'PROD_LOGIN_07', 'UAT_APP_07'],
  },
  CN: {
    cluster: 'SMZ', app: 'CN', searchApiPath: 'newhybris',
    features: { eup: true },
    excludedTcs: ['PROD_BUY_06', 'PROD_BUY_07', 'PROD_CART_04', 'PROD_HOME_05', 'PROD_LOGIN_05', 'PROD_LOGIN_06', 'PROD_MYPAGE_04', 'PROD_MYPAGE_07', 'PROD_SHOP_04', 'PROD_SHOP_05', 'UAT_APP_07', 'UAT_APP_09', 'UAT_APP_10'],
  },
  CO: {
    cluster: 'SMB', searchApiPath: 'newhybris',
    features: { scPlus: false },
    excludedTcs: ['PROD_BUY_06', 'PROD_LOGIN_06', 'PROD_LOGIN_07', 'UAT_APP_07'],
  },
  CZ: {
    cluster: 'SMN3', searchApiPath: 'newhybris',
    excludedTcs: ['PROD_BUY_06', 'PROD_LOGIN_06', 'PROD_LOGIN_07', 'PROD_MYPAGE_07', 'UAT_APP_07'],
  },
  DE: {
    cluster: 'SMN5', searchApiPath: 'newhybris',
    features: { tradeUp: false, sim: true },
    excludedTcs: ['PROD_BUY_06', 'PROD_LOGIN_07', 'PROD_MYPAGE_04', 'PROD_MYPAGE_07'],
  },
  ES: {
    cluster: 'SMN',
    excludedTcs: ['PROD_BUY_06', 'PROD_LOGIN_06', 'PROD_LOGIN_07', 'PROD_MYPAGE_04', 'UAT_APP_07'],
  },
  FR: {
    cluster: 'SMN2', searchApiPath: 'newhybris',
    features: { sim: true },
    excludedTcs: ['PROD_BUY_06', 'PROD_LOGIN_06', 'PROD_LOGIN_07', 'PROD_MYPAGE_04', 'UAT_APP_07', 'UAT_APP_08'],
  },
  HK: {
    cluster: 'SMZ',
    excludedTcs: ['PROD_BUY_06', 'PROD_LOGIN_06', 'PROD_LOGIN_07', 'UAT_APP_07'],
  },
  HK_EN: {
    cluster: 'SMZ',
    excludedTcs: ['PROD_BUY_06', 'PROD_LOGIN_06', 'PROD_LOGIN_07', 'UAT_APP_07'],
  },
  HU: {
    cluster: 'SMN',
    features: { scPlus: false },
    excludedTcs: ['PROD_BUY_06', 'PROD_LOGIN_06', 'PROD_LOGIN_07', 'PROD_MYPAGE_07', 'UAT_APP_07'],
  },
  ID: {
    cluster: 'SMS', searchApiPath: 'newhybris',
    features: { tradeUp: false },
    excludedTcs: ['PROD_BUY_06', 'PROD_LOGIN_06', 'PROD_LOGIN_07', 'UAT_APP_07'],
  },
  IL: {
    cluster: 'SMI',
    features: { tradeUp: false, scPlus: false, rewards: false },
    excludedTcs: ['PROD_BUY_06', 'PROD_LOGIN_06', 'PROD_LOGIN_07', 'PROD_MYPAGE_04', 'PROD_MYPAGE_07', 'UAT_APP_07'],
  },
  IN: {
    cluster: 'SMI', app: 'IN', searchApiPath: 'gpv2',
    excludedTcs: ['PROD_BUY_06', 'PROD_HOME_05', 'PROD_LOGIN_07', 'PROD_SHOP_04', 'UAT_APP_07'],
  },
  IT: {
    cluster: 'SMN',
    excludedTcs: ['PROD_BUY_06', 'PROD_LOGIN_06', 'PROD_LOGIN_07', 'UAT_APP_07'],
  },
  JP: {
    cluster: 'SMA',
    features: { tradeUp: false, scPlus: false },
    excludedTcs: ['PROD_BUY_06', 'PROD_BUY_07', 'PROD_CHECKOUT_02', 'PROD_LOGIN_06', 'PROD_LOGIN_07', 'UAT_APP_07'],
  },
  MX: {
    cluster: 'SMB', searchApiPath: 'newhybris',
    excludedTcs: ['PROD_BUY_05', 'PROD_BUY_06', 'PROD_LOGIN_06', 'PROD_LOGIN_07', 'UAT_APP_07'],
  },
  MY: {
    cluster: 'SMS',
    excludedTcs: ['PROD_BUY_06', 'PROD_LOGIN_06', 'PROD_LOGIN_07', 'UAT_APP_07'],
  },
  NL: {
    cluster: 'SMN2', searchApiPath: 'newhybris',
    excludedTcs: ['PROD_BUY_06', 'PROD_LOGIN_06', 'PROD_LOGIN_07', 'PROD_MYPAGE_04', 'PROD_MYPAGE_07', 'UAT_APP_07'],
  },
  NZ: {
    cluster: 'SMS',
    excludedTcs: ['PROD_BUY_06', 'PROD_LOGIN_06', 'PROD_LOGIN_07', 'UAT_APP_07'],
  },
  PE: {
    cluster: 'SMB', searchApiPath: 'newhybris',
    features: { scPlus: false },
    excludedTcs: ['PROD_BUY_06', 'PROD_LOGIN_06', 'PROD_LOGIN_07', 'UAT_APP_07'],
  },
  PH: {
    cluster: 'SMS', searchApiPath: 'newhybris',
    excludedTcs: ['PROD_BUY_06', 'PROD_LOGIN_06', 'PROD_LOGIN_07', 'UAT_APP_07'],
  },
  PL: {
    cluster: 'SMN3', searchApiPath: 'newhybris',
    excludedTcs: ['PROD_BUY_05', 'PROD_BUY_06', 'PROD_LOGIN_06', 'PROD_LOGIN_07', 'UAT_APP_07'],
  },
  PT: {
    cluster: 'SMN',
    excludedTcs: ['PROD_BUY_06', 'PROD_LOGIN_06', 'PROD_LOGIN_07', 'PROD_MYPAGE_04', 'UAT_APP_07'],
  },
  RO: {
    cluster: 'SMN3', searchApiPath: 'newhybris',
    excludedTcs: ['PROD_BUY_06', 'PROD_LOGIN_06', 'PROD_LOGIN_07', 'PROD_MYPAGE_06', 'PROD_MYPAGE_07', 'UAT_APP_07'],
  },
  SA: {
    cluster: 'SMI',
    features: { tradeUp: false, wishlist: false },
    excludedTcs: ['PROD_BACKWARD_02', 'PROD_BUY_06', 'PROD_LOGIN_06', 'PROD_LOGIN_07', 'UAT_APP_07'],
  },
  SA_EN: {
    cluster: 'SMI',
    features: { tradeUp: false, wishlist: false },
    excludedTcs: ['PROD_BACKWARD_02', 'PROD_BUY_06', 'PROD_LOGIN_06', 'PROD_LOGIN_07', 'UAT_APP_07'],
  },
  SE: {
    cluster: 'SMN',
    features: { eup: true, sim: true },
    excludedTcs: ['PROD_BUY_06', 'PROD_LOGIN_06', 'PROD_LOGIN_07', 'PROD_MYPAGE_04', 'PROD_MYPAGE_07'],
  },
  SG: {
    cluster: 'SMS',
    excludedTcs: ['PROD_BUY_06', 'PROD_LOGIN_06', 'PROD_LOGIN_07', 'UAT_APP_07'],
  },
  TH: {
    cluster: 'SMS',
    excludedTcs: ['PROD_BUY_06', 'PROD_LOGIN_06', 'PROD_LOGIN_07', 'UAT_APP_07'],
  },
  TR: {
    cluster: 'SMI', searchApiPath: 'newhybris',
    features: { tradeUp: false },
    excludedTcs: ['PROD_BUY_06', 'PROD_LOGIN_06', 'PROD_LOGIN_07', 'PROD_MYPAGE_04', 'UAT_APP_07'],
  },
  TW: {
    cluster: 'SMS',
    features: { scPlus: false, wishlist: false },
    excludedTcs: ['PROD_BACKWARD_02', 'PROD_BUY_06', 'PROD_LOGIN_06', 'PROD_LOGIN_07', 'UAT_APP_07'],
  },
  UK: {
    cluster: 'SMN4', searchApiPath: 'newhybris',
    features: { sim: true },
    excludedTcs: ['PROD_BUY_07', 'PROD_LOGIN_06', 'PROD_LOGIN_07'],
  },
  US: {
    cluster: 'SMU', app: 'US',
    features: { tradeUp: false, sim: true, wishlist: false },
    excludedTcs: ['PROD_BACKWARD_02', 'PROD_BUY_06', 'PROD_HOME_05', 'PROD_LOGIN_06', 'PROD_LOGIN_07', 'PROD_MYPAGE_02', 'PROD_SHOP_04'],
  },
  VN: {
    cluster: 'SMS',
    excludedTcs: ['PROD_BUY_06', 'PROD_LOGIN_06', 'PROD_LOGIN_07', 'UAT_APP_07'],
  },
  ZA: {
    cluster: 'SMI',
    features: { tradeIn: false, tradeUp: false },
    excludedTcs: ['PROD_BUY_06', 'PROD_LOGIN_06', 'PROD_LOGIN_07', 'UAT_APP_07'],
  },
} as const satisfies Record<string, SiteProfile>;

export type SiteCode = keyof typeof SITE_PROFILES;
