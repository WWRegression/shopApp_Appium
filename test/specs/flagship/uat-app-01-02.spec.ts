import { getRunConfig } from '../../../config/run.config';
import { loadFlagshipProducts } from '../../../config/products';
import { runOrSkip } from '../../helpers/tc-filter.helper';
import { toShopCategory, toPfCardQuery, checkPrecondition, checkOutOfStock, isNotApplicable } from '../../helpers/flagship.helper';
import { ShopPage } from '../../pages/shop.page';
import { PfPage } from '../../pages/pf.page';
import { BcPage } from '../../pages/bc.page';
import { CartPage } from '../../pages/cart.page';
import { SplashPage } from '../../pages/splash.page';

/** UAT_APP_01: PF card to BC with the SKU options / UAT_APP_02: the same SKU and options in the cart. 02 runs only after 01 passed for the same SKU. */
describe('UAT_APP_01 / UAT_APP_02', () => {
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
      it(`UAT_APP_01 [${product.sku}]`, async function () {
        if (await isNotApplicable('UAT_APP_01', product, siteCode)) this.skip();
        await runOrSkip.call(this, 'UAT_APP_01', async () => {
          await new CartPage().clearCart();
          await new ShopPage().openCategory(toShopCategory(product));

          await new PfPage().selectPfCard(toPfCardQuery(product));
          const bcPage = new BcPage();
          await bcPage.prepareBcPage();
          await bcPage.selectOptions(product);
          await bcPage.verifyOptions(product);
          await bcPage.tradeIn.selectNoForService();
          await bcPage.scPlus.selectNoForService();
          await bcPage.galaxyClub.selectNoForService();
        });
      });

      it(`UAT_APP_02 [${product.sku}]`, async function () {
        if (await isNotApplicable('UAT_APP_02', product, siteCode)) this.skip();
        await runOrSkip.call(this, 'UAT_APP_02', async (site) => {
          await checkPrecondition('UAT_APP_01');
          await checkOutOfStock(site, product.sku);

          // The cart is checked against what the BC summary shows, as UAT_APP_01 left it
          const bcPage = new BcPage();
          const cartPage = new CartPage();
          const { summary, selected } = await bcPage.verifyOptions(product);
          await bcPage.clickAddToCart();
          await new SplashPage().clickSplashContinue();
          await cartPage.prepareCartPage();
          await cartPage.verifySku(summary.sku);
          await cartPage.verifyOptions(summary.sku, selected);
        });
      });
    });
  }
});
