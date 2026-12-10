import { getSiteData } from '../../../../config/site';
import { runOrSkip } from '../../../helpers/tc-filter.helper';
import { HomePage } from '../../../pages/home.page';
import { SearchPage } from '../../../pages/search.page';
import { MypagePage } from '../../../pages/mypage.page';
import { OnboardingPage } from '../../../pages/onboarding.page';

/** Each BNB tab shows the right page; header Chat/Search open chat page / search area. */
describe('PROD_HOME_03_1', () => {
  const homePage = new HomePage();
  const searchPage = new SearchPage();
  const mypagePage = new MypagePage();
  const onboardingPage = new OnboardingPage();

  it('Guest: BNB tabs + header Chat/Search open correctly', async function () {
    await runOrSkip.call(this, 'PROD_HOME_03_1', async () => {
      await mypagePage.ensureLoggedOut();
      if (getSiteData().initialSetup?.trustArcCookie) {
        await mypagePage.openCookiePreferencesMenu();
        await mypagePage.pressBack();
        await onboardingPage.selectTrustArcCookie('accept');
        await mypagePage.openCookiePreferencesMenu();
        await mypagePage.verifyTrustArcCookie('accept');
      }

      // Home
      await homePage.selectBnbMenu('home');
      await homePage.verifyPageByTitleAndBnb('home');
      await homePage.clickChat();
      await homePage.verifyChatOpened();
      await searchPage.openAndVerifyHeaderSearch();

      // Shop
      await homePage.selectBnbMenu('shop');
      await homePage.verifyPageByTitleAndBnb('shop');
      await homePage.clickChat();
      await homePage.verifyChatOpened();
      await searchPage.openAndVerifyHeaderSearch();

      // Offers
      await homePage.selectBnbMenu('offers');
      await homePage.dismissOverlays();
      await homePage.verifyPageByTitleAndBnb('offers');
      await homePage.clickChat();
      await homePage.verifyChatOpened();
      await searchPage.openAndVerifyHeaderSearch();

      // Cart
      await homePage.selectBnbMenu('cart');
      await homePage.verifyPageByTitleAndBnb('cart');
      await homePage.clickChat();
      await homePage.verifyChatOpened();
      await searchPage.openAndVerifyHeaderSearch();

      // Account
      await homePage.selectBnbMenu('mypage');
      await homePage.verifyPageByTitleAndBnb('mypage');
      await homePage.clickChat();
      await homePage.verifyChatOpened();
      await searchPage.openAndVerifyHeaderSearch();

      // The checkout must have stayed a guest checkout
      await mypagePage.verifyLoggedOut();
    });
  });
});
