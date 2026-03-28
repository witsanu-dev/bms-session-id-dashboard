import { createContext, useContext, useEffect, type ReactNode } from 'react'
import { useBmsSession } from '@/hooks/useBmsSession'
import { handleUrlSession } from '@/utils/sessionStorage'
import { getStoredSessionId } from '@/utils/persistence'

type BmsSessionContextType = ReturnType<typeof useBmsSession>

const BmsSessionContext = createContext<BmsSessionContextType | null>(null)

interface BmsSessionProviderProps {
  children: ReactNode
}

/**
 * BmsSessionProvider - Handles the global application state for BMS connectivity.
 * Includes a failsafe 'initSession' to prevent application hangs during startup.
 */
export function BmsSessionProvider({ children }: BmsSessionProviderProps) {
  const bmsSession = useBmsSession()

  useEffect(() => {
    const initSession = async () => {
      try {
        // 1. Check for Session ID in URL (highest priority)
        const urlSessionId = handleUrlSession()

        if (urlSessionId) {
          console.debug('[BMS] Initializing via URL Session ID');
          await bmsSession.connectSession(urlSessionId)
          return
        }

        // 2. Check for Persistent Sessions (LocalStorage or SQLite Backend)
        // Note: added timeout inside getStoredSessionId previously
        const storedId = await getStoredSessionId().catch((err) => {
          console.warn('[BMS] Initialization source check failed, falling back to login.', err);
          return null;
        });

        if (storedId) {
          console.debug('[BMS] Auto-connecting to stored session...');
          const success = await bmsSession.connectSession(storedId)
          if (!success) {
            bmsSession.updateSessionState('disconnected')
          }
        } else {
          // No session found at all
          bmsSession.updateSessionState('disconnected')
        }
      } catch (err) {
        console.error('[BMS] Critical Initialization Error:', err);
        // Emergency Fallback: Ensure we never leave the user on a loading screen
        bmsSession.updateSessionState('disconnected')
      }
    }

    initSession()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <BmsSessionContext.Provider value={bmsSession}>
      {children}
    </BmsSessionContext.Provider>
  )
}

/**
 * useBmsSessionContext hook to access the current session state.
 */
export function useBmsSessionContext(): BmsSessionContextType | null {
  const context = useContext(BmsSessionContext)
  return context;
}
