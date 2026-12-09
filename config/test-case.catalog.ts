import type { AppEnvironment } from './run.config';
import type { SiteFeatureName } from './site-profile';

/**
 * Every TC of the project, in two groups. Which group a test type uses is set by TEST_TYPES in config/run.config.ts.
 * - Each list is in run order (spec files run in this order).
 * - A TC not selected (test type, env, --tc) is neither run nor reported.
 * - A TC excluded for the site (requiredFeatures, or excludedTcs in config/site-profile.ts) is reported as N/A.
 * - description: "Guest:" / "Registered:" marks the login state the TC starts from.
 */
export interface TestCaseMeta {
  tcId: string;
  /** Environments the TC can run on; any other env skips it. */
  envs: AppEnvironment[];
  /** Also runs in Sanity (common TCs only). Without it the TC is left out of Sanity. */
  sanity?: true;
  /** Site features required to run the TC; on a site with any of them off, the TC is reported as N/A. */
  requiredFeatures?: SiteFeatureName[];
  /** What the TC checks, in a few words. */
  description: string;
}

/** Common TCs: Sanity, Phase3, Hotfix, WebRT. */
export const commonTcs: TestCaseMeta[] = [
  // First: saves a valid SKU per site to data/products/prod for the TCs after it (prod only)
  { tcId: 'CALL_API', envs: ['prod'], sanity: true, description: 'Save a valid SKU per site via API' },

  // Grouped by area
  { tcId: 'PROD_HOME_01', envs: ['prod', 'stg'], sanity: true, description: 'Guest: initial setup, TrustArc cookie' },
  { tcId: 'PROD_HOME_03_1', envs: ['prod', 'stg'], description: 'Guest: BNB tabs, header Chat/Search' },
  { tcId: 'PROD_HOME_02', envs: ['prod', 'stg'], sanity: true, description: 'Registered: initial setup, auto login, TrustArc cookie' },
  { tcId: 'PROD_HOME_03', envs: ['prod', 'stg'], description: 'BNB tabs, header Chat/Search' },
  { tcId: 'PROD_HOME_04', envs: ['prod'], description: 'T&C folded, links' },
  { tcId: 'PROD_SHOP_01', envs: ['prod'], sanity: true, description: 'Shop L0/L1 to PF, BC/PD name' },
  { tcId: 'PROD_SHOP_02', envs: ['prod'], sanity: true, requiredFeatures: ['wishlist'], description: 'Wishlist add/remove, move to Cart' },
  { tcId: 'PROD_SHOP_03', envs: ['prod'], sanity: true, description: 'Shop menus links' },
  { tcId: 'PROD_SHOP_04', envs: ['prod', 'stg'], sanity: true, description: 'Change country, stay logged in' },
  { tcId: 'PROD_SHOP_05', envs: ['prod'], sanity: true, requiredFeatures: ['wishlist'], description: 'Guest: Wishlist icon login popup' },
  { tcId: 'PROD_SHOP_06', envs: ['prod'], description: 'PF filter and sort' },
  { tcId: 'PROD_OFFER_01', envs: ['prod'], sanity: true, description: 'Offers RTB links' },
  { tcId: 'PROD_OFFER_02', envs: ['prod'], description: 'Offers category tabs' },
  { tcId: 'PROD_MYPAGE_01', envs: ['prod'], sanity: true, description: 'Account profile link' },
  { tcId: 'PROD_MYPAGE_02', envs: ['prod', 'stg'], sanity: true, description: 'Account Dashboard menus' },
  { tcId: 'PROD_MYPAGE_03', envs: ['prod'], sanity: true, description: 'Account menus (My Orders~Inbox)' },
  { tcId: 'PROD_MYPAGE_04', envs: ['prod'], description: 'Account recommended product to BC/PD' },
  { tcId: 'PROD_MYPAGE_05', envs: ['prod'], description: 'Account sub-menus (Support~Logout)' },
  { tcId: 'PROD_MYPAGE_06', envs: ['prod'], description: 'Account address edit on Checkout' },
  { tcId: 'PROD_MYPAGE_07', envs: ['prod'], description: 'Account Estore/EPP options' },
  { tcId: 'PROD_MYPAGE_08', envs: ['prod'], description: 'Account header Search/Chat' },
  { tcId: 'PROD_REWARD_01', envs: ['prod'], sanity: true, requiredFeatures: ['rewards'], description: 'Rewards points match' },
  { tcId: 'PROD_BUY_01', envs: ['prod'], sanity: true, requiredFeatures: ['tradeIn'], description: 'BC Trade-In to Cart' },
  { tcId: 'PROD_BUY_02', envs: ['prod'], sanity: true, requiredFeatures: ['scPlus'], description: 'BC SC+ to Cart' },
  { tcId: 'PROD_BUY_03', envs: ['prod'], sanity: true, requiredFeatures: ['sim'], description: 'BC SIM to Cart' },
  { tcId: 'PROD_BUY_04', envs: ['prod'], sanity: true, requiredFeatures: ['eup'], description: 'BC EUP to Cart' },
  { tcId: 'PROD_BUY_05', envs: ['prod'], sanity: true, requiredFeatures: ['tradeUp'], description: 'PD Trade-Up to Cart' },
  { tcId: 'PROD_BUY_06', envs: ['prod'], sanity: true, description: 'Native PD for VD' },
  { tcId: 'PROD_BUY_07', envs: ['prod'], sanity: true, description: 'AR on TV/Monitor PD' },
  { tcId: 'PROD_BUY_08', envs: ['prod'], description: 'Add-on page to Cart' },
  { tcId: 'PROD_BUY_09', envs: ['prod'], description: 'Price match PF/BC/Cart/Checkout' },
  { tcId: 'PROD_CART_01', envs: ['prod'], sanity: true, description: 'Cart quantity, remove, icon count' },
  { tcId: 'PROD_CART_02', envs: ['prod'], sanity: true, requiredFeatures: ['tradeIn'], description: 'Cart Trade-In to payment' },
  { tcId: 'PROD_CART_03', envs: ['prod'], sanity: true, requiredFeatures: ['scPlus'], description: 'Cart SC+ to payment' },
  { tcId: 'PROD_CART_04', envs: ['prod'], sanity: true, requiredFeatures: ['eup'], description: 'Cart EUP to payment' },
  { tcId: 'PROD_CART_05', envs: ['prod'], sanity: true, requiredFeatures: ['tradeUp'], description: 'Cart Trade-Up to payment' },
  { tcId: 'PROD_CART_06', envs: ['prod'], description: 'Cart product name to BC/PD' },
  { tcId: 'PROD_CHECKOUT_01', envs: ['prod'], sanity: true, description: 'BC to Checkout order summary' },
  { tcId: 'PROD_CHECKOUT_02', envs: ['prod'], sanity: true, description: 'IM/VD/HA to payment' },
  { tcId: 'PROD_CHECKOUT_03', envs: ['prod'], sanity: true, description: 'Guest: BC to payment' },
  { tcId: 'PROD_CHECKOUT_04', envs: ['prod'], description: 'Checkout Edit buttons' },
  { tcId: 'PROD_SEARCH_01', envs: ['prod'], sanity: true, description: 'Keyword search, history' },
  { tcId: 'PROD_SEARCH_02', envs: ['prod'], description: 'Trending search, history' },
  { tcId: 'PROD_SEARCH_03', envs: ['prod'], description: 'SKU search, filter/sort' },
  { tcId: 'PROD_SEARCH_04', envs: ['prod'], description: 'Product name search, filter/sort' },
  { tcId: 'PROD_SEARCH_05', envs: ['prod'], description: 'Local language search, filter/sort' },
  { tcId: 'PROD_SEARCH_06', envs: ['prod'], description: 'Blacklist words, no result' },
  { tcId: 'PROD_SEARCH_07', envs: ['prod'], description: 'Suggested search to PF' },
  { tcId: 'PROD_SEARCH_08', envs: ['prod'], requiredFeatures: ['wishlist'], description: 'Search PF Wishlist add/remove' },
  { tcId: 'PROD_LOGIN_01', envs: ['prod'], sanity: true, description: 'Guest: SSO Email on Account' },
  { tcId: 'PROD_LOGIN_02', envs: ['prod'], sanity: true, description: 'Guest: SSO Gmail on Account' },
  { tcId: 'PROD_LOGIN_03', envs: ['prod', 'stg'], sanity: true, description: 'Guest: SSO Gmail on empty Cart' },
  { tcId: 'PROD_LOGIN_04', envs: ['prod'], sanity: true, description: 'Registered: logout/login on Account' },
  { tcId: 'PROD_LOGIN_05', envs: ['prod'], sanity: true, description: 'Guest: auto login, Continue to checkout' },
  { tcId: 'PROD_LOGIN_06', envs: ['prod'], sanity: true, description: 'Guest: auto login, Cart Login' },
  { tcId: 'PROD_LOGIN_07', envs: ['prod'], sanity: true, description: 'Guest: auto login, Checkout Login' },
  { tcId: 'PROD_LOGIN_08', envs: ['prod'], sanity: true, description: 'Registered: logout after SSO delete' },
  { tcId: 'PROD_BACKWARD_01', envs: ['prod'], sanity: true, description: 'PF to payment and back' },
  { tcId: 'PROD_BACKWARD_02', envs: ['prod'], description: 'Wishlist to payment and back' },
  { tcId: 'PROD_BACKWARD_03', envs: ['prod'], description: 'Back from Chat, KV, search' },
  // Last: clears app data and leaves the debug/backend setup off
  { tcId: 'PROD_HOME_05', envs: ['prod', 'stg'], description: 'Guest: change country' },
];

/** Flagship TCs: FlagshipUAT (stg), FlagshipPost (prod, PostUnpack). */
export const flagshipTcs: TestCaseMeta[] = [
  { tcId: 'UAT_APP_01', envs: ['prod', 'stg'], description: 'PF card to BC/PD' },
  { tcId: 'UAT_APP_02', envs: ['prod', 'stg'], description: 'BC product to Cart' },
  { tcId: 'UAT_APP_03', envs: ['prod', 'stg'], requiredFeatures: ['tradeIn'], description: 'BC Trade-In' },
  { tcId: 'UAT_APP_04', envs: ['prod', 'stg'], requiredFeatures: ['tradeIn'], description: 'Trade-In to Cart' },
  { tcId: 'UAT_APP_05', envs: ['prod', 'stg'], requiredFeatures: ['scPlus'], description: 'BC SC+' },
  { tcId: 'UAT_APP_06', envs: ['prod', 'stg'], requiredFeatures: ['scPlus'], description: 'SC+ to Cart' },
  { tcId: 'UAT_APP_07', envs: ['prod', 'stg'], requiredFeatures: ['sim'], description: 'BC SIM' },
  { tcId: 'UAT_APP_08', envs: ['prod', 'stg'], requiredFeatures: ['sim'], description: 'SIM to Cart' },
  { tcId: 'UAT_APP_09', envs: ['prod', 'stg'], requiredFeatures: ['eup'], description: 'BC EUP' },
  { tcId: 'UAT_APP_10', envs: ['prod', 'stg'], requiredFeatures: ['eup'], description: 'EUP to Cart' },
  { tcId: 'UAT_APP_11', envs: ['prod', 'stg'], description: 'PF category chip' },
];

/** Every TC, both groups. */
export const testCaseCatalog: TestCaseMeta[] = [...commonTcs, ...flagshipTcs];

export function getTestCaseMeta(tcId: string): TestCaseMeta {
  const meta = testCaseCatalog.find((tc) => tc.tcId === tcId);
  if (!meta) {
    throw new Error(`Unknown test case id: ${tcId}`);
  }
  return meta;
}
