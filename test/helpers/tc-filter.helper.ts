import { getSiteData, loadSite, LoadedSite } from '../../config/site';
import { setCurrentTc, takeRecordedFailures } from './report.helper';
import { getRunConfig, type TestType } from '../../config/run.config';
import { TestCaseMeta, getTestCaseMeta, listTestCasesForTestType } from '../../config/test-case.catalog';
import { currentEnvironment, currentTestType } from './env.helper';

export function currentSiteCode(): string {
  return getRunConfig().siteCode;
}

export function shouldRunTestCase(site: LoadedSite, meta: TestCaseMeta): boolean {
  if (site.excludedTcs.includes(meta.tcId)) {
    return false;
  }

  if (meta.requiredFeatures) {
    for (const feature of meta.requiredFeatures) {
      if (site.features[feature] === false) {
        return false;
      }
    }
  }

  return true;
}

/**
 * Mocha helper:
 *   runOrSkip.call(this, 'PROD_BUY_01', async (site) => { ... })
 */
export async function runOrSkip(
  this: Mocha.Context,
  tcId: string,
  fn: (site: LoadedSite, meta: TestCaseMeta) => Promise<void>
): Promise<void> {
  const meta = getTestCaseMeta(tcId);

  // Not in this test type or env: skipped without a DB row
  if (!meta.testTypes.includes(currentTestType()) || !meta.envs.includes(currentEnvironment())) {
    setCurrentTc(tcId, false);
    this.skip();
  }

  // From here every outcome is uploaded; a site exclusion is reported as N/A
  setCurrentTc(tcId);
  const site = getSiteData();
  if (!shouldRunTestCase(site, meta)) {
    this.skip();
  }

  // Failures recorded by markFailed fail the TC once its steps are done
  takeRecordedFailures();
  try {
    await fn(site, meta);
  } catch (error) {
    const recorded = takeRecordedFailures();
    if (recorded.length === 0) {
      throw error;
    }
    throw new Error([...recorded, (error as Error).message].join(' / '), { cause: error as Error });
  }
  const recorded = takeRecordedFailures();
  if (recorded.length > 0) {
    throw new Error(recorded.join(' / '));
  }
}

export function getRunnableTestCases(
  testType: TestType = currentTestType(),
  siteCode: string = currentSiteCode()
): TestCaseMeta[] {
  const site = loadSite(siteCode);
  return listTestCasesForTestType(testType, currentEnvironment()).filter((meta) => shouldRunTestCase(site, meta));
}
