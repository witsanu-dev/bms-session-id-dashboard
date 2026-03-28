// =============================================================================
// BMS Session KPI Dashboard - Hourly Distribution Chart Component (T055)
// =============================================================================

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts'
import type { HourlyDistribution } from '@/types'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/dashboard/EmptyState'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface HourlyChartProps {
  data: HourlyDistribution[]
  isLoading: boolean
  selectedDate?: string
  className?: string
  onClear?: () => void
}

/**
 * Formats an hour number (0-23) as "HH:00".
 */
function formatHourLabel(hour: number): string {
  return `${String(hour).padStart(2, '0')}:00`
}

export function HourlyChart({
  data,
  isLoading,
  selectedDate,
  className,
  onClear,
}: HourlyChartProps) {
  // ---------------------------------------------------------------------------
  // Loading state
  // ---------------------------------------------------------------------------
  if (isLoading) {
    return (
      <Card className={cn(className)}>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-lg font-bold text-primary">
            {selectedDate
              ? `การกระจายรายชั่วโมงสำหรับ ${selectedDate}`
              : 'การกระจายรายชั่วโมง'}
          </CardTitle>
          {onClear && (
            <Button variant="outline" size="sm" onClick={onClear} className="font-bold border-primary/20 text-primary">
              ล้างการเลือก
            </Button>
          )}
        </CardHeader>
        <CardContent>
          <Skeleton className="h-[300px] w-full" />
        </CardContent>
      </Card>
    )
  }

  // ---------------------------------------------------------------------------
  // Empty state
  // ---------------------------------------------------------------------------
  if (!data || data.length === 0) {
    return (
      <Card className={cn(className)}>
        <CardHeader>
          <CardTitle className="text-sm font-medium">
            {selectedDate
              ? `การกระจายรายชั่วโมงสำหรับ ${selectedDate}`
              : 'การกระจายรายชั่วโมง'}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <EmptyState title="ไม่มีข้อมูลรายชั่วโมงสำหรับวันที่นี้" />
        </CardContent>
      </Card>
    )
  }

  // ---------------------------------------------------------------------------
  // Chart
  // ---------------------------------------------------------------------------
  return (
    <Card className={cn("border-none shadow-sm ring-1 ring-primary/5", className)}>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <div className="space-y-1">
          <CardTitle className="text-lg font-bold text-primary">
            {selectedDate
              ? `การกระจายรายชั่วโมงสำหรับ ${selectedDate}`
              : 'การกระจายรายชั่วโมง'}
          </CardTitle>
        </div>
        {onClear && (
          <Button variant="outline" size="sm" onClick={onClear} className="font-bold border-primary/20 text-primary">
            ล้างการเลือก
          </Button>
        )}
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
            <XAxis
              dataKey="hour"
              tickFormatter={formatHourLabel}
              tick={{ fontSize: 11 }}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              tick={{ fontSize: 11 }}
              tickLine={false}
              axisLine={false}
              allowDecimals={false}
            />
            <Tooltip
              labelFormatter={((hour: unknown) => formatHourLabel(Number(hour))) as never}
              formatter={((value: unknown) => [Number(value).toLocaleString(), 'ครั้ง']) as never}
              contentStyle={{
                borderRadius: '8px',
                border: '1px solid hsl(var(--border))',
                backgroundColor: 'hsl(var(--popover))',
                boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                fontSize: '12px'
              }}
            />
            <Bar
              dataKey="visitCount"
              fill="hsl(var(--chart-2))"
              radius={[4, 4, 0, 0]}
              isAnimationActive={false}
            />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}
