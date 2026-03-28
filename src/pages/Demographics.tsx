// =============================================================================
// BMS Session KPI Dashboard - Demographics & Insurance Page (T074 / US4)
// =============================================================================

import { useState, useCallback, useMemo } from 'react'
import { useBmsSessionContext } from '@/contexts/BmsSessionContext'
import { useQuery } from '@/hooks/useQuery'
import {
  getGenderDistribution,
  getAgeGroupDistribution,
  getPatientTypeDistribution,
} from '@/services/kpiService'
import { getDateRange } from '@/utils/dateUtils'
import { DateRangePicker } from '@/components/dashboard/DateRangePicker'
import { GenderChart } from '@/components/charts/GenderChart'
import { AgeGroupChart } from '@/components/charts/AgeGroupChart'
import { PatientTypeChart } from '@/components/charts/PatientTypeChart'
import { Building2 as HospIcon, CalendarDays } from 'lucide-react'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card'
import { formatDate } from '@/utils/dateUtils'
import type { PatientTypeDistribution } from '@/types'

// ---------------------------------------------------------------------------
// Types for service return values
// ---------------------------------------------------------------------------

type GenderData = Awaited<ReturnType<typeof getGenderDistribution>>
type AgeGroupData = Awaited<ReturnType<typeof getAgeGroupDistribution>>

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function Demographics() {
  const context = useBmsSessionContext()
  const { connectionConfig, session } = context || { connectionConfig: null, session: null }

  // Date range state — default to last 30 days
  const defaultRange = useMemo(() => getDateRange(30), [])
  const [startDate, setStartDate] = useState(defaultRange.startDate)
  const [endDate, setEndDate] = useState(defaultRange.endDate)

  const isConnected = connectionConfig !== null && session !== null

  // ----- Gender distribution query -----
  const genderQueryFn = useCallback(
    () =>
      getGenderDistribution(
        connectionConfig!,
        session!.databaseType,
        startDate,
        endDate,
      ),
    [connectionConfig, session, startDate, endDate],
  )

  const genderQuery = useQuery<GenderData>({
    queryFn: genderQueryFn,
    enabled: isConnected,
  })

  // ----- Age group distribution query -----
  const ageGroupQueryFn = useCallback(
    () =>
      getAgeGroupDistribution(
        connectionConfig!,
        session!.databaseType,
        startDate,
        endDate,
      ),
    [connectionConfig, session, startDate, endDate],
  )

  const ageGroupQuery = useQuery<AgeGroupData>({
    queryFn: ageGroupQueryFn,
    enabled: isConnected,
  })

  // ----- Patient type distribution query -----
  const patientTypeQueryFn = useCallback(
    () =>
      getPatientTypeDistribution(
        connectionConfig!,
        session!.databaseType,
        startDate,
        endDate,
      ),
    [connectionConfig, session, startDate, endDate],
  )

  const patientTypeQuery = useQuery<PatientTypeDistribution[]>({
    queryFn: patientTypeQueryFn,
    enabled: isConnected,
  })

  // ----- Date range handler -----
  const handleRangeChange = useCallback((start: string, end: string) => {
    setStartDate(start)
    setEndDate(end)
  }, [])

  const anyLoading =
    genderQuery.isLoading ||
    ageGroupQuery.isLoading ||
    patientTypeQuery.isLoading

  return (
    <div className="flex flex-col gap-6">
      {/* 1. Welcome Banner */}
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-primary">
            ข้อมูลประชากรและสิทธิ์การรักษา
          </h1>
          <div className="mt-1 flex items-center gap-3 text-sm font-bold text-muted-foreground">
            <span className="flex items-center gap-1.5 text-secondary">
              <HospIcon className="h-4 w-4" />
              โรงพยาบาลกมลาไสย
            </span>
            <span className="text-muted-foreground/30">•</span>
            <span className="flex items-center gap-1.5 text-primary/80">
              <CalendarDays className="h-4 w-4" />
              {formatDate(new Date())}
            </span>
          </div>
        </div>
      </div>

      {/* Date range picker */}
      <DateRangePicker
        startDate={startDate}
        endDate={endDate}
        onRangeChange={handleRangeChange}
        isLoading={anyLoading}
      />

      {/* Two-column grid: Gender + Age Group */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="border-none shadow-sm ring-1 ring-primary/5">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg font-bold text-primary">การกระจายเพศ</CardTitle>
            <CardDescription className="text-xs font-medium">สัดส่วนผู้เข้ารับบริการแยกตามเพศ</CardDescription>
          </CardHeader>
          <CardContent>
            <GenderChart
              data={genderQuery.data ?? []}
              isLoading={genderQuery.isLoading}
            />
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm ring-1 ring-primary/5">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg font-bold text-primary">การกระจายกลุ่มอายุ</CardTitle>
            <CardDescription className="text-xs font-medium">สัดส่วนผู้เข้ารับบริการแยกตามช่วงอายุ</CardDescription>
          </CardHeader>
          <CardContent>
            <AgeGroupChart
              data={ageGroupQuery.data ?? []}
              isLoading={ageGroupQuery.isLoading}
            />
          </CardContent>
        </Card>
      </div>

      {/* Full-width: Patient type / insurance distribution */}
      <Card className="border-none shadow-sm ring-1 ring-primary/5">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg font-bold text-primary">การกระจายสิทธิ์การรักษา</CardTitle>
          <CardDescription className="text-xs font-medium">สัดส่วนผู้เข้ารับบริการแยกตามสิทธิ์สวัสดิการ</CardDescription>
        </CardHeader>
        <CardContent>
          <PatientTypeChart
            data={patientTypeQuery.data ?? []}
            isLoading={patientTypeQuery.isLoading}
          />
        </CardContent>
      </Card>
    </div>
  )
}
