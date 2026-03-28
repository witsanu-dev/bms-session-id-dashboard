// =============================================================================
// BMS Session KPI Dashboard - App Header (T046)
// Professional navigation header with icons, user info, and connection status.
// =============================================================================

import { useNavigate, useLocation } from 'react-router-dom';
import { useBmsSessionContext } from '@/contexts/BmsSessionContext';
import {
  Building2,
  LayoutDashboard,
  TrendingUp,
  User,
  Users,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { maskName } from '@/utils/pdpaUtils';

// ---------------------------------------------------------------------------
// Navigation tab definitions
// ---------------------------------------------------------------------------

interface NavTab {
  label: string;
  path: string;
  icon: LucideIcon;
}

const NAV_TABS: NavTab[] = [
  { label: 'ภาพรวม', path: '/', icon: LayoutDashboard },
  { label: 'แนวโน้ม', path: '/trends', icon: TrendingUp },
  { label: 'แผนก', path: '/departments', icon: Building2 },
  { label: 'ข้อมูลประชากร', path: '/demographics', icon: Users },
];

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function AppHeader() {
  const context = useBmsSessionContext();
  const session = context?.session;
  const location = useLocation();
  const navigate = useNavigate();

  const databaseLabel =
    session?.databaseType === 'postgresql' ? 'PostgreSQL' : 'MySQL';

  // Extract user initials (first letter of name)


  return (
    <header className="fixed left-0 right-0 top-0 z-[10000] flex h-16 items-center justify-between border-b bg-white/80 px-8 shadow-sm backdrop-blur-md">
      {/* ----------------------------------------------------------------- */}
      {/* Left: Hospital icon + title                                       */}
      {/* ----------------------------------------------------------------- */}
      <div className="flex items-center gap-3">
        <div className="flex shrink-0 items-center justify-center">
          <img
            src="https://kamalasai-hosp.moph.go.th/ita/kamalasai.png"
            alt="Logo"
            className="h-11 w-11 object-contain"
          />
        </div>
        <div className="flex flex-col">
          <h1 className="text-lg font-bold leading-none tracking-tight text-primary">
            แดชบอร์ด BMS
          </h1>
          <span className="mt-1 text-[12px] font-bold leading-none text-secondary">
            โรงพยาบาลกมลาไสย
          </span>
        </div>
      </div>

      {/* ----------------------------------------------------------------- */}
      {/* Center: Navigation tabs with icons                                */}
      {/* ----------------------------------------------------------------- */}
      <nav className="flex items-center gap-2">
        {NAV_TABS.map((tab) => {
          const isActive =
            tab.path === '/'
              ? location.pathname === '/'
              : location.pathname.startsWith(tab.path);

          const Icon = tab.icon;

          return (
            <button
              key={tab.path}
              onClick={() => {
                console.debug('[BMS Navigation] Command issued for:', tab.path);
                navigate(tab.path);
              }}
              className={cn(
                'relative flex items-center gap-1.5 rounded-md px-4 py-2 text-sm font-semibold transition-all duration-200 cursor-pointer',
                isActive
                  ? 'bg-secondary/10 text-secondary'
                  : 'text-muted-foreground hover:bg-muted hover:text-primary'
              )}
            >
              <Icon className={cn('h-4 w-4', isActive ? 'text-secondary' : 'text-muted-foreground')} />
              {tab.label}
              {/* Active indicator bar */}
              {isActive && (
                <span className="absolute -bottom-[13px] left-2 right-2 h-0.5 rounded-full bg-secondary" />
              )}
            </button>
          );
        })}
      </nav>

      {/* ----------------------------------------------------------------- */}
      {/* Right: Connection status, DB badge, user avatar, disconnect       */}
      {/* ----------------------------------------------------------------- */}
      <div className="flex items-center gap-4">
        {session && (
          <>
            {/* Connection status */}
            <div className="hidden items-center gap-2 lg:flex">
              <span className="relative flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-secondary opacity-75" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-secondary" />
              </span>
              <span className="text-xs font-semibold text-secondary">
                เชื่อมต่อแล้ว
              </span>
            </div>

            {/* Divider */}
            <div className="hidden h-6 w-px bg-border lg:block" />

            {/* Database badge */}
            <span className="inline-flex items-center rounded-md border border-secondary/20 bg-secondary/5 px-2.5 py-0.5 text-xs font-bold text-secondary">
              {databaseLabel}
            </span>

            {/* Divider */}
            <div className="h-6 w-px bg-border" />

            {/* User avatar + info */}
            <div className="flex items-center gap-3">
              <div className="flex flex-col text-right sm:flex">
                <span className="text-sm font-black leading-tight text-primary">
                  {maskName(session.userInfo.name)}
                </span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground/80">
                  {session.userInfo.department}
                </span>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-primary via-primary/90 to-teal-500 text-white shadow-md shadow-primary/20 ring-1 ring-white/20 transition-all hover:scale-105 hover:shadow-lg cursor-default">
                <User className="h-5 w-5" />
              </div>
            </div>
          </>
        )}
      </div>
    </header>
  );
}
