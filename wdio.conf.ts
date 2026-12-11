import fs from 'node:fs';
import path from 'node:path';
import { currentTestCases, getRunConfig, getSpecs } from './config/run.config';
import { loadSite } from './config/site';
import { closeReportDb } from './test/helpers/db.helper';
import { reportTestResult } from './test/helpers/report.helper';
import { printTestPlan } from './test/helpers/tc-filter.helper';
import { BasePage } from './test/pages/base.page';

// Local settings and DB access key (git-ignored); already-set env vars win
if (fs.existsSync(path.join(__dirname, '.env'))) {
  process.loadEnvFile(path.join(__dirname, '.env'));
}

const runConfig = getRunConfig();
/** Failure screenshots taken per TC in this run (TC runner) */
const shotCount = new Map<string, number>();

if (runConfig.siteCode === 'ALL') {
  throw new Error(
    'SITE=ALL requires the work-queue runner. Set siteCode to one code in config/run.config.ts (e.g. DE).'
  );
}

if (runConfig.reportDb && !runConfig.releaseName) {
  throw new Error(
    'releaseName is required when reportDb is enabled. Set it in config/run.config.ts or pass --release Rxx'
  );
}

const siteData = loadSite(runConfig.siteCode);
const testCases = currentTestCases();

if (runConfig.dryRun) {
  printTestPlan();
  process.exit(0);
}

console.log(
  `[run] site=${runConfig.siteCode} testType=${runConfig.testType} env=${runConfig.environment} tcs=${testCases.length} ` +
    `releaseName=${runConfig.releaseName || '(none)'} reportDb=${runConfig.reportDb} ` +
    `package=${siteData.appPackage} udid=${runConfig.udid || '(auto)'} ` +
    `appiumPort=${runConfig.appiumPort} systemPort=${runConfig.systemPort} ` +
    `chromedriverPort=${runConfig.chromedriverPort}`
);

export const config: WebdriverIO.Config = {
  runner: 'local',
  specs: getSpecs(runConfig.testType, testCases),
  maxInstances: 1,
  port: runConfig.appiumPort,
  capabilities: [
    {
      platformName: 'Android',
      'appium:automationName': 'UiAutomator2',
      'appium:appPackage': siteData.appPackage,
      'appium:appActivity': siteData.appActivity,
      'appium:noReset': true,
      'appium:autoGrantPermissions': true,
      'appium:newCommandTimeout': 240,
      'appium:autoWebview': false,
      'appium:autoLaunch': false,
      'appium:systemPort': runConfig.systemPort,
      'appium:chromedriverPort': runConfig.chromedriverPort,
      // Cap the UI idle wait before each action (default 10s); 0 loses taps during screen transitions (device Settings)
      'appium:settings[waitForIdleTimeout]': 3000,
      ...(runConfig.udid ? { 'appium:udid': runConfig.udid } : {}),
    } as WebdriverIO.Capabilities,
  ],
  logLevel: 'warn',
  waitforTimeout: 10000,
  connectionRetryTimeout: 120000,
  connectionRetryCount: 3,
  services: [
    [
      'appium',
      {
        args: {
          port: runConfig.appiumPort,
          relaxedSecurity: true,
        },
      },
    ],
  ],
  framework: 'mocha',
  reporters: ['spec'],
  mochaOpts: {
    ui: 'bdd',
    timeout: 900000,
  },
  before: async (_capabilities, specs) => {
    if (specs.length === 1 && specs[0].includes('_call-api.spec.ts')) {
      return;
    }
    // 4 = already in the foreground; otherwise the app (re)starts through loading screens before its first screen (Home, login page or "Select profile")
    const alreadyOpen = (await driver.queryAppState(siteData.appPackage)) === 4;
    await driver.activateApp(siteData.appPackage);
    if (!alreadyOpen) {
      await new BasePage().waitForAppLoaded(60000);
    }
  },
  afterTest: async (test, _context, result) => {
    const failed = !result.passed && !(result as { skipped?: boolean }).skipped && !/\[SKIPPED\]/i.test(result.error?.message ?? '');
    // TC runner: failure screenshot at the moment of failure → errorShots/<SITE>_<test title>_<time>.png (errorShots/ is git-ignored)
    // Not for failures the screen can't explain (stock API, a previous TC's precondition), and at most 5 per TC in one run (FS: many SKUs)
    const reason = result.error?.message ?? '';
    const tcKey = test.title.split(' [')[0];
    const shots = (shotCount.get(tcKey) ?? 0) + 1;
    if (failed && !/Incomplete precondition|\[OutOfStock\]|\[OOS\]/i.test(reason) && shots <= 5) {
      shotCount.set(tcKey, shots);
      const dir = path.join(__dirname, 'errorShots');
      fs.mkdirSync(dir, { recursive: true });
      const name = `${runConfig.siteCode}_${test.title}`.replace(/[^\w.-]+/g, '_').slice(0, 150);
      await driver.saveScreenshot(path.join(dir, `${name}_${Date.now()}.png`)).catch(() => {});
    }
    // TC runner: one line per finished test, so its progress bar moves test by test (FS: SKU by SKU)
    console.log(`[tc-result] ${result.passed ? 'passed' : failed ? 'failed' : 'skipped'} ${test.title}`);
    await reportTestResult(result);
  },
  after: async () => {
    await closeReportDb();
  },
};
