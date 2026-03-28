// =============================================================================
// BMS Session KPI Dashboard - Doctor Workload Table Component (T064)
// Professional showcase redesign with progress bars, rank badges, totals
// =============================================================================

import { useMemo } from 'react'
import { Stethoscope } from 'lucide-react'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Skeleton } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/dashboard/EmptyState'
import { cn } from '@/lib/utils'
import { maskName } from '@/utils/pdpaUtils'
import type { DoctorWorkload } from '@/types'

interface DoctorTableProps {
  data: DoctorWorkload[]
  isLoading: boolean
  className?: string
}

export function DoctorTable({ data, isLoading, className }: DoctorTableProps) {
  const maxPatientCount = useMemo(
    () =>
      data && data.length > 0
        ? Math.max(...data.map((d) => d.patientCount))
        : 0,
    [data],
  )

  const totalPatients = useMemo(
    () => (data ? data.reduce((sum, d) => sum + d.patientCount, 0) : 0),
    [data],
  )

  // ---------------------------------------------------------------------------
  // Loading skeleton
  // ---------------------------------------------------------------------------
  if (isLoading) {
    return (
      <div className={cn(className)}>
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/30">
              <TableHead className="w-12 uppercase text-xs tracking-wider text-muted-foreground">
                #
              </TableHead>
              <TableHead className="uppercase text-xs tracking-wider text-muted-foreground">
                ชื่อแพทย์
              </TableHead>
              <TableHead className="text-right uppercase text-xs tracking-wider text-muted-foreground">
                จำนวนผู้ป่วย
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {Array.from({ length: 5 }).map((_, i) => (
              <TableRow key={i} className={i % 2 === 0 ? 'bg-muted/50' : ''}>
                <TableCell>
                  <Skeleton className="h-6 w-6 rounded-full" />
                </TableCell>
                <TableCell>
                  <Skeleton className="h-4 w-40" />
                </TableCell>
                <TableCell className="text-right">
                  <Skeleton className="ml-auto h-4 w-16" />
                  <Skeleton className="mt-1.5 h-1.5 w-full rounded-full" />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    )
  }

  // ---------------------------------------------------------------------------
  // Empty state
  // ---------------------------------------------------------------------------
  if (!data || data.length === 0) {
    return (
      <div className={cn(className)}>
        <EmptyState
          icon={<Stethoscope className="h-8 w-8" />}
          title="ไม่พบข้อมูลแพทย์ในช่วงเวลานี้"
          description="ลองเลือกช่วงวันที่หรือแผนกอื่น"
        />
      </div>
    )
  }

  // ---------------------------------------------------------------------------
  // Data table
  // ---------------------------------------------------------------------------
  return (
    <div className={cn("overflow-hidden rounded-lg border border-border/50", className)}>
      <Table>
        <TableHeader>
          <TableRow className="bg-slate-50/80 hover:bg-slate-50/80 border-b border-border/50">
            <TableHead className="w-14 text-center text-[10px] font-black uppercase tracking-widest text-muted-foreground/50">
              ลำดับ
            </TableHead>
            <TableHead className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/50">
              ชื่อแพทย์
            </TableHead>
            <TableHead className="text-right text-[10px] font-black uppercase tracking-widest text-muted-foreground/50">
              จำนวนเคสสะสม
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.map((doctor, index) => {
            const percentage =
              maxPatientCount > 0
                ? Math.round((doctor.patientCount / maxPatientCount) * 100)
                : 0

            const isTopThree = index < 3
            const rankColors = [
              'bg-amber-100 text-amber-600 ring-amber-200', // Gold
              'bg-slate-100 text-slate-500 ring-slate-200',  // Silver
              'bg-orange-100 text-orange-600 ring-orange-200' // Bronze
            ]

            return (
              <TableRow
                key={doctor.doctorCode}
                className={cn(
                  "group transition-colors",
                  index % 2 === 0 ? "bg-white" : "bg-slate-50/30"
                )}
              >
                {/* Rank badge / Reward Icon */}
                <TableCell className="text-center py-3">
                  <div className={cn(
                    "inline-flex h-7 w-7 items-center justify-center rounded-full text-xs font-black ring-1",
                    isTopThree ? rankColors[index] : "bg-slate-100/50 text-muted-foreground/60 ring-slate-200/50"
                  )}>
                    {index + 1}
                  </div>
                </TableCell>

                {/* Doctor name */}
                <TableCell className="py-3">
                  <div className="flex flex-col">
                    <span className="text-sm font-bold text-primary tracking-tight">
                      {doctor.doctorName ? maskName(doctor.doctorName) : doctor.doctorCode}
                    </span>
                    <span className="text-[10px] font-medium text-muted-foreground/60 uppercase">
                      Code: {doctor.doctorCode}
                    </span>
                  </div>
                </TableCell>

                {/* Patient count + progress bar */}
                <TableCell className="text-right py-3">
                  <div className="flex flex-col items-end gap-1.5">
                    <span className="text-sm font-black text-primary">
                      {doctor.patientCount.toLocaleString()}
                    </span>
                    <div className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={cn(
                          "h-full transition-all duration-500 ease-out",
                          isTopThree ? "bg-secondary" : "bg-primary/30"
                        )}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                </TableCell>
              </TableRow>
            )
          })}

          {/* Total row */}
          <TableRow className="border-t-2">
            <TableCell />
            <TableCell className="font-bold">รวม</TableCell>
            <TableCell className="text-right font-bold">
              {totalPatients.toLocaleString()}
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
  )
}
