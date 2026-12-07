import { runOrSkip } from '../../helpers/tc-filter.helper';
import { resolveProduct, getProductTypes } from '../../helpers/api.helper';
import { writeProdProductEntry } from '../../../config/products';

/**
 * Resolves a valid IM/VD/HA sku per site via API and writes data/products/prod/{SITE}.json
 * (same array format as stg2). Other TCs pick it up via getSiteData() when --env prod.
 * Runs first: it is the first TC in the catalog (spec order follows the catalog).
 */
describe('CALL_API', () => {
  it('resolve a valid sku per product type via API', async function () {
    await runOrSkip.call(this, 'CALL_API', async (site) => {
      for (const type of getProductTypes(site.siteCode)) {
        const product = await resolveProduct(site, type);
        if (!product) {
          console.warn(`[${site.siteCode}][${type}] no valid sku found — keeping static value`);
          continue;
        }
        writeProdProductEntry(site.siteCode, type, product);
        console.log(`[${site.siteCode}][${type}] → products/prod sku=${product.sku}`);
      }
    });
  });
});
