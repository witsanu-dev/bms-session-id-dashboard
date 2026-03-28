import { useState, useCallback } from 'react'
import type {
  Session,
  SessionState,
  DatabaseType,
  ConnectionConfig,
  SqlApiResponse,
} from '@/types'
import {
  retrieveBmsSession,
  extractConnectionConfig,
  extractUserInfo,
  extractSystemInfo,
  executeSqlViaApi,
  detectDatabaseType,
} from '@/services/bmsSession'
import { checkAdminAccess } from '@/services/kpiService'
import {
  setSessionCookie,
  removeSessionCookie,
} from '@/utils/sessionStorage'
import { savePersistentSessionId } from '@/utils/persistence'

interface UseBmsSessionResult {
  session: Session | null
  sessionState: SessionState
  connectionConfig: ConnectionConfig | null
  error: Error | null
  connectSession: (sessionId: string) => Promise<boolean>
  disconnectSession: () => void
  refreshSession: () => Promise<boolean>
  executeQuery: (sql: string) => Promise<SqlApiResponse>
  updateSessionState: (state: SessionState) => void
}

export function useBmsSession(): UseBmsSessionResult {
  const [session, setSession] = useState<Session | null>(null)
  const [sessionState, setSessionState] = useState<SessionState>('initializing')
  const [connectionConfig, setConnectionConfig] = useState<ConnectionConfig | null>(null)
  const [error, setError] = useState<Error | null>(null)
  const [lastSessionId, setLastSessionId] = useState<string | null>(null)

  const connectSession = useCallback(async (sessionId: string): Promise<boolean> => {
    setSessionState('connecting')
    setError(null)
    setLastSessionId(sessionId)

    try {
      // 1. Core Connection (5s timeout already in retrieveBmsSession)
      const response = await retrieveBmsSession(sessionId)

      if (response.MessageCode !== 200) {
        throw new Error(
          response.MessageCode === 500
            ? 'Session has expired. Please enter a new session ID.'
            : `Session retrieval failed: ${response.Message || 'Unknown error'}`
        )
      }

      const config = extractConnectionConfig(response)
      const userInfo = extractUserInfo(response)
      const systemInfo = extractSystemInfo(response)

      // 2. Metadata Discovery (Strict 10s combined timeout for DB type & Access)
      // This MUST NOT hang for 90 seconds if the server is slow
      console.debug('[BMS] Discovering metadata...');

      const dbType: DatabaseType = await Promise.race([
        detectDatabaseType(config),
        new Promise<DatabaseType>((resolve) => setTimeout(() => resolve('mysql'), 10000))
      ]);

      const updatedConfig: ConnectionConfig = { ...config, databaseType: dbType }

      // 3. Admin Rights Check (Optional: don't let it block startup)
      const adminData = await Promise.race([
        checkAdminAccess(updatedConfig, userInfo.doctorCode),
        new Promise<{ isAdmin: boolean; accessRight: string }>((resolve) =>
          setTimeout(() => resolve({ isAdmin: userInfo.isAdmin, accessRight: userInfo.accessRight }), 5000)
        )
      ]).catch(() => ({ isAdmin: userInfo.isAdmin, accessRight: userInfo.accessRight }));

      const newSession: Session = {
        sessionId,
        apiUrl: updatedConfig.apiUrl,
        bearerToken: updatedConfig.bearerToken,
        databaseType: dbType,
        databaseName: response.result?.user_info?.bms_database_name ?? '',
        expirySeconds: response.result?.expired_second ?? 36000,
        connectedAt: new Date(),
        userInfo: {
          ...userInfo,
          isAdmin: userInfo.isAdmin || adminData.isAdmin,
          accessRight: adminData.accessRight || userInfo.accessRight,
        },
        systemInfo,
      }

      setSession(newSession)
      setConnectionConfig(updatedConfig)
      setSessionState('connected')
      setSessionCookie(sessionId)
      savePersistentSessionId(sessionId)

      return true
    } catch (err) {
      const sessionError = err instanceof Error ? err : new Error(String(err))
      setError(sessionError)
      setSessionState('disconnected')
      return false
    }
  }, [])

  const disconnectSession = useCallback(() => {
    setSession(null)
    setConnectionConfig(null)
    setSessionState('disconnected')
    setError(null)
    removeSessionCookie()
  }, [])

  const refreshSession = useCallback(async (): Promise<boolean> => {
    if (!lastSessionId) return false
    return connectSession(lastSessionId)
  }, [lastSessionId, connectSession])

  const executeQuery = useCallback(async (sql: string): Promise<SqlApiResponse> => {
    if (!connectionConfig) {
      throw new Error('Not connected. Please connect with a valid session ID first.')
    }

    try {
      const result = await executeSqlViaApi(sql, connectionConfig)

      if (result.MessageCode === 500 || result.MessageCode === 501) {
        setSessionState('expired')
        setError(new Error('Session has expired. Please reconnect.'))
      }

      return result
    } catch (err) {
      if (err instanceof Error && err.message.includes('unauthorized')) {
        setSessionState('expired')
        setError(new Error('Session has expired. Please reconnect.'))
      }
      throw err
    }
  }, [connectionConfig])

  return {
    session,
    sessionState,
    connectionConfig,
    error,
    connectSession,
    disconnectSession,
    refreshSession,
    executeQuery,
    updateSessionState: setSessionState,
  }
}
