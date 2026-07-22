import React, { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Key, ShieldAlert, Eye, EyeOff, AlertTriangle } from 'lucide-react'

export default function AdminLogin() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const navigate = useNavigate()

  useEffect(() => {
    const isAdmin = localStorage.getItem('admin')
    if (isAdmin === 'true') {
      navigate('/admin/dashboard')
    }
  }, [navigate])

  const handleLogin = (e) => {
    e.preventDefault()
    if (!username.trim() || !password.trim()) {
      setErrorMsg('Please enter username and password.')
      return
    }

    setLoading(true)
    setErrorMsg('')

    // Original static credentials check
    const ADMIN_USERNAME = "manoj"
    const ADMIN_PASSWORD = "Manoj@22"

    setTimeout(() => {
      if (username.trim() === ADMIN_USERNAME && password === ADMIN_PASSWORD) {
        localStorage.setItem("admin", "true")
        localStorage.setItem("adminUser", username.trim())
        navigate('/admin/dashboard')
      } else {
        setErrorMsg('Invalid administrative credentials.')
        setLoading(false)
      }
    }, 800)
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6 relative">
      <div className="absolute top-0 left-1/4 w-[400px] h-[400px] bg-emerald-900/5 rounded-full blur-[100px] pointer-events-none -z-10"></div>
      
      <div className="bg-slate-900/40 border border-slate-900 rounded-3xl p-8 max-w-md w-full space-y-6 backdrop-blur-sm shadow-xl">
        
        {/* Title */}
        <div className="text-center space-y-2">
          <div className="w-12 h-12 bg-emerald-500/10 rounded-2xl flex items-center justify-center text-emerald-400 border border-emerald-500/20 mx-auto mb-3">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h2 className="text-2xl font-extrabold text-white">BITS Admin Desk</h2>
          <p className="text-[11px] text-slate-400 font-medium">Authorized administrative portal access only.</p>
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
            <label className="text-xs font-semibold text-slate-350">Admin Username</label>
            <input
              type="text"
              required
              placeholder="e.g. manoj"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full text-xs bg-slate-950 border border-slate-805 focus:border-emerald-500 rounded-xl px-4 py-3 focus:outline-none text-slate-100"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-350">Secret Password</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full text-xs bg-slate-950 border border-slate-805 focus:border-emerald-500 rounded-xl pl-4 pr-11 py-3 focus:outline-none text-slate-100"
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
            className="w-full py-3.5 mt-2 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white font-bold text-xs rounded-xl shadow-lg shadow-emerald-500/20 hover:shadow-emerald-500/30 disabled:opacity-50 transition-all cursor-pointer"
          >
            {loading ? 'Authenticating Desk...' : 'Administrative Access'}
          </button>
        </form>

        <div className="text-center pt-2 border-t border-slate-900/60">
          <Link to="/" className="text-[10px] text-slate-500 hover:text-slate-300">
            ← Return to public website
          </Link>
        </div>

      </div>
    </div>
  )
}
