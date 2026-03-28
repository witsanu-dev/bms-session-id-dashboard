// =============================================================================
// BMS Session KPI Dashboard - Overview Page (Rich Command Center)
// =============================================================================

import { useState, useCallback, useMemo } from 'react'
import {
  RefreshCw,
  Database,
  Clock,
  Shield,
  Server,
  Globe,
  User,
  Building,
  CalendarDays,
  Users,
  CalendarCheck,
  CalendarMinus,
  BarChart3,
  Stethoscope,
  Building2,
  Trophy,
  Medal,
} from 'lucide-react'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  Tooltip,
  LabelList,
  CartesianGrid,
  ReferenceLine,
  Cell,
  Label,
} from 'recharts'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { KpiCardGrid } from '@/components/dashboard/KpiCardGrid'
import { DepartmentTable } from '@/components/dashboard/DepartmentTable'
import { useBmsSessionContext } from '@/contexts/BmsSessionContext'
import { useQuery } from '@/hooks/useQuery'
import {
  getOverviewStats,
  getWeeklyMiniTrend,
  getTopDoctorsThisMonth,
  getRecentVisits,
  getDepartmentWorkload,
} from '@/services/kpiService'
import { formatDate, formatDateTime } from '@/utils/dateUtils'
import { maskName } from '@/utils/pdpaUtils'
import { cn } from '@/lib/utils'

function formatExpiryDays(seconds: number): string {
  const days = Math.floor(seconds / 86400)
  const hours = Math.floor((seconds % 86400) / 3600)
  if (days > 0) {
    return `${days}d ${hours}h`
  }
  const minutes = Math.floor((seconds % 3600) / 60)
  return `${hours}h ${minutes}m`
}

function truncateUrl(url: string, maxLength = 40): string {
  if (url.length <= maxLength) return url
  return url.substring(0, maxLength) + '...'
}

/** Format vsttime (e.g. "14:30:00" or "143000") into "HH:MM" */
function formatVisitTime(raw: string): string {
  if (!raw) return '--:--'
  // Handle "HH:MM:SS" format
  if (raw.includes(':')) {
    return raw.substring(0, 5)
  }
  // Handle numeric "HHMMSS" format
  const padded = raw.padStart(6, '0')
  return `${padded.substring(0, 2)}:${padded.substring(2, 4)}`
}

export default function Overview() {
  const context = useBmsSessionContext()
  const { session, connectionConfig, refreshSession } = context || {
    session: null,
    connectionConfig: null,
    refreshSession: async () => false,
  }
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date())

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true)
    try {
      await refreshSession()
      setLastUpdated(new Date())
    } finally {
      // Small delay so the user sees the spinner
      setTimeout(() => setIsRefreshing(false), 600)
    }
  }, [refreshSession])

  const today = formatDate(new Date())
  const isConnected = connectionConfig !== null && session !== null

  // ---------------------------------------------------------------------------
  // Data queries
  // ---------------------------------------------------------------------------

  const overviewStatsFn = useCallback(
    () => getOverviewStats(connectionConfig!, session!.databaseType),
    [connectionConfig, session],
  )
  const {
    data: overviewStats,
    isLoading: isStatsLoading,
  } = useQuery<Awaited<ReturnType<typeof getOverviewStats>>>({
    queryFn: overviewStatsFn,
    enabled: isConnected,
  })

  const weeklyTrendFn = useCallback(
    () => getWeeklyMiniTrend(connectionConfig!, session!.databaseType),
    [connectionConfig, session],
  )
  const {
    data: weeklyTrend,
    isLoading: isTrendLoading,
  } = useQuery<Awaited<ReturnType<typeof getWeeklyMiniTrend>>>({
    queryFn: weeklyTrendFn,
    enabled: isConnected,
  })

  const topDoctorsFn = useCallback(
    () => getTopDoctorsThisMonth(connectionConfig!, session!.databaseType),
    [connectionConfig, session],
  )
  const {
    data: topDoctors,
    isLoading: isDoctorsLoading,
  } = useQuery<Awaited<ReturnType<typeof getTopDoctorsThisMonth>>>({
    queryFn: topDoctorsFn,
    enabled: isConnected,
  })

  const recentVisitsFn = useCallback(
    () => getRecentVisits(connectionConfig!, session!.databaseType),
    [connectionConfig, session],
  )
  const {
    data: recentVisits,
    isLoading: isVisitsLoading,
  } = useQuery<Awaited<ReturnType<typeof getRecentVisits>>>({
    queryFn: recentVisitsFn,
    enabled: isConnected,
  })

  const departmentWorkloadFn = useCallback(
    () => getDepartmentWorkload(connectionConfig!, session!.databaseType),
    [connectionConfig, session],
  )
  const {
    data: departmentWorkload,
  } = useQuery<Awaited<ReturnType<typeof getDepartmentWorkload>>>({
    queryFn: departmentWorkloadFn,
    enabled: isConnected,
  })

  // ---------------------------------------------------------------------------
  // Derived values
  // ---------------------------------------------------------------------------
  const weeklyTotal = useMemo(
    () => weeklyTrend?.reduce((sum, d) => sum + d.visitCount, 0) ?? 0,
    [weeklyTrend],
  )

  const weeklyAvg = useMemo(
    () => (weeklyTrend && weeklyTrend.length > 0) ? Math.round(weeklyTotal / weeklyTrend.length) : 0,
    [weeklyTotal, weeklyTrend]
  )

  const peakVisit = useMemo(() => {
    if (!weeklyTrend || weeklyTrend.length === 0) return { day: '', value: 0 };
    const peak = [...weeklyTrend].sort((a, b) => b.visitCount - a.visitCount)[0];
    return { day: peak.date, value: peak.visitCount };
  }, [weeklyTrend])

  const deptCounts = useMemo(() => {
    const counts: Record<string, number> = {}
    departmentWorkload?.forEach(d => {
      counts[d.departmentCode] = d.visitCount
    })
    return counts
  }, [departmentWorkload])

  // ---------------------------------------------------------------------------
  // Mini stat card definitions
  // ---------------------------------------------------------------------------
  const miniStats = useMemo(
    () => [
      {
        label: 'ผู้ป่วยทั้งหมด',
        value: overviewStats?.totalRegisteredPatients,
        icon: <Users className="h-4 w-4" />,
      },
      {
        label: 'เข้ารับบริการเดือนนี้',
        value: overviewStats?.totalVisitsThisMonth,
        icon: <CalendarCheck className="h-4 w-4" />,
      },
      {
        label: 'เข้ารับบริการเดือนที่แล้ว',
        value: overviewStats?.totalVisitsLastMonth,
        icon: <CalendarMinus className="h-4 w-4" />,
      },
      {
        label: 'เฉลี่ยต่อวัน',
        value: overviewStats?.avgDailyVisitsThisMonth,
        icon: <BarChart3 className="h-4 w-4" />,
      },
      {
        label: 'แพทย์ผู้เชี่ยวชาญ',
        value: overviewStats?.totalDoctors,
        icon: <Stethoscope className="h-4 w-4" />,
      },
      {
        label: 'แผนกที่ให้บริการ',
        value: overviewStats?.totalDepartments,
        icon: <Building2 className="h-4 w-4" />,
      },
    ],
    [overviewStats],
  )

  // ---------------------------------------------------------------------------
  // Session info rows helper
  // ---------------------------------------------------------------------------
  const sessionInfoRows: Array<{
    icon: React.ReactNode
    label: string
    value: string | React.ReactNode
  }> = session
      ? [
        {
          icon: <Database className="h-4 w-4" />,
          label: 'ประเภทฐานข้อมูล',
          value: (
            <Badge variant="secondary" className="font-mono text-xs">
              {session.databaseType.toUpperCase()}
            </Badge>
          ),
        },
        {
          icon: <Server className="h-4 w-4" />,
          label: 'ชื่อฐานข้อมูล',
          value: session.databaseName || 'N/A',
        },
        {
          icon: <Clock className="h-4 w-4" />,
          label: 'วันหมดอายุเซสชัน',
          value: `หมดอายุใน ${formatExpiryDays(session.expirySeconds)}`,
        },
        {
          icon: <User className="h-4 w-4" />,
          label: 'ผู้ใช้ / บทบาท',
          value: `${session.userInfo.name} (${session.userInfo.position})`,
        },
        {
          icon: <Building className="h-4 w-4" />,
          label: 'รหัสโรงพยาบาล',
          value: (
            <span className="font-mono text-sm">
              {session.userInfo.hospitalCode || 'N/A'}
            </span>
          ),
        },
        {
          icon: <Shield className="h-4 w-4" />,
          label: 'เวอร์ชันระบบ',
          value: session.systemInfo.version || 'N/A',
        },
        {
          icon: <Globe className="h-4 w-4" />,
          label: 'สภาพแวดล้อม',
          value: (
            <Badge
              variant={
                session.systemInfo.environment?.toLowerCase() === 'production'
                  ? 'default'
                  : 'secondary'
              }
              className="text-xs"
            >
              {session.systemInfo.environment || 'Unknown'}
            </Badge>
          ),
        },
      ]
      : []

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------
  return (
    <div className="flex flex-col gap-6">
      {/* ------------------------------------------------------------------- */}
      {/* 1. Welcome Banner                                                    */}
      {/* ------------------------------------------------------------------- */}
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-primary">
            ภาพรวมแดชบอร์ด
          </h1>
          <div className="mt-1 flex items-center gap-3 text-sm font-bold text-muted-foreground">
            <span className="flex items-center gap-1.5 text-secondary">
              <Building2 className="h-4 w-4" />
              โรงพยาบาลกมลาไสย
            </span>
            <span className="text-muted-foreground/30">•</span>
            <span className="flex items-center gap-1.5 text-primary/80">
              <CalendarDays className="h-4 w-4" />
              {today}
            </span>
          </div>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="mt-2 gap-1.5 border-primary/20 bg-white font-bold text-primary shadow-sm transition-all hover:bg-primary/5 sm:mt-0"
          onClick={handleRefresh}
          disabled={isRefreshing}
        >
          <RefreshCw
            className={cn('h-3.5 w-3.5', isRefreshing && 'animate-spin')}
          />
          รีเฟรชข้อมูล
        </Button>
      </div>

      {/* ------------------------------------------------------------------- */}
      {/* 2. KPI Card Grid                                                     */}
      {/* ------------------------------------------------------------------- */}
      <KpiCardGrid />

      {/* ------------------------------------------------------------------- */}
      {/* 3. Stats Row - 6 mini stat cards                                     */}
      {/* ------------------------------------------------------------------- */}
      <div className="grid grid-cols-3 gap-3 lg:grid-cols-6">
        {miniStats.map((stat) => (
          <Card key={stat.label} className="border-none bg-white p-3.5 shadow-sm ring-1 ring-primary/5 transition-all hover:bg-slate-50">
            <CardContent className="flex items-center gap-3 p-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/5 text-primary shadow-sm">
                {stat.icon}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[10px] font-bold uppercase tracking-wider text-muted-foreground/80">{stat.label}</p>
                {isStatsLoading ? (
                  <Skeleton className="mt-1 h-5 w-16" />
                ) : (
                  <p className="text-base font-black tracking-tight text-primary">
                    {stat.value?.toLocaleString() ?? '0'}
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* ------------------------------------------------------------------- */}
      {/* 4. Weekly Trend + Top Doctors                                        */}
      {/* ------------------------------------------------------------------- */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        {/* Left: Weekly Visit Trend (3/5 width) */}
        <Card className="border-none shadow-sm ring-1 ring-primary/5 lg:col-span-3">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-lg font-bold text-primary">การเข้ารับบริการสัปดาห์นี้</CardTitle>
                <div className="flex items-center gap-2 mt-1">
                  <span className="inline-flex items-center rounded-full bg-secondary/10 px-2.5 py-0.5 text-sm font-bold text-secondary">
                    {isTrendLoading ? '...' : weeklyTotal.toLocaleString()}
                  </span>
                  <span className="text-xs font-semibold text-muted-foreground/60">
                    จำนวนการเข้ารับบริการใน 7 วันที่ผ่านมา
                  </span>
                </div>
              </div>

              {/* Enhanced Analytics Badges */}
              {!isTrendLoading && weeklyTrend && (
                <div className="hidden sm:flex gap-4">
                  <div className="text-right">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground/60">เฉลี่ยต่อวัน</p>
                    <p className="text-sm font-black text-primary">{weeklyAvg.toLocaleString()}</p>
                  </div>
                  <div className="text-right border-l pl-4 border-slate-100">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground/60">ยอดสูงสุด</p>
                    <p className="text-sm font-black text-emerald-600">{peakVisit.value.toLocaleString()}</p>
                  </div>
                </div>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {isTrendLoading ? (
              <div className="flex h-[350px] items-center justify-center">
                <Skeleton className="h-[330px] w-full" />
              </div>
            ) : weeklyTrend && weeklyTrend.length > 0 ? (
              <ResponsiveContainer width="100%" height={350}>
                <BarChart data={weeklyTrend} margin={{ top: 35, right: 10, left: 10, bottom: 0 }} barCategoryGap="25%">
                  <defs>
                    <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="hsl(var(--secondary))" stopOpacity={1} />
                      <stop offset="100%" stopColor="hsl(var(--secondary))" stopOpacity={0.6} />
                    </linearGradient>
                    <linearGradient id="peakGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#10b981" stopOpacity={1} />
                      <stop offset="100%" stopColor="#059669" stopOpacity={0.7} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--muted-foreground))" strokeOpacity={0.06} />
                  <XAxis
                    dataKey="date"
                    tickFormatter={(val: string) => {
                      const d = new Date(val);
                      return d.toLocaleDateString('th-TH', { weekday: 'short' });
                    }}
                    tick={{ fontSize: 11, fontWeight: 700, fill: 'hsl(var(--muted-foreground))' }}
                    axisLine={false}
                    tickLine={false}
                    dy={10}
                  />
                  <Tooltip
                    cursor={{ fill: 'hsl(var(--primary))', fillOpacity: 0.03 }}
                    content={({ active, payload, label }) => {
                      if (active && payload && payload.length) {
                        const val = Number(payload[0].value);
                        const diff = val - weeklyAvg;
                        const isAbove = diff >= 0;
                        return (
                          <div className="rounded-2xl border-none bg-white p-4 shadow-2xl ring-1 ring-slate-100">
                            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">{label ? formatDate(String(label)) : '-'}</p>
                            <div className="flex items-baseline gap-2">
                              <p className="text-2xl font-black text-primary">{val.toLocaleString()}</p>
                              <p className="text-xs font-bold text-slate-500">ครั้ง</p>
                            </div>
                            <div className={`mt-2 flex items-center gap-1 text-[10px] font-bold ${isAbove ? 'text-emerald-600' : 'text-rose-500'}`}>
                              {isAbove ? '↑' : '↓'} {Math.abs(diff).toLocaleString()} จากค่าเฉลี่ย
                            </div>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />

                  {/* Analytical Reference Line */}
                  <ReferenceLine
                    y={weeklyAvg}
                    stroke="hsl(var(--primary))"
                    strokeDasharray="5 5"
                    strokeOpacity={0.3}
                  >
                    <Label
                      value="เส้นค่าเฉลี่ย"
                      position="left"
                      fill="hsl(var(--primary))"
                      fontSize={9}
                      fontWeight="900"
                      offset={10}
                    />
                  </ReferenceLine>

                  <Bar
                    dataKey="visitCount"
                    radius={[8, 8, 0, 0]}
                    isAnimationActive={false}
                  >
                    {weeklyTrend.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={entry.date === peakVisit.day ? 'url(#peakGradient)' : 'url(#barGradient)'}
                      />
                    ))}
                    <LabelList
                      dataKey="visitCount"
                      position="top"
                      fill="hsl(var(--primary))"
                      fontSize={11}
                      fontWeight="900"
                      offset={12}
                    />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>


            ) : (
              <div className="flex h-[200px] items-center justify-center text-sm text-muted-foreground">
                ไม่มีข้อมูลการเข้ารับบริการใน 7 วันที่ผ่านมา
              </div>
            )}
          </CardContent>
        </Card>

        {/* Right: Top Doctors This Month (2/5 width) */}
        <Card className="shadow-sm ring-1 ring-primary/5 lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg font-bold text-primary">แพทย์ยอดนิยม (เดือนนี้)</CardTitle>
            <CardDescription>เรียงตามจำนวนผู้ป่วย</CardDescription>
          </CardHeader>
          <CardContent>
            {isDoctorsLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <Skeleton className="h-6 w-6 rounded-full" />
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="ml-auto h-4 w-12" />
                  </div>
                ))}
              </div>
            ) : topDoctors && topDoctors.length > 0 ? (
              <div className="space-y-3">
                {topDoctors.map((doc, index) => {
                  const rank = index + 1;
                  const getRankIcon = () => {
                    if (rank === 1) return <Trophy className="h-4 w-4 text-amber-500" />;
                    if (rank === 2) return <Medal className="h-4 w-4 text-slate-400" />;
                    if (rank === 3) return <Medal className="h-4 w-4 text-orange-400" />;
                    return <span className="text-xs font-bold text-muted-foreground/60">{rank}</span>;
                  };

                  return (
                    <div
                      key={doc.doctorCode}
                      className="group flex items-center gap-3 rounded-lg p-1.5 transition-all hover:bg-muted"
                    >
                      <div className={cn(
                        "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg shadow-sm ring-1 ring-inset transition-transform duration-300 group-hover:scale-110",
                        rank === 1 ? "bg-amber-50 ring-amber-500/20" :
                          rank === 2 ? "bg-slate-50 ring-slate-500/20" :
                            rank === 3 ? "bg-orange-50 ring-orange-500/20" :
                              "bg-muted ring-border"
                      )}>
                        {getRankIcon()}
                      </div>
                      <span className="min-w-0 flex-1 truncate text-sm font-bold text-primary">
                        {maskName(doc.doctorName)}
                      </span>
                      <div className="flex flex-col items-end">
                        <span className="text-sm font-black text-primary">
                          {doc.patientCount.toLocaleString()}
                        </span>
                        <span className="text-[10px] font-bold uppercase text-muted-foreground/60">
                          Cases
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                ไม่มีกิจกรรมของแพทย์ในเดือนนี้
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* ------------------------------------------------------------------- */}
      {/* 5. Department Workload + Recent Visits                               */}
      {/* ------------------------------------------------------------------- */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left: Department Workload (2/3 width) */}
        <Card className="shadow-sm ring-1 ring-primary/5 lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg font-bold text-primary">ปริมาณงานแยกตามแผนก</CardTitle>
            <CardDescription className="text-xs">
              สัดส่วนการเข้ารับบริการประจำวันที่ {today}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <DepartmentTable />
          </CardContent>
        </Card>

        {/* Right: Recent Visits (1/3 width) */}
        <Card className="shadow-sm ring-1 ring-primary/5">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-lg font-bold text-primary">กิจกรรมล่าสุด</CardTitle>
                <CardDescription className="text-xs">10 ลำดับการลงทะเบียนล่าสุด</CardDescription>
              </div>
              {!isStatsLoading && overviewStats && (
                <Badge variant="outline" className="border-secondary/20 bg-secondary/5 text-secondary font-bold">
                  วันนี้ {overviewStats.totalVisitsToday.toLocaleString()} ราย
                </Badge>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {isVisitsLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <Skeleton className="h-5 w-12 rounded" />
                    <div className="flex-1 space-y-1">
                      <Skeleton className="h-3 w-28" />
                      <Skeleton className="h-3 w-20" />
                    </div>
                  </div>
                ))}
              </div>
            ) : recentVisits && recentVisits.length > 0 ? (
              <div className="space-y-0 divide-y">
                {recentVisits.map((visit, index) => (
                  <div
                    key={`${visit.vn}-${index}`}
                    className="flex items-start gap-3 py-2.5 first:pt-0 last:pb-0"
                  >
                    <Badge
                      variant="secondary"
                      className="shrink-0 font-mono text-[10px] tabular-nums"
                    >
                      {formatVisitTime(visit.vsttime)}
                    </Badge>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-primary">
                        {visit.departmentName}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {maskName(visit.doctorName)}
                      </p>
                    </div>
                    {deptCounts[visit.departmentCode] !== undefined && (
                      <div className="flex flex-col items-end shrink-0">
                        <span className="text-sm font-black text-secondary">
                          {deptCounts[visit.departmentCode].toLocaleString()}
                        </span>
                        <span className="text-[10px] font-bold uppercase text-muted-foreground/50">ราย</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                ไม่มีการเข้ารับบริการล่าสุดที่บันทึก
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* ------------------------------------------------------------------- */}
      {/* 6. Session Info + Connection Footer                                  */}
      {/* ------------------------------------------------------------------- */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Session Info Card */}
        <Card className="shadow-sm ring-1 ring-primary/5 lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg font-bold text-primary">ข้อมูลการเชื่อมต่อระบบ</CardTitle>
            <CardDescription className="text-xs">รายละเอียดเซสชันและฐานข้อมูล HOSxP</CardDescription>
          </CardHeader>
          <CardContent>
            {session ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {sessionInfoRows.map((row, idx) => (
                  <div key={idx} className="flex items-center gap-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
                      {row.icon}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs text-muted-foreground">
                        {row.label}
                      </p>
                      <div className="mt-0.5 truncate text-sm font-medium">
                        {row.value}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                ไม่มีเซสชัน กรุณาเชื่อมต่อด้วยรหัสเซสชันเพื่อดูรายละเอียด
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Connection details footer bar */}
      {session && (
        <div className="rounded-lg border border-dashed bg-muted/30 px-4 py-3">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <Globe className="h-3 w-3" />
              API: {truncateUrl(session.apiUrl)}
            </span>
            <span className="flex items-center gap-1.5 font-bold">
              <Clock className="h-3 w-3" />
              อัปเดตล่าสุด: {formatDateTime(lastUpdated)}
            </span>
            <span className="flex items-center gap-1.5 font-bold">
              <Database className="h-3 w-3" />
              {session.databaseType.toUpperCase()}
            </span>
          </div>
        </div>
      )}
    </div>
  )
}
