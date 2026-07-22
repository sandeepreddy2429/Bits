import React, { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { LogIn, Key, User, Eye, EyeOff, AlertTriangle } from 'lucide-react'

export default function StudentLogin() {
  const [studentId, setStudentId] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const navigate = useNavigate()

  const SESSION_KEY = "cms_student_session"

  useEffect(() => {
    const session = localStorage.getItem(SESSION_KEY)
    if (session) {
      try {
        const parsed = JSON.parse(session)
        if (parsed?.isLoggedIn) {
          navigate('/student/dashboard')
        }
      } catch (e) {
        localStorage.removeItem(SESSION_KEY)
      }
    }
  }, [navigate])

  const handleLogin = async (e) => {
    e.preventDefault()
    if (!studentId.trim() || !password.trim()) {
      setErrorMsg('Please enter student ID and password.')
      return
    }

    setLoading(true)
    setErrorMsg('')

    try {
      const { data, error } = await supabase
        .from('student_list1')
        .select('*')
        .eq('student_id', studentId.trim())
        .maybeSingle()

      if (error) throw error

      if (!data) {
        setErrorMsg('Invalid Student User ID or password.')
        setLoading(false)
        return
      }

      const isMatch = (password.trim() === data.password)
      if (!isMatch) {
        setErrorMsg('Invalid Student User ID or password.')
        setLoading(false)
        return
      }

      // Save Student Session
      const sessionData = {
        student_id: data.student_id,
        name: data.name || data.full_name,
        email: data.email,
        course: data.course,
        dob: data.dob,
        phone: data.phone,
        isLoggedIn: true,
        login_time: Date.now()
      }

      localStorage.setItem(SESSION_KEY, JSON.stringify(sessionData))
      navigate('/student/dashboard')

    } catch (err) {
      console.error(err)
      setErrorMsg('Login failed. Please verify database connection.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-md mx-auto py-12">
      <div className="bg-slate-900/40 border border-slate-900 rounded-3xl p-8 space-y-6 backdrop-blur-sm shadow-xl">
        
        {/* Title */}
        <div className="text-center space-y-2">
          <div className="w-12 h-12 bg-blue-500/10 rounded-2xl flex items-center justify-center text-blue-400 border border-blue-500/20 mx-auto mb-3">
            <LogIn className="w-6 h-6" />
          </div>
          <h2 className="text-2xl font-extrabold text-white">Student Login</h2>
          <p className="text-[11px] text-slate-400">Enter your BITS Student ID and password to proceed.</p>
        </div>

        {errorMsg && (
          <div className="p-3.5 bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-xl text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleLogin} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-350 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-slate-500" /> Student User ID
            </label>
            <input
              type="text"
              required
              placeholder="e.g. 15"
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              className="w-full text-xs bg-slate-950 border border-slate-805 focus:border-blue-500 rounded-xl px-4 py-3 focus:outline-none text-slate-100"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between items-center">
              <label className="text-xs font-semibold text-slate-350 flex items-center gap-1.5">
                <Key className="w-3.5 h-3.5 text-slate-500" /> Password
              </label>
            </div>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full text-xs bg-slate-950 border border-slate-805 focus:border-blue-500 rounded-xl pl-4 pr-11 py-3 focus:outline-none text-slate-100"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 focus:outline-none cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 mt-2 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white font-bold text-xs rounded-xl shadow-lg shadow-indigo-500/20 hover:shadow-indigo-500/30 disabled:opacity-50 transition-all cursor-pointer"
          >
            {loading ? 'Authenticating...' : 'Sign In to Portal'}
          </button>
        </form>

        <div className="text-center pt-2 border-t border-slate-900/60">
          <p className="text-[10px] text-slate-500">
            Need to register? <Link to="/admission" className="text-blue-400 hover:underline">Apply for Admission</Link>
          </p>
        </div>

      </div>
    </div>
  )
}
