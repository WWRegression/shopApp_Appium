import { getRunConfig } from '../../../config/run.config';
import { loadFlagshipProducts } from '../../../config/products';
import { runOrSkip } from '../../helpers/tc-filter.helper';
import { toShopCategory, toPfCardQuery, checkPrecondition, checkOutOfStock, isNotApplicable } from '../../helpers/flagship.helper';
import { ShopPage } from '../../pages/shop.page';
import { PfPage } from '../../pages/pf.page';
import { BcPage } from '../../pages/bc.page';
import { CartPage } from '../../pages/cart.page';
import { SplashPage } from '../../pages/splash.page';

/** UAT_APP_05: SC+ added on BC / UAT_APP_06: SC+ kept in the cart. 06 runs only after 05 passed for the same SKU (checkPrecondition). */
describe('UAT_APP_05 / UAT_APP_06', () => {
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
      it(`UAT_APP_05 [${product.sku}]`, async function () {
        if (await isNotApplicable('UAT_APP_05', product, siteCode)) this.skip();
        await runOrSkip.call(this, 'UAT_APP_05', async () => {
          const bcPage = new BcPage();
          await new CartPage().clearCart();
          await new ShopPage().openCategory(toShopCategory(product));

          await new PfPage().selectPfCard(toPfCardQuery(product));
          await bcPage.prepareBcPage();
          await bcPage.selectOptions(product);
          await bcPage.verifyOptions(product);
          await bcPage.scPlus.addService();
          await bcPage.scPlus.verifyServiceApplied();
          await bcPage.tradeIn.selectNoForService();
          await bcPage.galaxyClub.selectNoForService();
        });
      });

      it(`UAT_APP_06 [${product.sku}]`, async function () {
        if (await isNotApplicable('UAT_APP_06', product, siteCode)) this.skip();
        await runOrSkip.call(this, 'UAT_APP_06', async (site) => {
          await checkPrecondition('UAT_APP_05');
          await checkOutOfStock(site, product.sku);

          const cartPage = new CartPage();
          await new BcPage().clickAddToCart();
          await new SplashPage().clickSplashContinue();
          await cartPage.prepareCartPage();
          await cartPage.verifySku(product.sku);
          await cartPage.scPlus.verifyServiceApplied();
        });
      });
    });
  }
});
