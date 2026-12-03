import { getRunConfig } from './run.config';

/** Product family used by search/SKU resolution and env product files. */
export type ProductType = 'IM' | 'VD' | 'HA';

/** Shape returned by CALL_API resolve — written into data/products/prod as EnvProduct. */
export interface ResolvedProduct {
  sku: string;
  color?: string;
  name?: string;
  storage?: string;
  /** Mapped from API scPlus / insurance. */
  scp?: boolean;
  tradeIn?: boolean;
  tradeUp?: boolean;
  sim?: boolean;
  eup?: boolean;
  /** VD/HA AEM warranty add-on (related-products API). */
  warranty?: boolean;
}

/** @deprecated Prefer data/products/{env}; kept for callers that expect IM/VD/HA keys. */
export type ResolvedSkuCache = Partial<Record<ProductType, ResolvedProduct>>;

export type ResolvedServiceFlag = keyof Pick<
  ResolvedProduct,
  'scp' | 'tradeIn' | 'tradeUp' | 'sim' | 'eup' | 'warranty'
>;

/** Reads current env product file as IM/VD/HA map (first of each type). */
export function getResolvedSkuCache(siteCode: string): ResolvedSkuCache {
  // Deferred: site.ts imports types from this module.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { readEnvProducts } = require('./site') as typeof import('./site');
  const products = readEnvProducts(siteCode);
  if (!products) {
    return {};
  }
  const out: ResolvedSkuCache = {};
  for (const p of products) {
    if (!out[p.type]) {
      out[p.type] = {
        sku: p.sku,
        color: p.color,
        name: p.name,
        storage: p.storage,
        scp: p.scp,
        tradeIn: p.tradeIn,
        tradeUp: p.tradeUp,
        sim: p.sim,
        eup: p.eup,
        warranty: p.warranty,
      };
    }
  }
  return out;
}

/** CALL_API → data/products/prod/{SITE}.json (array format, same as stg2). */
export function writeResolvedSkuEntry(siteCode: string, type: ProductType, product: ResolvedProduct): void {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { writeProdProductEntry } = require('./site') as typeof import('./site');
  writeProdProductEntry(siteCode, type, product);
}

/** First sku with service flag from data/products/{env}; else error. */
export function getSkuWithService(siteCode: string, service: ResolvedServiceFlag): string {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { findEnvSkuWithService, readEnvProducts } = require('./site') as typeof import('./site');
  if (readEnvProducts(siteCode)) {
    return findEnvSkuWithService(siteCode, service)!;
  }
  throw new Error(
    `No product file for ${siteCode} env=${getRunConfig().environment} — run CALL_API (prod) or add data/products/stg2/${siteCode}.json`
  );
}
