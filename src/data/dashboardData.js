/**
 * Static dummy data for the PolicyBot HR Dashboard.
 * No backend or external API integration is used.
 */

export const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: 'LayoutDashboard' },
  { id: 'employees', label: 'Employees', icon: 'Users' },
  { id: 'leave', label: 'Leave Summary', icon: 'CalendarDays' },
  { id: 'policies', label: 'Company Policies', icon: 'FileText' },
  { id: 'announcements', label: 'Announcements', icon: 'Megaphone' },
  { id: 'settings', label: 'Settings', icon: 'Settings' },
]

export const OVERVIEW_CARDS = [
  {
    id: 'total-employees',
    title: 'Total Employees',
    value: '248',
    subtitle: '+6 joined this month',
    badge: '6 Departments',
    icon: 'Users',
    accentBg: 'bg-indigo-50',
    accentText: 'text-indigo-600',
  },
  {
    id: 'leave-requests',
    title: 'Leave Requests',
    value: '14',
    subtitle: '5 pending approval',
    badge: 'This Week',
    icon: 'CalendarClock',
    accentBg: 'bg-amber-50',
    accentText: 'text-amber-600',
  },
  {
    id: 'company-policies',
    title: 'Company Policies',
    value: '32',
    subtitle: '4 updated this quarter',
    badge: 'All Active',
    icon: 'FileText',
    accentBg: 'bg-emerald-50',
    accentText: 'text-emerald-600',
  },
]

export const LEAVE_METRICS = [
  { label: 'Approved', count: 28, color: 'bg-emerald-500', pillBg: 'bg-emerald-50 text-emerald-700' },
  { label: 'Pending', count: 5, color: 'bg-amber-500', pillBg: 'bg-amber-50 text-amber-700' },
  { label: 'On Leave Today', count: 7, color: 'bg-indigo-500', pillBg: 'bg-indigo-50 text-indigo-700' },
]

export const LEAVE_REQUESTS = [
  {
    id: 'LR-101',
    employee: 'Aarav Mehta',
    initials: 'AM',
    department: 'Engineering',
    type: 'Annual Leave',
    dates: 'Dec 08 – Dec 10',
    days: '3 days',
    status: 'Pending',
  },
  {
    id: 'LR-102',
    employee: 'Elena Rostova',
    initials: 'ER',
    department: 'Product Design',
    type: 'Sick Leave',
    dates: 'Dec 03 – Dec 04',
    days: '2 days',
    status: 'Approved',
  },
  {
    id: 'LR-103',
    employee: 'Marcus Vance',
    initials: 'MV',
    department: 'People Ops',
    type: 'Casual Leave',
    dates: 'Dec 12',
    days: '1 day',
    status: 'Pending',
  },
  {
    id: 'LR-104',
    employee: 'Sofia Chen',
    initials: 'SC',
    department: 'Finance',
    type: 'Annual Leave',
    dates: 'Dec 18 – Dec 22',
    days: '5 days',
    status: 'Approved',
  },
  {
    id: 'LR-105',
    employee: 'Liam O’Connor',
    initials: 'LO',
    department: 'Customer Success',
    type: 'Work From Home',
    dates: 'Dec 05',
    days: '1 day',
    status: 'Declined',
  },
]

export const ANNOUNCEMENTS = [
  {
    id: 'ANN-1',
    title: '2026–2027 Holiday Calendar Published',
    category: 'Holiday',
    date: 'Dec 02, 2026',
    summary:
      'Review the updated regional and national holidays for the upcoming year in the HR handbook.',
  },
  {
    id: 'ANN-2',
    title: 'Updated Hybrid Work & Core Hours Policy',
    category: 'Policy Update',
    date: 'Nov 28, 2026',
    summary:
      'Core collaboration hours are now 10:00 AM to 4:00 PM local time across all product and ops teams.',
  },
  {
    id: 'ANN-3',
    title: 'Annual Health & Wellness Stipend Deadline',
    category: 'Benefits',
    date: 'Nov 24, 2026',
    summary:
      'Submit eligible fitness, ergonomics, and wellness reimbursements before December 20.',
  },
  {
    id: 'ANN-4',
    title: 'Q4 Town Hall & People Awards',
    category: 'Company Event',
    date: 'Nov 19, 2026',
    summary:
      'Join us on December 15 at 11:00 AM for quarterly highlights and peer recognition awards.',
  },
]


