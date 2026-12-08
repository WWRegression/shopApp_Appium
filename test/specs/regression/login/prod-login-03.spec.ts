import { runOrSkip } from '../../../helpers/tc-filter.helper';
import { restartApp } from '../../../helpers/device.helper';
import { LoginPage } from '../../../pages/login.page';
import { MypagePage } from '../../../pages/mypage.page';
import { CartPage } from '../../../pages/cart.page';
import { OnboardingPage } from '../../../pages/onboarding.page';

/** (Not logged in on the device settings) Login by SSO (Gmail option) on the empty cart page. */
describe('PROD_LOGIN_03', () => {
  const loginPage = new LoginPage();
  const mypagePage = new MypagePage();
  const cartPage = new CartPage();
  const onboardingPage = new OnboardingPage();

  it('Guest - SSO Gmail login on empty cart page', async function () {
    await runOrSkip.call(this, 'PROD_LOGIN_03', async () => {
      await loginPage.signOutOnDevice();
      await restartApp();
      await mypagePage.dismissOverlays();
      await onboardingPage.clickAssuranceCancelIfShown();
      await loginPage.continueAsGuestIfShown();

      // Make sure the app is logged out
      await mypagePage.ensureLoggedOut();
      await mypagePage.verifyLoggedOut();

      await cartPage.clearCart();

      // Login on the empty cart page
      await cartPage.clickLoginOnCart();
      await loginPage.clickLoginBtnOnLoginPage();
      await loginPage.ssoLoginWithGmail();
      await loginPage.skipPurpose();

      await cartPage.verifyLoggedInOnCart();
      await mypagePage.verifyLoggedIn();
    });
  });
});
