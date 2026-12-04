/** First-launch / initial setup screens (country, TrustArc, T&C, notification, Get Started). */
export class OnboardingLocator {
  /** Country list row. Full label, including the parenthesis, e.g. "Chile (Español)". */
  countryListItem(countryName: string) {
    const name = countryName.replace(/'/g, '');
    return $(`//android.widget.RadioButton[contains(@content-desc, '${name}')]`);
  }

  /** Confirm on the country list. */
  get countryContinueButton() {
    return $(
      `//android.widget.Button[
        @content-desc = 'Continue' or
        @content-desc = 'Ok' or
        @content-desc = 'OK' or
        @content-desc = 'ACEPTAR' or
        @content-desc = 'Weiter' or
        @content-desc = 'Continuar' or
        @content-desc = 'Continuer' or
        @content-desc = 'Continua' or
        @content-desc = 'Kontynuuj' or
        @content-desc = 'Pokračovat' or
        @content-desc = 'Continuă' or
        @content-desc = 'Siguiente' or
        @content-desc = 'Next' or
        @content-desc = 'Következő' or
        @content-desc = 'موافق' or
        @content-desc = '繼續' or
        @content-desc = '继续' or
        @content-desc = ' אישור' or
        @content-desc = 'はい' or
        @content-desc = '次へ' or
        @content-desc = 'ตกลง' or
        @content-desc = '確認' or
        @content-desc = 'Tiếp tục' or
        @content-desc = 'Onayla' or 
        @content-desc = 'Si'
      ]`
    );
  }

  /** TrustArc consent screen (TrustArcConsentActivity) — WebView that holds the consent buttons */
  get trustArcWebView() {
    return $(`//android.webkit.WebView[contains(@resource-id, 'truste_web_view')]`);
  }

  /** US only: opens the TrustArc consent from the Cookie Preference Settings entry */
  get trustArcCookieUsEntry() {
    return $(
      `//*[@class='android.widget.TextView' and (@text='Cookie Preference Settings' or .='Cookie Preference Settings')]`
    );
  }

  /** US TrustArc select YES/NO options */
  trustArcUsChoiceOptions(choice: 'YES' | 'NO') {
    return $$(`//*[@class='android.view.View' and (@text='${choice}' or .='${choice}')]`);
  }

  /** US TrustArc Save after choosing YES/NO. */
  get trustArcUsSaveButton() {
    return $(`//android.widget.Button[contains(@text, 'Save')]`);
  }

  /** TrustArc consent "Accept all" */
  get trustArcAcceptButton() {
    return $(
      `//android.widget.Button[
        (
          contains(@text, 'Accept') or
          contains(@text, 'Accepter') or
          contains(@text, 'Aceptar') or
          contains(@text, 'Accetta') or
          contains(@text, 'Alle akzeptieren') or
          contains(@text, 'aanvaarden') or
          contains(@text, 'Zatwierdź') or
          contains(@text, 'Přijmout') or
          contains(@text, 'elfogadása') or
          contains(@text, 'De acord cu') or
          contains(@text, 'Aceitar') or
          contains(@text, 'accepter') or
          contains(@text, 'Godkänn alla') or
          contains(@text, 'Çerezleri kabul et')
        )
        and not(contains(@text, 'Fortsätt utan att acceptera'))
      ]`
    );
  }

  /** TrustArc consent "Decline all" */
  get trustArcDeclineButton() {
    return $(
      `//android.widget.Button[
        contains(@text, 'Refuser tout') or
        contains(@text, 'Fortfahren ohne zu akzeptieren') or
        contains(@text, 'Odmítnout vše') or
        contains(@text, 'Rechazar todas') or
        contains(@text, 'Tout refuser') or
        contains(@text, 'Összes elutasítása') or
        contains(@text, 'Rifiuta tutto') or
        contains(@text, 'Alles afwijzen') or
        contains(@text, 'Odrzuć wszystkie') or
        contains(@text, 'Respinge Toate') or
        contains(@text, 'Tümünü reddet') or
        contains(@text, 'Decline All') or
        contains(@text, 'Fortsätt utan att acceptera') or
        contains(@text, 'Alles weigeren') or
        contains(@text, 'Recusar') or
        contains(@text, 'Zorunlu çerezleri kabul et') or
        contains(@text, 'Decline all')
      ]`
    );
  }

  /** First-launch Terms and Conditions checkbox */
  get tncCheckbox() {
    return $(`//android.widget.CheckBox[@resource-id = '']`);
  }

  /** CN agreement popup "同意" */
  get tncAgreeButton() {
    return $(`//android.widget.Button[@content-desc = '同意']`);
  }

  /** "Yes" is the first radio on the notification screen, "No" the second */
  notificationRadio(option: 'yes' | 'no') {
    return $(`(//android.view.View[@clickable = 'true']/android.widget.RadioButton)[${option === 'yes' ? 1 : 2}]`);
  }

  /** Disabled until a notification option is selected */
  get getStartedButton() {
    return $(
      `//android.widget.Button[
        @content-desc = 'Get Started' or
        @content-desc = 'Get started' or
        @content-desc = 'Avanti' or
        @content-desc = 'ابدأ الآن' or
        @content-desc = 'Débutez' or
        @content-desc = 'Jetzt starten' or
        @content-desc = 'Comenzar' or
        @content-desc = 'Commencer' or
        @content-desc = 'Empecemos' or
        @content-desc = 'Mulai' or
        @content-desc = 'Bắt đầu' or
        @content-desc = '开始使用' or
        @content-desc = 'Aan de slag' or
        @content-desc = 'Rozpocznij' or
        @content-desc = 'Kom igång' or
        @content-desc = 'เริ่มเลย' or
        @content-desc = 'ابدأ' or
        @content-desc = '開始' or
        @content-desc = "Los geht's" or
        @content-desc = 'Začít' or
        @content-desc = 'Kezdés' or
        @content-desc = 'Începe' or
        @content-desc = ' בואו נתחיל' or
        @content-desc = 'はじめる' or
        @content-desc = 'Começar' or
        @content-desc = 'Başlayın'
      ]`
    );
  }
}
