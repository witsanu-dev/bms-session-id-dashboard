import { useEffect, useRef, type ReactNode } from 'react'
import { useBmsSessionContext } from '@/contexts/BmsSessionContext'
import { LoginForm } from './LoginForm'
import { SessionExpired } from './SessionExpired'
import { LoadingSpinner } from '@/components/layout/LoadingSpinner'

interface SessionValidatorProps {
  children: ReactNode
}

export function SessionValidator({ children }: SessionValidatorProps) {
  const context = useBmsSessionContext()
  const refreshAttempted = useRef(false);

  const { sessionState, error, connectSession, disconnectSession, refreshSession } = context || {
    sessionState: 'initializing',
    error: null,
    connectSession: async () => false,
    disconnectSession: () => { },
    refreshSession: async () => false
  };

  // AUTO-RECONNECT: If session expires, attempt to refresh automatically once
  useEffect(() => {
    if (sessionState === 'expired' && !refreshAttempted.current) {
      console.debug('[BMS] Session expired. Attempting automatic recovery...');
      refreshAttempted.current = true;
      refreshSession().finally(() => {
        // Reset after 5 seconds to allow for future expiry events
        setTimeout(() => { refreshAttempted.current = false; }, 5000);
      });
    }
  }, [sessionState, refreshSession]);

  // If context is still missing, we wait for the provider to wake up
  if (!context) {
    return <LoadingSpinner size="lg" message="กำลังเตรียมระบบความปลอดภัย..." className="min-h-screen" />;
  }

  if (sessionState === 'initializing' || sessionState === 'connecting') {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 p-4 animate-fade-in">
        <div className="max-w-xs w-full text-center space-y-8">
          <LoadingSpinner
            size="lg"
            message={sessionState === 'initializing' ? 'กำลังตรวจสอบเซสชัน...' : 'กำลังเชื่อมต่อเซสชัน BMS...'}
          />

          <div className="space-y-4 pt-4">
            <button
              onClick={() => {
                // Force state to disconnected immediately to stop the hang
                disconnectSession();
                // If it's still stuck, reload after a short delay
                setTimeout(() => window.location.reload(), 500);
              }}
              className="text-sm font-bold text-slate-500 hover:text-primary transition-colors flex items-center justify-center gap-2 mx-auto px-4 py-2 rounded-lg hover:bg-white hover:shadow-sm"
            >
              ยกเลิกและกลับไปหน้าเดิม
            </button>
            <p className="text-[10px] text-slate-400 font-medium">
              หากรอนานเกินไป ให้กดเพื่อเริ่มต้นใหม่
            </p>
          </div>
        </div>
      </div>
    )
  }

  if (sessionState === 'expired') {
    return (
      <SessionExpired
        onReconnect={connectSession}
        error={error}
        isConnecting={false}
      />
    )
  }

  if (sessionState === 'disconnected') {
    return (
      <LoginForm
        onConnect={connectSession}
        error={error}
        isConnecting={false}
      />
    )
  }

  return <>{children}</>
}
