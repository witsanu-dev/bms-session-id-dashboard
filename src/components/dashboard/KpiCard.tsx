// =============================================================================
// BMS Session KPI Dashboard - KPI Summary Card Component (Redesigned)
// =============================================================================

import { type ReactNode, cloneElement, isValidElement } from 'react'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { ArrowUp, ArrowDown, AlertCircle, RotateCcw } from 'lucide-react'

interface KpiCardProps {
  title: string
  value: number | null
  icon?: ReactNode
  isLoading: boolean
  isError: boolean
  error?: string
  onRetry?: () => void
  className?: string
  description?: string
  trend?: { value: number; isPositive: boolean }
  accentColor?: string
}

// Map accent text color to matching border and background classes
function getAccentClasses(accentColor?: string) {
  const colorMap: Record<string, { border: string; bg: string }> = {
    'text-blue-500': { border: 'border-l-blue-500', bg: 'bg-blue-500/10' },
    'text-purple-500': { border: 'border-l-purple-500', bg: 'bg-purple-500/10' },
    'text-red-500': { border: 'border-l-red-500', bg: 'bg-red-500/10' },
    'text-green-500': { border: 'border-l-green-500', bg: 'bg-green-500/10' },
    'text-amber-500': { border: 'border-l-amber-500', bg: 'bg-amber-500/10' },
    'text-cyan-500': { border: 'border-l-cyan-500', bg: 'bg-cyan-500/10' },
    'text-pink-500': { border: 'border-l-pink-500', bg: 'bg-pink-500/10' },
    'text-indigo-500': { border: 'border-l-indigo-500', bg: 'bg-indigo-500/10' },
    'text-primary': { border: 'border-l-primary', bg: 'bg-primary/10' },
    'text-secondary': { border: 'border-l-secondary', bg: 'bg-secondary/10' },
  }
  return colorMap[accentColor ?? ''] ?? { border: 'border-l-primary', bg: 'bg-primary/10' }
}

export function KpiCard({
  title,
  value,
  icon,
  isLoading,
  isError,
  error,
  onRetry,
  className,
  description,
  trend,
  accentColor,
}: KpiCardProps) {
  const accent = getAccentClasses(accentColor)

  // ---------------------------------------------------------------------------
  // Loading state
  // ---------------------------------------------------------------------------
  if (isLoading) {
    return (
      <Card
        className={cn(
          'relative overflow-hidden border-l-4 shadow-sm',
          accent.border,
          className,
        )}
      >
        <div className="p-5">
          <div className="flex items-start justify-between">
            <div className="flex-1 space-y-3">
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="h-8 w-20" />
              {description && <Skeleton className="h-3 w-32" />}
            </div>
            <Skeleton className="h-10 w-10 rounded-full" />
          </div>
        </div>
      </Card>
    )
  }

  // ---------------------------------------------------------------------------
  // Error state
  // ---------------------------------------------------------------------------
  if (isError) {
    return (
      <Card
        className={cn(
          'relative overflow-hidden border-l-4 border-l-destructive shadow-sm',
          className,
        )}
      >
        <div className="p-5">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <p className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
                {title}
              </p>
              <div className="mt-2 flex items-center gap-1.5 text-destructive">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <p className="text-sm">{error ?? 'ไม่สามารถโหลดข้อมูลได้'}</p>
              </div>
              {onRetry && (
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-3 h-7 gap-1.5 text-xs"
                  onClick={onRetry}
                >
                  <RotateCcw className="h-3 w-3" />
                  ลองอีกครั้ง
                </Button>
              )}
            </div>
            {icon && (
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-destructive/10 text-destructive">
                {icon}
              </div>
            )}
          </div>
        </div>
      </Card>
    )
  }

  // ---------------------------------------------------------------------------
  // Loaded state
  // ---------------------------------------------------------------------------
  return (
    <Card
      className={cn(
        'group relative overflow-hidden border-none px-5 py-6 shadow-sm ring-1 ring-primary/5 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg',
        className,
      )}
    >
      {/* Dynamic left accent bar */}
      <div className={cn('absolute inset-y-0 left-0 w-1.5', accent.border.replace('border-l-', 'bg-'))} />

      <div className="relative z-10 flex items-center gap-5">
        {/* Left: Centered Icon */}
        {icon && (
          <div
            className={cn(
              'flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl shadow-sm transition-transform duration-500 group-hover:scale-110',
              accent.bg,
              accentColor ?? 'text-primary'
            )}
          >
            {/* Increase size of the icon inside the box */}
            {isValidElement(icon) ?
              cloneElement(icon as any, { className: 'h-7 w-7' }) : icon
            }
          </div>
        )}

        {/* Center: Info fields */}
        <div className="flex-1 min-w-0 flex flex-col justify-center">
          <p className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground/80">
            {title}
          </p>

          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-3xl font-black tracking-tight text-primary">
              {value !== null ? value.toLocaleString() : '-'}
            </span>

            {/* Trend indicator inside the line */}
            {trend && (
              <span
                className={cn(
                  'inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-bold transition-all duration-300 group-hover:px-3',
                  accentColor === 'text-amber-500'
                    ? 'bg-amber-500/10 text-amber-600'
                    : trend.isPositive
                      ? 'bg-emerald-500/10 text-emerald-600'
                      : 'bg-red-500/10 text-red-600',
                )}
              >
                {trend.isPositive ? (
                  <ArrowUp className="h-3 w-3" />
                ) : (
                  <ArrowDown className="h-3 w-3" />
                )}
                {trend.value}%
              </span>
            )}
          </div>

          {description && (
            <p className="mt-1 text-xs font-medium text-muted-foreground truncate opacity-80 group-hover:opacity-100 transition-opacity">
              {description}
            </p>
          )}
        </div>
      </div>

      {/* Right Background Overlay Icon */}
      {icon && (
        <div className={cn(
          "absolute right-[-10px] top-1/2 -translate-y-1/2 opacity-[0.06] transition-all duration-1000 group-hover:opacity-[0.12] group-hover:scale-110 group-hover:-rotate-12 pointer-events-none",
          accentColor ?? 'text-primary'
        )}>
          {isValidElement(icon) ?
            cloneElement(icon as any, { className: 'h-24 w-24' }) : icon
          }
        </div>
      )}
    </Card>
  )
}
