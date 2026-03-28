// =============================================================================
// BMS Session KPI Dashboard - BMS Session Service (T022)
// Core session retrieval, connection config extraction, and SQL execution
// =============================================================================

import type {
  BmsSessionResponse,
  ConnectionConfig,
  DatabaseType,
  SqlApiResponse,
  SystemInfo,
  UserInfo,
} from '@/types';

import { queryBuilder } from '@/services/queryBuilder';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** Public paste-JSON endpoint used to exchange session IDs for config. */
export const PASTE_JSON_URL = 'https://hosxp.net/phapi/PasteJSON';

/** Application identifier sent with every SQL query. */
export const APP_IDENTIFIER = 'BMS.Dashboard.React';

/** Timeout (ms) when retrieving the session payload. */
export const SESSION_TIMEOUT_MS = 10_000;

/** Timeout (ms) when executing a SQL query via the BMS API. */
export const QUERY_TIMEOUT_MS = 90_000;

// ---------------------------------------------------------------------------
// Proxy Utilities
// ---------------------------------------------------------------------------

/**
 * Dynamically discover the proxy URL for Production.
 */
function getProxyUrl(): string {
  const path = window.location.pathname;
  const lastSlash = path.lastIndexOf('/');
  const base = lastSlash !== -1 ? path.substring(0, lastSlash) : '';
  const cleanBase = base === '/' ? '' : base;
  return `${cleanBase}/api/proxy.php`;
}

/**
 * Perform a fetch with active proxy fallback.
 */
async function resilientFetch(
  targetUrl: string,
  options: RequestInit
): Promise<Response> {
  const isDev = import.meta.env.DEV;
  const isHttpsMismatch = window.location.protocol === 'https:' && targetUrl.startsWith('http:');
  const isTunnelUrl = targetUrl.includes('tunnel.hosxp.net');
  const proxyUrl = getProxyUrl();

  const doFetch = async (proxy: boolean) => {
    let url = targetUrl;
    const headers = new Headers(options.headers || {});

    if (proxy) {
      if (isDev) {
        // DEV MODE: Use Vite Proxy bridge defined in vite.config.ts
        if (targetUrl.includes('tunnel.hosxp.net')) {
          url = targetUrl.replace(/^https?:\/\/[^/]+/, '/bms-proxy');
        } else if (targetUrl.includes('hosxp.net')) {
          url = targetUrl.replace(/^https?:\/\/hosxp.net/, '/session-proxy');
        } else {
          url = proxyUrl; // Fallback to local PHP if configured
        }
      } else {
        // PRODUCTION: Use PHP Proxy bridge
        url = proxyUrl;
        headers.set('X-BMS-Target-URL', targetUrl);
      }
      console.log(`[BMS] Routed via Proxy (${isDev ? 'Vite' : 'PHP'}): ${url}`);
    }

    return await fetch(url, { ...options, headers });
  };

  // 1. Force Proxy for problematic connections:
  if (isHttpsMismatch || isTunnelUrl) {
    try {
      const response = await doFetch(true);
      if (response.ok) return response;
    } catch (e) {
      console.warn('[BMS] Proxy attempt failed, trying direct...', e);
    }
  }

  // 2. Direct Fallback:
  try {
    const response = await doFetch(false);
    const contentType = response.headers.get('content-type');
    const isLikelyRawPhp = isDev && contentType?.includes('text/html') && !proxyUrl.includes('localhost');

    if (!response.ok || isLikelyRawPhp) {
      return await doFetch(true);
    }
    return response;
  } catch (err) {
    console.debug('[BMS] Direct failure, retrying via proxy...', err);
    return await doFetch(true);
  }
}

// ---------------------------------------------------------------------------
// Session retrieval
// ---------------------------------------------------------------------------

/**
 * Fetch the BMS session payload for the given session ID.
 */
export async function retrieveBmsSession(sessionId: string): Promise<BmsSessionResponse> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), SESSION_TIMEOUT_MS);

  try {
    const targetUrl = `${PASTE_JSON_URL}?Action=GET&code=${sessionId}`;
    const response = await resilientFetch(targetUrl, { signal: controller.signal });

    if (!response.ok) {
      throw new Error(`Session service returned status ${response.status}.`);
    }

    const contentType = response.headers.get('content-type');
    if (!contentType || !contentType.includes('application/json')) {
      throw new Error('รูปแบบข้อมูลเซสชันไม่ถูกต้อง (ไม่ใช่ JSON) กรุณายืนยันการเชื่อมต่ออินเทอร์เน็ต');
    }

    const data: BmsSessionResponse = await response.json() as BmsSessionResponse;
    return data;
  } catch (error: unknown) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new Error('การค้นหาเซสชันล่าช้าเกินไป กรุณาตรวจสอบรหัสเซสชัน');
    }
    console.error('[BMS Session Load Error]', error);
    throw new Error((error instanceof Error) ? error.message : 'ไม่พบเซสชัน กรุณาเชื่อมต่อ VPN หรือตรวจสอบรหัสผ่าน');
  } finally {
    clearTimeout(timeoutId);
  }
}

// ---------------------------------------------------------------------------
// Config & info extraction
// ---------------------------------------------------------------------------

export function extractConnectionConfig(response: BmsSessionResponse): ConnectionConfig {
  const userInfo = response.result?.user_info;
  const apiUrl = userInfo?.bms_url;
  if (!apiUrl) throw new Error('BMS API URL is missing.');

  const bearerToken = userInfo?.bms_session_code ?? response.result?.key_value;
  if (!bearerToken) throw new Error('Bearer token is missing.');

  return {
    apiUrl,
    bearerToken,
    appIdentifier: APP_IDENTIFIER,
    databaseType: 'mysql',
  };
}

export function extractUserInfo(response: BmsSessionResponse): UserInfo {
  const raw = response.result?.user_info;
  return {
    name: raw?.name ?? '',
    position: raw?.position ?? '',
    positionId: raw?.position_id ?? 0,
    hospitalCode: raw?.hospital_code ?? '',
    doctorCode: raw?.doctor_code ?? '',
    department: raw?.department ?? '',
    location: raw?.location ?? '',
    isHrAdmin: raw?.is_hr_admin ?? false,
    isDirector: raw?.is_director ?? false,
    isAdmin: raw?.is_hr_admin || raw?.is_director || false,
    accessRight: (raw as any)?.access_right ?? (raw as any)?.accessright ?? '',
  };
}

export function extractSystemInfo(response: BmsSessionResponse): SystemInfo {
  const raw = response.result?.system_info;
  return { version: raw?.version ?? '', environment: raw?.environment ?? '' };
}

// ---------------------------------------------------------------------------
// SQL execution
// ---------------------------------------------------------------------------

export async function executeSqlViaApi(
  sql: string,
  config: ConnectionConfig,
): Promise<SqlApiResponse> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), QUERY_TIMEOUT_MS);

  try {
    const targetUrl = `${config.apiUrl}/api/sql`;
    const response = await resilientFetch(targetUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${config.bearerToken}`,
      },
      body: JSON.stringify({ sql, app: APP_IDENTIFIER }),
      signal: controller.signal,
    });

    if (response.status === 501) {
      throw new Error('Session unauthorized. Please reconnect.');
    }

    if (!response.ok) {
      throw new Error(`BMS API Error ${response.status}: ${response.statusText}`);
    }

    const contentType = response.headers.get('content-type');
    if (!contentType || !contentType.includes('application/json')) {
      throw new Error('เซิร์ฟเวอร์ตอบกลับไม่ถูกต้อง (ไม่ใช่ JSON) กรุณายืนยันการเชื่อมต่อเครือข่าย');
    }

    const data: SqlApiResponse = await response.json() as SqlApiResponse;
    return data;
  } catch (error: unknown) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new Error(`คำสั่ง SQL ใช้เวลานานเกินไป (${QUERY_TIMEOUT_MS / 1000}s) โปรดลดขนาดช่วงวันที่ค้นหา`);
    }
    console.error('[BMS Query Error]', error);
    throw new Error((error instanceof Error) ? error.message : 'ขัดข้องขณะดึงข้อมูลจากโรงพยาบาล');
  } finally {
    clearTimeout(timeoutId);
  }
}

// ---------------------------------------------------------------------------
// Database type detection
// ---------------------------------------------------------------------------

export async function detectDatabaseType(config: ConnectionConfig): Promise<DatabaseType> {
  try {
    const response = await executeSqlViaApi('SELECT VERSION() as version', config);
    const versionRow = response.data?.[0];
    if (!versionRow) return 'mysql';
    const versionString = String(versionRow['version'] ?? versionRow['VERSION'] ?? '');
    return queryBuilder.detectDatabaseType(versionString);
  } catch {
    return 'mysql';
  }
}
