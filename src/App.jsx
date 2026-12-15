// ---------------------------------------------------------------
// App shell: shows the demo login, or the sidebar + page for the
// selected role. Simple page switching with useState (no router).
// ---------------------------------------------------------------
import { useEffect, useState } from 'react'
import { useStore } from './state/store.jsx'
import { Sidebar, Topbar } from './components/Layout.jsx'
import { Toast } from './components/ui.jsx'
import Login from './pages/Login.jsx'

import StudentHome from './pages/student/StudentHome.jsx'
import EntryPass from './pages/student/EntryPass.jsx'
import StudentQueue from './pages/student/StudentQueue.jsx'
import StudentSeating from './pages/student/StudentSeating.jsx'
import StudentDining from './pages/student/StudentDining.jsx'
import StudentCrowd from './pages/student/StudentCrowd.jsx'
import StudentFeedback from './pages/student/StudentFeedback.jsx'
import { FeedbackBoard } from './components/Feedback.jsx'

import StaffOverview from './pages/staff/StaffOverview.jsx'
import StaffGate from './pages/staff/StaffGate.jsx'
import StaffQueue from './pages/staff/StaffQueue.jsx'
import StaffSeating from './pages/staff/StaffSeating.jsx'
import StaffCrowd from './pages/staff/StaffCrowd.jsx'
import StaffAlerts from './pages/staff/StaffAlerts.jsx'

import AdminOverview from './pages/admin/AdminOverview.jsx'
import AdminFloor from './pages/admin/AdminFloor.jsx'
import AdminConfig from './pages/admin/AdminConfig.jsx'
import AdminStudents from './pages/admin/AdminStudents.jsx'

const NAV = {
  student: [
    { id: 'home', label: 'Dashboard', icon: '🏠', Page: StudentHome },
    { id: 'entry', label: 'Entry Pass', icon: '🎫', Page: EntryPass },
    { id: 'queue', label: 'Food Queue', icon: '🧾', Page: StudentQueue },
    { id: 'seating', label: 'Choose Seat', icon: '🪑', Page: StudentSeating },
    { id: 'dining', label: 'Dining Timer', icon: '⏱️', Page: StudentDining },
    { id: 'crowd', label: 'Crowd Status', icon: '📊', Page: StudentCrowd },
    { id: 'feedback', label: 'Feedback', icon: '💬', Page: StudentFeedback },
  ],
  staff: [
    { id: 'home', label: 'Overview', icon: '🏠', Page: StaffOverview },
    { id: 'gate', label: 'Gate & Verification', icon: '🛂', Page: StaffGate },
    { id: 'queue', label: 'Queue & Counters', icon: '🍛', Page: StaffQueue },
    { id: 'seating', label: 'Seating', icon: '🪑', Page: StaffSeating },
    { id: 'crowd', label: 'Crowd Monitor', icon: '📊', Page: StaffCrowd },
    { id: 'alerts', label: 'Alerts & Corrections', icon: '🚨', Page: StaffAlerts },
    { id: 'feedback', label: 'Student Feedback', icon: '💬', Page: FeedbackBoard },
  ],
  admin: [
    { id: 'home', label: 'Operations Overview', icon: '📈', Page: AdminOverview },
    { id: 'floor', label: 'Live Floor Plan', icon: '🗺️', Page: AdminFloor },
    { id: 'students', label: 'Students & Log', icon: '👥', Page: AdminStudents },
    { id: 'feedback', label: 'Feedback', icon: '💬', Page: FeedbackBoard },
    { id: 'config', label: 'Configuration', icon: '⚙️', Page: AdminConfig },
  ],
}

export default function App() {
  const { state } = useStore()
  const role = state.session.role
  const [page, setPage] = useState('home')

  // Go back to the role's home page whenever the role changes.
  useEffect(() => setPage('home'), [role])

  if (!role) {
    return (
      <>
        <Login />
        <Toast />
      </>
    )
  }

  const items = NAV[role]
  const current = items.find((i) => i.id === page) || items[0]
  const { Page } = current

  return (
    <div className="app">
      <Sidebar items={items} page={current.id} setPage={setPage} />
      <main className="main">
        <Topbar title={current.label} />
        <div className="content">
          <Page go={setPage} />
        </div>
      </main>
      <Toast />
    </div>
  )
}
