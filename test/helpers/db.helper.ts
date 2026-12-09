import os from 'node:os';
import sql from 'mssql';

export type ReportStatus = 'Pass' | 'Fail' | 'N/A' | 'Exception' | 'Planned' | 'OOS';

/** One row of ShopApp_resultinfo, built by report.helper. */
export interface ShopAppResultRow {
  /** Must match ShopApp_releasemgt (with releaseName). */
  testType: string;
  releaseName: string;
  site: string;
  tcId: string;
  apkVersion: string;
  status: ReportStatus;
  reason: string;
}

let poolPromise: Promise<sql.ConnectionPool> | undefined;

/** Report DB (TestInfo) connection, read from REPORT_DB_CONNECTION in .env (git-ignored). */
function getReportDbConfig(): sql.config {
  const connection = process.env.REPORT_DB_CONNECTION;
  if (!connection) {
    throw new Error('REPORT_DB_CONNECTION not set — add it to .env at the project root');
  }
  return sql.ConnectionPool.parseConnectionString(connection);
}

function resolveAgentIp(): string {
  for (const entries of Object.values(os.networkInterfaces())) {
    for (const entry of entries ?? []) {
      if (entry.family === 'IPv4' && !entry.internal) {
        return entry.address;
      }
    }
  }
  return '127.0.0.1';
}

/** Opens the report DB pool once per worker and reuses it for every TC. */
async function getPool(): Promise<sql.ConnectionPool> {
  if (!poolPromise) {
    poolPromise = new sql.ConnectionPool({
      ...getReportDbConfig(),
      pool: { max: 2, min: 0, idleTimeoutMillis: 30000 },
    })
      .connect()
      .catch((error: unknown) => {
        // Drop the failed pool so the next TC tries to connect again
        poolPromise = undefined;
        throw error;
      });
  }
  return poolPromise;
}

/** Closes the report DB pool; called once when the worker ends. */
export async function closeReportDb(): Promise<void> {
  const pending = poolPromise;
  poolPromise = undefined;
  if (pending) {
    await pending.then((pool) => pool.close()).catch(() => undefined);
  }
}

/** Flagship SKUs set as N/A for the site (ShopApp_FSProdInfoNA). Errors are logged and give an empty set. */
export async function fetchNaSkus(site: string): Promise<Set<string>> {
  try {
    const pool = await getPool();
    const result = await pool
      .request()
      .input('site', sql.NVarChar, site)
      .query(`
        OPEN SYMMETRIC KEY eurekaKey DECRYPTION BY CERTIFICATE eureka;
        SELECT CONVERT(nvarchar, DecryptByKey(SKU)) AS SKU FROM ShopApp_FSProdInfoNA WHERE Site = @site;
      `);
    const skus = new Set(result.recordset.map((row) => String(row.SKU ?? '').replace(/\s+/g, '')));
    console.log(`[db] [${site}] N/A SKUs: ${[...skus].join(', ') || '-'}`);
    return skus;
  } catch (error) {
    console.warn(`[db] fetchNaSkus: ${error instanceof Error ? error.message : error}`);
    return new Set();
  }
}

/** Writes one TC result row via procInsertShopAppResult. Errors are logged, never thrown. */
export async function insertShopAppResult(row: ShopAppResultRow): Promise<boolean> {
  const { site } = row;
  try {
    console.log(`[db] [${site}] ${row.tcId} uploading: ${row.status} - ${row.reason}`);

    const pool = await getPool();
    const result = await pool
      .request()
      .input('agentIp', sql.NVarChar, resolveAgentIp())
      .input('testType', sql.NVarChar, row.testType)
      .input('releaseName', sql.NVarChar, row.releaseName)
      .input('site', sql.NVarChar, site)
      .input('tcId', sql.NVarChar, row.tcId)
      .input('apkVersion', sql.NVarChar, row.apkVersion)
      .input('status', sql.NVarChar, row.status)
      .input('reason', sql.NVarChar, row.reason)
      .query(`
        DECLARE @result VARCHAR(20);
        EXEC procInsertShopAppResult
          @agentIp, @testType, @releaseName, @site, @tcId, @apkVersion, @status, @reason,
          @result OUTPUT;
        SELECT @result AS result;
      `);

    const value = String(result.recordset?.[0]?.result ?? '');
    if (value.toLowerCase() === 'success') {
      console.log(`[db] ${site} - ${row.tcId} uploaded`);
      return true;
    }
    // fail1 = release/testType, TC or site is not registered (enabled) in the *_mgt tables
    const hint =
      value === 'fail1'
        ? ` — check ShopApp_releasemgt has ${row.releaseName}/${row.testType}, and ShopApp_tcmgt/sitemgt have ${row.tcId}/${site}`
        : '';
    console.warn(`[db] failed to export ${row.tcId} (reason: ${value || 'no result'})${hint}`);
    return false;
  } catch (error) {
    console.warn(`[db] insertShopAppResult: ${error instanceof Error ? error.message : error}`);
    return false;
  }
}
