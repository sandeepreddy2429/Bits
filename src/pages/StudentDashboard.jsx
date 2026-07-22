import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { User, Phone, Mail, Calendar, Award, Edit, Check, CreditCard, LogOut } from 'lucide-react'

export default function StudentDashboard() {
  const navigate = useNavigate()
  const SESSION_KEY = "cms_student_session"
  const [session, setSession] = useState(null)
  const [fees, setFees] = useState(null)

  // Edit fields state
  const [editing, setEditing] = useState(false)
  const [editedEmail, setEditedEmail] = useState('')
  const [editedPhone, setEditedPhone] = useState('')
  const [updating, setUpdating] = useState(false)

  useEffect(() => {
    const rawSession = localStorage.getItem(SESSION_KEY)
    if (!rawSession) {
      navigate('/student/login')
      return
    }

    try {
      const parsed = JSON.parse(rawSession)
      if (!parsed?.isLoggedIn) {
        navigate('/student/login')
        return
      }
      setSession(parsed)
      setEditedEmail(parsed.email || '')
      setEditedPhone(parsed.phone || '')

      // Fetch active fee details from database
      const fetchFees = async () => {
        const { data, error } = await supabase
          .from('fees_table')
          .select('*')
          .eq('student_id', parsed.student_id)
          .maybeSingle()

        if (!error && data) {
          setFees(data)
        }
      }
      fetchFees()

    } catch (e) {
      localStorage.removeItem(SESSION_KEY)
      navigate('/student/login')
    }
  }, [navigate])

  const handleLogout = () => {
    localStorage.removeItem(SESSION_KEY)
    navigate('/student/login')
  }

  const handleUpdateProfile = async () => {
    if (!editedEmail.trim() || !editedPhone.trim()) {
      alert('Email and Phone are required.')
      return
    }

    setUpdating(true)
    try {
      const { error } = await supabase
        .from('student_list1')
        .update({
          email: editedEmail.trim(),
          phone: editedPhone.trim()
        })
        .eq('student_id', session.student_id)

      if (error) throw error

      // Update local storage session
      const updatedSession = { ...session, email: editedEmail.trim(), phone: editedPhone.trim() }
      localStorage.setItem(SESSION_KEY, JSON.stringify(updatedSession))
      setSession(updatedSession)
      setEditing(false)
      alert('Profile updated successfully!')

    } catch (err) {
      console.error(err)
      alert('Failed to update details: ' + err.message)
    } finally {
      setUpdating(false)
    }
  }

  if (!session) return null

  return (
    <div className="max-w-4xl mx-auto space-y-8 py-6">
      
      {/* Header Info */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-slate-900 border border-slate-850 p-6 rounded-2xl gap-4">
        <div className="flex items-center space-x-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-blue-500 to-indigo-600 text-white flex items-center justify-center font-extrabold text-xl shadow-lg">
            {session.name ? session.name.split(' ').slice(0, 2).map(n => n[0]).join('') : 'ST'}
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-white">{session.name}</h2>
            <p className="text-xs text-slate-400">Student ID: {session.student_id} • Semester 1</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="flex items-center space-x-2 text-xs font-semibold px-4 py-2 bg-slate-950 hover:bg-rose-950/20 hover:text-rose-400 border border-slate-850 hover:border-rose-900/50 rounded-xl transition-all cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        
        {/* Profile Card / Editable Info */}
        <div className="md:col-span-2 space-y-6">
          <div className="bg-slate-900/40 border border-slate-900 rounded-3xl p-6 space-y-6 backdrop-blur-sm">
            <div className="flex justify-between items-center border-b border-slate-900 pb-3">
              <h3 className="font-bold text-white text-sm flex items-center gap-1.5">
                <User className="w-4 h-4 text-blue-500" /> Student Profile Details
              </h3>
              {!editing ? (
                <button
                  onClick={() => setEditing(true)}
                  className="flex items-center gap-1 text-[11px] text-blue-400 hover:text-blue-300 font-semibold cursor-pointer"
                >
                  <Edit className="w-3 h-3" /> Edit Profile
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setEditing(false)}
                    className="text-[10px] text-slate-450 hover:text-slate-300 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleUpdateProfile}
                    disabled={updating}
                    className="flex items-center gap-1 text-[11px] text-emerald-400 hover:text-emerald-300 font-semibold cursor-pointer"
                  >
                    <Check className="w-3 h-3" /> {updating ? 'Saving...' : 'Save'}
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs">
              <div className="space-y-1">
                <span className="text-slate-500 font-medium block">Register Email</span>
                {editing ? (
                  <input
                    type="email"
                    value={editedEmail}
                    onChange={(e) => setEditedEmail(e.target.value)}
                    className="w-full text-xs bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-blue-500 text-slate-200"
                  />
                ) : (
                  <span className="text-slate-300 font-semibold flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-slate-500" /> {session.email}
                  </span>
                )}
              </div>

              <div className="space-y-1">
                <span className="text-slate-500 font-medium block">Phone Contact</span>
                {editing ? (
                  <input
                    type="text"
                    value={editedPhone}
                    onChange={(e) => setEditedPhone(e.target.value)}
                    className="w-full text-xs bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-blue-500 text-slate-200"
                  />
                ) : (
                  <span className="text-slate-300 font-semibold flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-slate-500" /> {session.phone}
                  </span>
                )}
              </div>

              <div className="space-y-1">
                <span className="text-slate-500 font-medium block">Selected Program</span>
                <span className="text-slate-300 font-semibold flex items-center gap-1.5">
                  <Award className="w-3.5 h-3.5 text-slate-500" /> {session.course?.toUpperCase()}
                </span>
              </div>

              <div className="space-y-1">
                <span className="text-slate-500 font-medium block">Date of Birth</span>
                <span className="text-slate-300 font-semibold flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-slate-500" /> {session.dob ? new Date(session.dob).toLocaleDateString() : '--'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Fees Summary Card */}
        <div className="md:col-span-1">
          <div className="bg-slate-900 border border-slate-850 rounded-2xl p-6 space-y-4">
            <h3 className="font-bold text-white text-xs flex items-center gap-1.5 pb-2.5 border-b border-slate-800">
              <CreditCard className="w-4 h-4 text-blue-500" /> Account Tuition Status
            </h3>

            {fees ? (
              <div className="space-y-3 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Course Fees</span>
                  <span className="text-slate-300 font-semibold">₹{Number(fees.fees || 0).toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-emerald-500 font-medium">Collected</span>
                  <span className="text-emerald-400 font-semibold">₹{Number(fees.paid_fee || 0).toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-amber-500 font-medium">Pending Due</span>
                  <span className="text-amber-400 font-bold">₹{Number(fees.pending_fee || 0).toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between items-center pt-3 border-t border-slate-800">
                  <span className="text-[10px] uppercase text-slate-500 tracking-wider">Status</span>
                  <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                    (fees.pending_fee || 0) <= 0 ? 'bg-emerald-500/10 text-emerald-400' : 'bg-amber-500/10 text-amber-400'
                  }`}>
                    {(fees.pending_fee || 0) <= 0 ? 'COMPLETED' : 'PENDING'}
                  </span>
                </div>
              </div>
            ) : (
              <p className="text-[10px] text-slate-500 text-center py-4">Loading tuition status...</p>
            )}
          </div>
        </div>

      </div>

    </div>
  )
}
