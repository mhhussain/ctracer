import { useState } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import Sidebar from './components/Sidebar'
import PageTopbar from './components/PageTopbar'
import Dashboard from './screens/Dashboard'
import ExamBlueprint from './screens/ExamBlueprint'
import DomainDeepDive from './screens/DomainDeepDive'
import KeyConcepts from './screens/KeyConcepts'
import ExamDayChecklist from './screens/ExamDayChecklist'
import PracticeExam from './screens/PracticeExam'
import Profile from './screens/Profile'
import MobileDownload from './screens/MobileDownload'
import { ExamProvider } from './exams/ExamContext'

export default function App() {
  const [sidebarOpen, setSidebarOpen] = useState(false)

  return (
    <ExamProvider>
      <div className="app-layout">
        <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        <div
          className={`sidebar-backdrop${sidebarOpen ? ' is-open' : ''}`}
          onClick={() => setSidebarOpen(false)}
        />
        <main className="app-main">
          <PageTopbar onMenuClick={() => setSidebarOpen(true)} />
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/blueprint" element={<ExamBlueprint />} />
            <Route path="/domain/:id" element={<DomainDeepDive />} />
            <Route path="/concepts" element={<KeyConcepts />} />
            <Route path="/practice-exam" element={<PracticeExam />} />
            <Route path="/exam-day" element={<ExamDayChecklist />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/mobile" element={<MobileDownload />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </ExamProvider>
  )
}
