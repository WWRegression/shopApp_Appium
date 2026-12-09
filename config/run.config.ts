/**
 * Run settings. Priority: CLI > env vars > defaults.
 *
 * The npm script passes the test type (--test-type). The env defaults to the test type's env; --env overrides it.
 *
 *   npm run test:flagshipUAT -- --site DE --release 30RC1_SENH
 *   npm run test:hotfix -- --site AU --tc PROD_CART_02,PROD_CHECKOUT_01
 *   npm run test:phase3 -- --site AU --dry-run
 *   npm run test:sanity -- --udid R5CTxxxx --appium-port 4725 --system-port 8201 --chromedriver-port 9516
 */
import fs from 'node:fs';
import path from 'node:path';
import { commonTcs, flagshipTcs, getTestCaseMeta, type TestCaseMeta } from './test-case.catalog';

export type AppEnvironment = 'stg' | 'prod';

/** TC group a test type uses: commonTcs or flagshipTcs in config/test-case.catalog.ts. */
export type TcGroup = 'common' | 'flagship';

export interface TestTypeDef {
  group: TcGroup;
  /** Only TCs marked sanity: true. */
  sanityOnly?: true;
  /** Default env; --env overrides it. */
  env: AppEnvironment;
}

/**
 * Test types (--test-type). Each key is the testType registered in ShopApp_releasemgt (report DB),
 * uploaded as is. Add a new one here only.
 */
export const TEST_TYPES = {
  Sanity: { group: 'common', sanityOnly: true, env: 'prod' },
  Phase3: { group: 'common', env: 'prod' },
  Hotfix: { group: 'common', env: 'prod' },
  WebRT: { group: 'common', env: 'stg' },
  FlagshipUAT: { group: 'flagship', env: 'stg' },
  FlagshipPost: { group: 'flagship', env: 'prod' },
} as const satisfies Record<string, TestTypeDef>;

export type TestType = keyof typeof TEST_TYPES;

/** Settings of this execution (CLI > env > defaults). */
export interface RunConfig {
  siteCode: string;
  testType: TestType;
  environment: AppEnvironment;
  tcIds?: string[];
  /** --dry-run: print the test plan and exit. */
  dryRun: boolean;
  releaseName: string;
  reportDb: boolean;
  /** FlagshipUAT (stg): when Add to Cart is unavailable, false → Planned, true → Fail. */
  flagshipSetupDone: boolean;
  /** Omitted → one of the connected devices. Required when several are connected. */
  udid?: string;
  appiumPort: number;
  systemPort: number;
  chromedriverPort: number;
}

/** Defaults. Each regression usually passes only --release. */
const defaults: Omit<RunConfig, 'environment' | 'tcIds' | 'dryRun'> = {
  siteCode: 'AU',
  testType: 'Sanity',
  releaseName: 'TESTDEV',
  reportDb: true,
  flagshipSetupDone: false,
  appiumPort: 4723,
  systemPort: 8200,
  chromedriverPort: 9515,
};

function readArg(argv: string[], name: string): string | undefined {
  const long = `--${name}`;
  const eqPrefix = `${long}=`;

  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === long) {
      const next = argv[i + 1];
      if (next && !next.startsWith('--')) {
        return next;
      }
      return undefined;
    }
    if (token.startsWith(eqPrefix)) {
      return token.slice(eqPrefix.length);
    }
  }
  return undefined;
}

function hasFlag(argv: string[], name: string): boolean {
  return argv.includes(`--${name}`);
}

function parseTestType(raw?: string): TestType | undefined {
  if (!raw) return undefined;
  const name = Object.keys(TEST_TYPES).find((key) => key.toLowerCase() === raw.trim().toLowerCase());
  if (!name) {
    throw new Error(`Unsupported --test-type / TEST_TYPE: ${raw} (use ${Object.keys(TEST_TYPES).join('|')})`);
  }
  return name as TestType;
}

function parseTcIds(raw?: string): string[] | undefined {
  const ids = raw?.split(',').map((id) => id.trim().toUpperCase()).filter(Boolean);
  return ids?.length ? ids : undefined;
}

function parseEnvironment(raw?: string): AppEnvironment | undefined {
  if (!raw) return undefined;
  const value = raw.toLowerCase();
  if (value === 'stg' || value === 'stage' || value === 'staging') return 'stg';
  if (value === 'prod' || value === 'production') return 'prod';
  throw new Error(`Unsupported APP_ENV / --env: ${raw} (use stg|prod)`);
}

function parsePort(raw: string | undefined, flag: string): number | undefined {
  if (raw === undefined || raw === '') return undefined;
  const value = Number.parseInt(raw, 10);
  if (!Number.isInteger(value) || value < 1 || value > 65535) {
    throw new Error(`Invalid ${flag}: ${raw} (use 1–65535)`);
  }
  return value;
}

function parseEnvFlag(raw?: string): boolean | undefined {
  if (raw === undefined || raw === '') return undefined;
  return raw.toLowerCase() === 'true';
}

let cached: RunConfig | undefined;

export function getRunConfig(): RunConfig {
  if (cached) {
    return cached;
  }

  const argv = process.argv;
  const cliReportDb = hasFlag(argv, 'report-db')
    ? true
    : hasFlag(argv, 'no-report-db')
      ? false
      : undefined;

  const testType = parseTestType(readArg(argv, 'test-type') ?? process.env.TEST_TYPE) ?? defaults.testType;

  cached = {
    siteCode: (readArg(argv, 'site') ?? process.env.SITE ?? defaults.siteCode).trim().toUpperCase(),
    testType,
    environment: parseEnvironment(readArg(argv, 'env') ?? process.env.APP_ENV) ?? TEST_TYPES[testType].env,
    tcIds: parseTcIds(readArg(argv, 'tc') ?? process.env.TC),
    dryRun: hasFlag(argv, 'dry-run'),
    releaseName: (readArg(argv, 'release') ?? process.env.RELEASE_NAME ?? defaults.releaseName).trim(),
    reportDb: cliReportDb ?? parseEnvFlag(process.env.REPORT_DB) ?? defaults.reportDb,
    flagshipSetupDone: hasFlag(argv, 'setup-done') || parseEnvFlag(process.env.FLAGSHIP_SETUP_DONE) === true || defaults.flagshipSetupDone,
    udid: (readArg(argv, 'udid') ?? process.env.UDID)?.trim() || undefined,
    appiumPort: parsePort(readArg(argv, 'appium-port') ?? process.env.APPIUM_PORT, '--appium-port') ?? defaults.appiumPort,
    systemPort: parsePort(readArg(argv, 'system-port') ?? process.env.SYSTEM_PORT, '--system-port') ?? defaults.systemPort,
    chromedriverPort: parsePort(readArg(argv, 'chromedriver-port') ?? process.env.CHROMEDRIVER_PORT, '--chromedriver-port') ?? defaults.chromedriverPort,
  };

  return cached;
}

/**
 * TCs of the test type on the env, in catalog order: the test type's group, sanity: true only for sanityOnly,
 * envs including the env, and only the --tc ids when given (an id outside the test type throws).
 */
export function listTestCases(testType: TestType, env: AppEnvironment, tcIds?: string[]): TestCaseMeta[] {
  const def: TestTypeDef = TEST_TYPES[testType];
  const inTestType = (def.group === 'flagship' ? flagshipTcs : commonTcs).filter(
    (tc) => tc.envs.includes(env) && (!def.sanityOnly || tc.sanity)
  );
  if (!tcIds) {
    return inTestType;
  }
  for (const id of tcIds) {
    getTestCaseMeta(id); // throws on an unknown id
    if (!inTestType.some((tc) => tc.tcId === id)) {
      throw new Error(`--tc ${id} is not in test type ${testType} on env=${env}`);
    }
  }
  return inTestType.filter((tc) => tcIds.includes(tc.tcId));
}

/** TCs of this execution (--test-type, --env, --tc). */
export function currentTestCases(): TestCaseMeta[] {
  const { testType, environment, tcIds } = getRunConfig();
  return listTestCases(testType, environment, tcIds);
}

/**
 * Spec files of the TCs, in catalog order (CALL_API, HOME_01, HOME_02 first).
 * A spec file is named after its TC ID: PROD_HOME_01 → prod-home-01.spec.ts, CALL_API → _call-api.spec.ts.
 * A flagship test type runs every flagship spec (one spec can hold two TCs); runOrSkip skips the TCs not selected.
 */
export function getSpecs(testType: TestType, testCases: TestCaseMeta[]): string[] {
  if (TEST_TYPES[testType].group === 'flagship') {
    return ['./test/specs/flagship/**/*.ts'];
  }
  const specDir = path.join(__dirname, '..', 'test', 'specs', 'regression');
  const specByName = new Map<string, string>();
  for (const file of fs.readdirSync(specDir, { recursive: true }) as string[]) {
    if (file.endsWith('.spec.ts')) {
      specByName.set(path.basename(file, '.spec.ts').replace(/^_/, ''), path.join(specDir, file));
    }
  }
  return testCases.flatMap((tc) => {
    const spec = specByName.get(tc.tcId.toLowerCase().replace(/_/g, '-'));
    if (!spec) {
      console.warn(`[specs] no spec file for ${tc.tcId}`);
    }
    return spec ? [spec] : [];
  });
}
