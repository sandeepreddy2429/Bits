import React from 'react'
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import { ChatProvider } from './context/ChatContext'
import DefaultLayout from './components/DefaultLayout'
import AdminLayout from './components/AdminLayout'

// Pages
import Home from './pages/Home'
import Admission from './pages/Admission'
import Fees from './pages/Fees'
import Contact from './pages/Contact'
import MLQuiz from './pages/MLQuiz'
import StudentLogin from './pages/StudentLogin'
import StudentDashboard from './pages/StudentDashboard'
import AdminLogin from './pages/AdminLogin'
import AdminDashboard from './pages/AdminDashboard'
import ContactDashboard from './pages/ContactDashboard'
import AdmissionAnalytics from './pages/AdmissionAnalytics'
import FeeAnalytics from './pages/FeeAnalytics'

export default function App() {
  return (
    <ChatProvider>
      <Router>
        <Routes>
          
          {/* Public & Student Pages (Wrapped in DefaultLayout) */}
          <Route path="/" element={<DefaultLayout><Home /></DefaultLayout>} />
          <Route path="/admission" element={<DefaultLayout><Admission /></DefaultLayout>} />
          <Route path="/fees" element={<DefaultLayout><Fees /></DefaultLayout>} />
          <Route path="/contact" element={<DefaultLayout><Contact /></DefaultLayout>} />
          <Route path="/ml-quiz" element={<DefaultLayout><MLQuiz /></DefaultLayout>} />
          <Route path="/student/login" element={<DefaultLayout><StudentLogin /></DefaultLayout>} />
          <Route path="/student/dashboard" element={<DefaultLayout><StudentDashboard /></DefaultLayout>} />

          {/* Admin Authentication (No Layout wrapper) */}
          <Route path="/admin/login" element={<AdminLogin />} />

          {/* Admin Dashboards (Wrapped in AdminLayout) */}
          <Route path="/admin/admission-analytics" element={<AdminLayout><AdmissionAnalytics/></AdminLayout>} />

          <Route path="/admin/contact-dashboard" element={<AdminLayout><ContactDashboard /></AdminLayout>} />
        
          <Route path="/admin/fee-analytics" element={<AdminLayout><FeeAnalytics /></AdminLayout>} />

           <Route path="/admin/dashboard" element={<AdminLayout><AdminDashboard /></AdminLayout>} />

        </Routes>
      </Router>
    </ChatProvider>
  )
}
