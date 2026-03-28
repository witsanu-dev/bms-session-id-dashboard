import { useState } from 'react'
import { LoadingSpinner } from '@/components/layout/LoadingSpinner'
import { updateMasterSessionInSqlite } from '@/utils/persistence'
import { CheckCircle2, ShieldAlert } from 'lucide-react'

interface LoginFormProps {
  onConnect: (sessionId: string) => Promise<boolean>
  error?: Error | null
  isConnecting: boolean
}

export function LoginForm({ onConnect, error, isConnecting }: LoginFormProps) {
  const [sessionId, setSessionId] = useState('')
  const [isMaster, setIsMaster] = useState(false)
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'success' | 'error'>('idle')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = sessionId.trim()
    if (!trimmed) return

    setSaveStatus('idle')
    const success = await onConnect(trimmed)

    if (success && isMaster) {
      setSaveStatus('saving')
      const saved = await updateMasterSessionInSqlite(trimmed)
      setSaveStatus(saved ? 'success' : 'error')
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4 font-sans">
      <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-slate-200">
        {/* Header Banner */}
        <div className="bg-primary/5 p-8 text-center border-b border-slate-100">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-white shadow-lg">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-black tracking-tight text-primary">แดชบอร์ด BMS</h1>
          <p className="mt-2 text-sm font-medium text-slate-500">
            ระบบตรวจสอบสิทธิ์เข้าถึงฐานข้อมูลโรงพยาบาล
          </p>
        </div>

        <div className="p-8 space-y-6">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="session-id" className="block text-[11px] font-bold uppercase tracking-widest text-slate-400 mb-2">
                รหัสเซสชัน (BMS Session ID)
              </label>
              <input
                id="session-id"
                type="text"
                value={sessionId}
                onChange={(e) => setSessionId(e.target.value)}
                placeholder="e.g., 02FA45D1-91EF-..."
                disabled={isConnecting}
                className="flex h-12 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-mono ring-offset-background transition-all focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/20 disabled:opacity-50"
              />
            </div>

            {/* Admin Persistence Option */}
            <div className="flex items-center space-x-3 rounded-xl border border-slate-100 bg-slate-50/50 p-4 transition-colors hover:bg-slate-50">
              <input
                id="set-master"
                type="checkbox"
                checked={isMaster}
                onChange={(e) => setIsMaster(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-primary focus:ring-primary"
              />
              <label htmlFor="set-master" className="cursor-pointer text-xs font-semibold text-slate-600">
                ตั้งเป็นรหัสเริ่มต้นของเซิร์ฟเวอร์ (Master Session)
              </label>
            </div>

            {error && (
              <div className="rounded-xl border border-rose-100 bg-rose-50 p-4 text-xs font-bold text-rose-600">
                ⚠️ {error.message}
              </div>
            )}

            {saveStatus === 'success' && (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50 p-4 text-xs font-bold text-emerald-600">
                <CheckCircle2 className="h-4 w-4" />
                บันทึกเป็นรหัสเริ่มต้นสำเร็จ
              </div>
            )}

            <button
              type="submit"
              disabled={isConnecting || !sessionId.trim()}
              className="relative flex h-12 w-full items-center justify-center rounded-xl bg-primary px-4 py-2 text-sm font-bold text-white shadow-lg transition-all hover:bg-primary/90 hover:shadow-primary/20 active:scale-[0.98] disabled:opacity-50"
            >
              {isConnecting || saveStatus === 'saving' ? (
                <LoadingSpinner size="sm" message="กำลังดำเนินการ..." />
              ) : (
                'เชื่อมต่อระบบ'
              )}
            </button>
          </form>

          <div className="flex flex-col items-center gap-3">
            <div className="rounded-xl bg-amber-50 p-4 w-full">
              <p className="text-center text-[10px] font-bold leading-relaxed text-amber-700/80">
                รหัสเซสชันได้รับจาก URL ของระบบ HOSxP หรือผู้ดูแลระบบสำนักคอมพิวเตอร์ประจำโรงพยาบาล
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                localStorage.clear();
                window.location.reload();
              }}
              className="text-[10px] font-bold text-slate-400 hover:text-slate-600 transition-colors uppercase tracking-widest"
            >
              ล้างข้อมูลเซสชันเก่า (Clear Cache & Restart)
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
