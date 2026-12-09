import { getSiteData, loadSite, LoadedSite } from '../../config/site';
import { setCurrentTc, takeRecordedFailures } from './report.helper';
import { currentTestCases, getRunConfig } from '../../config/run.config';
import { TestCaseMeta, getTestCaseMeta } from '../../config/test-case.catalog';

export function currentSiteCode(): string {
  return getRunConfig().siteCode;
}

/** Why the TC is N/A on the site (excludedTcs or a required feature off); undefined = runs. */
export function notApplicableReason(site: LoadedSite, meta: TestCaseMeta): string | undefined {
  if (site.excludedTcs.includes(meta.tcId)) {
    return 'excludedTcs';
  }
  const off = (meta.requiredFeatures ?? []).filter((feature) => site.features[feature] === false);
  return off.length > 0 ? `${off.join(', ')} off` : undefined;
}

export function shouldRunTestCase(site: LoadedSite, meta: TestCaseMeta): boolean {
  return notApplicableReason(site, meta) === undefined;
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

  // Not selected (--test-type, --env, --tc): skipped without a DB row
  if (!currentTestCases().includes(meta)) {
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

/** --dry-run: prints each selected TC as run or N/A (with the reason) for the site. */
export function printTestPlan(siteCode: string = currentSiteCode()): void {
  const { testType, environment, tcIds } = getRunConfig();
  const site = loadSite(siteCode);
  const testCases = currentTestCases();
  console.log(
    `[dry-run] testType=${testType} env=${environment} site=${siteCode}${tcIds ? ` tc=${tcIds.join(',')}` : ''} — ${testCases.length} TCs`
  );
  for (const meta of testCases) {
    const reason = notApplicableReason(site, meta);
    console.log(`  ${reason ? 'N/A' : 'run'}  ${meta.tcId.padEnd(18)} ${reason ?? meta.description}`);
  }
}
