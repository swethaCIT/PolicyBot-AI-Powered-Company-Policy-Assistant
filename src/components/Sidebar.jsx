import {
  LayoutDashboard,
  Users,
  CalendarDays,
  FileText,
  Megaphone,
  Settings,
  ShieldCheck,
  X,
} from 'lucide-react'
import { NAV_ITEMS } from '../data/dashboardData'

const ICON_MAP = {
  LayoutDashboard,
  Users,
  CalendarDays,
  FileText,
  Megaphone,
  Settings,
}

/**
 * Responsive navigation sidebar for PolicyBot HR Dashboard.
 * Renders as a persistent rail on desktop and a slide-over drawer on mobile.
 */
export default function Sidebar({ activeNav, onSelectNav, isOpen, onClose }) {
  const handleItemClick = (id) => {
    onSelectNav(id)
    onClose()
  }

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 backdrop-blur-[1px] lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform duration-200 ease-out lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        aria-label="Sidebar navigation"
      >
        {/* Brand header */}
        <div className="flex h-16 items-center justify-between border-b border-slate-200/80 px-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-xs">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <span className="block text-base font-semibold tracking-tight text-slate-900">
                PolicyBot
              </span>
              <span className="block text-[11px] font-medium text-slate-500">
                HR Portal
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-700 lg:hidden"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation links */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-5">
          <p className="mb-2 px-3 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
            Workspace
          </p>
          {NAV_ITEMS.map((item) => {
            const Icon = ICON_MAP[item.icon]
            const isActive = activeNav === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleItemClick(item.id)}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-indigo-50 text-indigo-700'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? 'text-indigo-600' : 'text-slate-400'
                  }`}
                />
                <span>{item.label}</span>
              </button>
            )
          })}
        </nav>

        {/* Sidebar footer */}
        <div className="border-t border-slate-200/80 p-4">
          <div className="rounded-lg bg-slate-50 p-3">
            <p className="text-xs font-medium text-slate-700">People Operations</p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              FY 2026 · Policy Directory v2.4
            </p>
          </div>
        </div>
      </aside>
    </>
  )
}
