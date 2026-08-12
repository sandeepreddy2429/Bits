import React, { useState, useEffect } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Menu, X, BookOpen } from 'lucide-react'
import Chatbot from './Chatbot'

export default function DefaultLayout({ children }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20)
    }
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  // Check login states for navigation shortcut redirecting
  const studentSession = localStorage.getItem('cms_student_session')
  const adminSession = localStorage.getItem('admin')

  const navLinks = [
    { name: 'Home', path: '/' },
    { name: 'Admission', path: '/admission' },
    { name: 'Fees', path: '/fees' },
    { name: 'Contact', path: '/contact' },
   // { name: 'ML Quiz', path: '/ml-quiz', isHighlight: true }
  ]

  const handleCoursesClick = (e) => {
    e.preventDefault()
    if (location.pathname !== '/') {
      navigate('/#courses')
      setTimeout(() => {
        const el = document.getElementById('courses')
        if (el) el.scrollIntoView({ behavior: 'smooth' })
      }, 300)
    } else {
      const el = document.getElementById('courses')
      if (el) el.scrollIntoView({ behavior: 'smooth' })
    }
    setMenuOpen(false)
  }

  const handleSubscribe = (e) => {
    e.preventDefault()
    alert('Thank you for subscribing to BITS Pilani University Newsletter!')
    e.target.reset()
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans relative selection:bg-blue-600 selection:text-white">
      {/* Background glow animations */}
      <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-blue-900/10 rounded-full blur-[120px] pointer-events-none -z-10"></div>
      <div className="absolute top-1/3 right-1/4 w-[600px] h-[600px] bg-purple-900/10 rounded-full blur-[140px] pointer-events-none -z-10"></div>

      {/* Sticky Navigation Header */}
      <header
        className={`sticky top-0 z-40 transition-all duration-300 ${
          scrolled
            ? 'bg-slate-950/80 backdrop-blur-md border-b border-slate-800/80 py-3 shadow-lg'
            : 'bg-transparent py-5'
        }`}
      >
        <nav className="max-w-7xl mx-auto px-6 flex justify-between items-center">
          <Link to="/" className="flex items-center space-x-3 group">
            <span className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-500 to-indigo-600 text-white font-extrabold text-xl flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform duration-300">
              B
            </span>
            <div className="flex flex-col">
              <strong className="text-white tracking-wider text-base font-bold leading-tight">BITS Pilani</strong>
              <span className="text-[10px] text-slate-400 font-medium tracking-widest uppercase">University Portal</span>
            </div>
          </Link>

          {/* Desktop Menu */}
          <ul className="hidden md:flex items-center space-x-8 text-sm font-medium">
            {navLinks.map((link) => (
              <li key={link.name}>
                <Link
                  to={link.path}
                  className={`transition-colors duration-200 py-1.5 ${
                    link.isHighlight
                      ? 'px-3.5 py-1.5 rounded-full bg-gradient-to-r from-blue-500 to-indigo-500 text-white font-semibold flex items-center gap-1 shadow-md hover:shadow-indigo-500/20 hover:brightness-110'
                      : location.pathname === link.path
                      ? 'text-blue-400 font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {link.isHighlight && <BookOpen className="w-3.5 h-3.5 inline" />}
                  {link.name}
                </Link>
              </li>
            ))}
            <li>
              <a
                href="#courses"
                onClick={handleCoursesClick}
                className="text-slate-300 hover:text-white transition-colors py-1.5"
              >
                Courses
              </a>
            </li>
            <div className="h-4 w-px bg-slate-800"></div>
            <li>
              <Link
                to={studentSession ? '/student/dashboard' : '/student/login'}
                className={`transition-colors py-1.5 ${
                  location.pathname.startsWith('/student') ? 'text-blue-400 font-semibold' : 'text-slate-300 hover:text-white'
                }`}
              >
                Student Portal
              </Link>
            </li>
            <li>
              <Link
                to={adminSession ? '/admin/dashboard' : '/admin/login'}
                className="px-4 py-2 rounded-xl bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-200 transition-all font-semibold hover:border-slate-700"
              >
                Admin
              </Link>
            </li>
          </ul>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="md:hidden p-2 text-slate-300 hover:text-white focus:outline-none cursor-pointer"
            aria-label="Toggle menu"
          >
            {menuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </nav>

        {/* Mobile Dropdown Panel */}
        {menuOpen && (
          <div className="md:hidden absolute top-full left-0 w-full bg-slate-900 border-b border-slate-800 py-4 px-6 shadow-xl flex flex-col space-y-4 animate-in slide-in-from-top-4 duration-200">
            {navLinks.map((link) => (
              <Link
                key={link.name}
                to={link.path}
                onClick={() => setMenuOpen(false)}
                className={`text-sm py-2 ${
                  location.pathname === link.path ? 'text-blue-400 font-semibold' : 'text-slate-300 hover:text-white'
                }`}
              >
                {link.name}
              </Link>
            ))}
            <a
              href="#courses"
              onClick={handleCoursesClick}
              className="text-sm py-2 text-slate-300 hover:text-white"
            >
              Courses
            </a>
            <Link
              to={studentSession ? '/student/dashboard' : '/student/login'}
              onClick={() => setMenuOpen(false)}
              className="text-sm py-2 text-slate-300 hover:text-white"
            >
              Student Portal
            </Link>
            <Link
              to={adminSession ? '/admin/dashboard' : '/admin/login'}
              onClick={() => setMenuOpen(false)}
              className="w-full text-center py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm transition-all"
            >
              Admin Dashboard
            </Link>
          </div>
        )}
      </header>

      {/* Main Page Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-6 py-8 relative">
        {children}
      </main>

      {/* Footer */}
      <footer className="bg-slate-950 border-t border-slate-900 py-16 mt-20 relative">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-4 gap-12 text-sm">
          {/* Col 1 */}
          <div className="space-y-4">
            <Link to="/" className="flex items-center space-x-3">
              <span className="w-8 h-8 rounded-lg bg-gradient-to-tr from-blue-500 to-indigo-600 text-white font-extrabold text-lg flex items-center justify-center shadow-lg">
                B
              </span>
              <strong className="text-white text-base tracking-wider">BITS Pilani</strong>
            </Link>
            <p className="text-slate-400 leading-relaxed text-xs">
              Empowering Future Innovators Through Excellence in Education, Research, and cutting-edge Technology.
            </p>
            <p className="text-slate-500 text-[11px]">© 2026 BITS Pilani University Portal. All rights reserved.</p>
          </div>

          {/* Col 2 */}
          <div className="space-y-4">
            <h4 className="text-white font-semibold uppercase tracking-wider text-xs">Quick Links</h4>
            <ul className="space-y-2.5 text-xs text-slate-400">
              <li><Link to="/" className="hover:text-blue-400 transition-colors">Home</Link></li>
              <li><Link to="/admission" className="hover:text-blue-400 transition-colors">Admission</Link></li>
              <li><Link to="/fees" className="hover:text-blue-400 transition-colors">Fees Structure</Link></li>
              <li><Link to="/contact" className="hover:text-blue-400 transition-colors">Contact Support</Link></li>
              <li><Link to="/ml-quiz" className="hover:text-blue-400 font-semibold transition-colors text-blue-400/90">ML Profile Quiz</Link></li>
            </ul>
          </div>

          {/* Col 3 */}
          <div className="space-y-4">
            <h4 className="text-white font-semibold uppercase tracking-wider text-xs">Hyderabad Campus</h4>
            <ul className="space-y-2.5 text-xs text-slate-400">
              <li>Email: info@bitspilaniuniversity.edu</li>
              <li>Phone: +91 98765 43210</li>
              <li>Address: Hyderabad Campus, Jawahar Nagar, Shameerpet, Hyderabad, Telangana, India</li>
            </ul>
          </div>

          {/* Col 4 */}
          <div className="space-y-4">
            <h4 className="text-white font-semibold uppercase tracking-wider text-xs">Newsletter</h4>
            <p className="text-slate-400 text-xs">Get campus updates and announcement emails.</p>
            <form onSubmit={handleSubscribe} className="flex flex-col sm:flex-row gap-2 mt-2">
              <input
                type="email"
                placeholder="Enter email"
                required
                className="bg-slate-900 border border-slate-800 rounded-lg px-3.5 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-blue-500 flex-1 transition-all"
              />
              <button
                type="submit"
                className="bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs px-4 py-2.5 rounded-lg transition-colors cursor-pointer"
              >
                Subscribe
              </button>
            </form>
          </div>
        </div>
      </footer>

      {/* Floating Chatbot Component */}
      <Chatbot />
    </div>
  )
}
