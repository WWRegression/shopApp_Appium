import { runOrSkip } from '../../../helpers/tc-filter.helper';
import { LoginPage } from '../../../pages/login.page';
import { MypagePage } from '../../../pages/mypage.page';
import { CartPage } from '../../../pages/cart.page';
import { CheckoutPage } from '../../../pages/checkout.page';
import { addToCart } from '../../../helpers/api.helper';

/** Verify that clicking Edit in Order Summary/Contact Details/Delivery Mode navigates back to the corresponding section. */
describe('PROD_CHECKOUT_04', function () {
  // Opening every payment method can exceed the default 240s on sites with many methods
  this.timeout(480000);

  const loginPage = new LoginPage();
  const mypagePage = new MypagePage();
  const cartPage = new CartPage();
  const checkoutPage = new CheckoutPage();

  it('Edit buttons in Order Summary/Contact Details/Delivery Mode navigate back to the corresponding section', async function () {
    await runOrSkip.call(this, 'PROD_CHECKOUT_04', async (site) => {
      // Registered checkout: the guest TC before it (PROD_CHECKOUT_03) leaves the app logged out.
      // Only IN removes the device account for its guest run, so it is added back before logging in.
      if (site.siteCode === 'IN') {
        await loginPage.preconditionSignedInOnDevice();
      }
      await mypagePage.ensureLoggedIn();

      await cartPage.clearCart();
      await addToCart(site.product.imSku);

      await cartPage.prepareCartPage();
      await cartPage.clickContinueToCheckout();
      await checkoutPage.prepareCheckoutPage();

      await checkoutPage.proceedToPayment();

      // Every payment method opens; checked before Edit, which leaves the payment step
      await checkoutPage.checkPaymentMethod(true);

      // Step Edit (bottom step first) > that step opens
      await checkoutPage.verifyEditInCheckoutSteps();

      // Order Summary Edit > Cart
      await checkoutPage.verifyEditInOrderSummary();
    });
  });
});
