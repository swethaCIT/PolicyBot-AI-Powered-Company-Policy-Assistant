import { useState } from 'react'
import { Calendar } from 'lucide-react'
import Sidebar from './components/Sidebar'
import TopNavbar from './components/TopNavbar'
import OverviewCards from './components/OverviewCards'
import LeaveSummary from './components/LeaveSummary'
import CompanyAnnouncements from './components/CompanyAnnouncements'
import PolicyBotAssistant from './components/PolicyBotAssistant'
import { NAV_ITEMS } from './data/dashboardData'

export default function App() {
  const [activeNav, setActiveNav] = useState('dashboard')
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const activeItem =
    NAV_ITEMS.find((item) => item.id === activeNav) ?? NAV_ITEMS[0]

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Sidebar
        activeNav={activeNav}
        onSelectNav={setActiveNav}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="flex min-h-screen flex-col lg:pl-64">
        <TopNavbar
          onOpenSidebar={() => setSidebarOpen(true)}
          activeSectionLabel={activeItem.label}
        />

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {/* Welcome Header */}
          <section className="mb-6 rounded-xl border border-slate-200/80 bg-white px-6 py-5 shadow-2xs sm:flex sm:items-center sm:justify-between">
            <div>
              <h1 className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
                Good Morning! Welcome to PolicyBot
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Here is a quick snapshot of employees, leave activity, and company updates.
              </p>
            </div>

            <div className="mt-4 inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600 sm:mt-0">
              <Calendar className="h-3.5 w-3.5 text-indigo-600" />
              <span>Thursday, Dec 3, 2026</span>
            </div>
          </section>

          {/* 3 Overview Cards */}
          <OverviewCards />

          {/* Leave Summary & Company Announcements */}
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <LeaveSummary />
            </div>
            <div className="lg:col-span-5">
              <CompanyAnnouncements />
            </div>
          </div>
        </main>
      </div>

      <PolicyBotAssistant />
    </div>
  )
}
