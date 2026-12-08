import { runOrSkip } from '../../../helpers/tc-filter.helper';
import { LoginPage } from '../../../pages/login.page';
import { MypagePage } from '../../../pages/mypage.page';
import { ShopPage } from '../../../pages/shop.page';
import { OnboardingPage } from '../../../pages/onboarding.page';

/** Change country from Shop > Country and stay logged in, then switch back via My Page > Settings. */
describe('PROD_SHOP_04', () => {
  const shopPage = new ShopPage();
  const loginPage = new LoginPage();
  const mypagePage = new MypagePage();
  const onboardingPage = new OnboardingPage();

  it('change country and auto login via Country menu', async function () {
    await runOrSkip.call(this, 'PROD_SHOP_04', async (site) => {
      const target = site.countryName?.startsWith('Chile') ? 'Columbia (Español)' : 'Chile (Español)';

      await onboardingPage.clickAssuranceCancelIfShown();
      await shopPage.changeCountry(target);
      await loginPage.skipPurpose(30000);
      await shopPage.dismissOverlays();
      await shopPage.verifyCountry(target);
      await mypagePage.verifyLoggedIn();
      await mypagePage.changeCountryInSettings(site.countryName);
      await onboardingPage.clickAssuranceCancelIfShown();
      await loginPage.skipPurpose(30000);
      await shopPage.dismissOverlays();
      await shopPage.verifyCountry(site.countryName);
    });
  });
});
