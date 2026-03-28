// =============================================================================
// BMS Session KPI Dashboard - Persistence Utility (T091)
// Handles session ID storage across LocalStorage, Cookies, and SQLite API fallback.
// =============================================================================

import { getSessionCookie, setSessionCookie } from './sessionStorage';

const LOCAL_STORAGE_KEY = 'bms_persistent_session_id';
/**
 * Dynamically discover the SQLite Bridge URL.
 */
function getSqliteApiUrl(): string {
    const path = window.location.pathname;
    const lastSlash = path.lastIndexOf('/');
    const base = lastSlash !== -1 ? path.substring(0, lastSlash) : '';
    const cleanBase = base === '/' ? '' : base;
    return `${cleanBase}/api/session.php`;
}

/**
 * Saves a session ID to local storage as the "Last Known Good" or "Persistent" ID.
 */
export function savePersistentSessionId(sessionId: string): void {
    if (!sessionId) return;
    localStorage.setItem(LOCAL_STORAGE_KEY, sessionId);
    setSessionCookie(sessionId);
}

/**
 * Retrieves a session ID from available stores in order of priority:
 * 1. URL Parameter (handled by handleUrlSession)
 * 2. Current Session Cookie
 * 3. LocalStorage Memory
 * 4. SQLite Backend Fallback (Global Master)
 */
export async function getStoredSessionId(): Promise<string | null> {
    // 1. Check current cookie
    const cookieId = getSessionCookie();
    if (cookieId) return cookieId;

    // 2. Check local storage
    const localId = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (localId) return localId;

    // 3. Try to fetch from SQLite Backend (for Master Session shared across users)
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3000); // 3 second max wait

    try {
        const url = getSqliteApiUrl();
        const response = await fetch(url, {
            cache: 'no-store',
            signal: controller.signal
        });

        if (response.ok) {
            const data = await response.json();
            if (data && data.sessionId) {
                console.log('Using Global Master Session from SQLite');
                return data.sessionId;
            }
        }
    } catch (err) {
        // Backend API might not be available yet or timed out
        console.warn('SQLite session bridge search aborted or failed:', err);
    } finally {
        clearTimeout(timeoutId);
    }

    // 4. Default from Environment
    return import.meta.env.VITE_DEFAULT_BMS_SESSION_ID || null;
}

/**
 * Sets the Master Session ID in the server-side SQLite (Requires API)
 */
export async function updateMasterSessionInSqlite(sessionId: string): Promise<boolean> {
    try {
        const response = await fetch(getSqliteApiUrl(), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ sessionId }),
        });

        if (response.ok) {
            savePersistentSessionId(sessionId);
            return true;
        }
        return false;
    } catch (err) {
        console.error('Failed to update Master Session in SQLite:', err);
        return false;
    }
}
