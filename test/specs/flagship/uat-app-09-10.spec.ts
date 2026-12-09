import { getRunConfig } from '../../../config/run.config';
import { loadFlagshipProducts } from '../../../config/products';
import { runOrSkip } from '../../helpers/tc-filter.helper';
import { toShopCategory, toPfCardQuery, checkPrecondition, checkOutOfStock, isNotApplicable } from '../../helpers/flagship.helper';
import { ShopPage } from '../../pages/shop.page';
import { PfPage } from '../../pages/pf.page';
import { BcPage } from '../../pages/bc.page';
import { CartPage } from '../../pages/cart.page';
import { SplashPage } from '../../pages/splash.page';

/** UAT_APP_09: EUP (Samsung Flex) added on BC / UAT_APP_10: EUP (Samsung Flex) kept in the cart. 10 runs only after 09 passed for the same SKU (checkPrecondition). */
describe('UAT_APP_09 / UAT_APP_10', () => {
  const siteCode = getRunConfig().siteCode;
  const products = loadFlagshipProducts(siteCode);

  if (products.length === 0) {
    it('no flagship SKUs for this site', function () {
      this.skip();
    });
    return;
  }

  for (const product of products) {
    describe(product.sku, () => {
      it(`UAT_APP_09 [${product.sku}]`, async function () {
        if (await isNotApplicable('UAT_APP_09', product, siteCode)) this.skip();
        await runOrSkip.call(this, 'UAT_APP_09', async () => {
          const bcPage = new BcPage();
          await new CartPage().clearCart();
          await new ShopPage().openCategory(toShopCategory(product));

          await new PfPage().selectPfCard(toPfCardQuery(product));
          await bcPage.prepareBcPage();
          await bcPage.selectOptions(product);
          await bcPage.verifyOptions(product);
          await bcPage.eup.addService();
          await bcPage.eup.verifyServiceApplied();
          await bcPage.tradeIn.selectNoForService();
          await bcPage.scPlus.selectNoForService();
          await bcPage.galaxyClub.selectNoForService();
        });
      });

      it(`UAT_APP_10 [${product.sku}]`, async function () {
        if (await isNotApplicable('UAT_APP_10', product, siteCode)) this.skip();
        await runOrSkip.call(this, 'UAT_APP_10', async (site) => {
          await checkPrecondition('UAT_APP_09');
          await checkOutOfStock(site, product.sku);

          const cartPage = new CartPage();
          await new BcPage().clickAddToCart();
          await new SplashPage().clickSplashContinue();
          await cartPage.prepareCartPage();
          await cartPage.verifySku(product.sku);
          await cartPage.eup.verifyServiceApplied();
        });
      });
    });
  }
});
