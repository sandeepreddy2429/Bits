import React, { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import confetti from 'canvas-confetti'
import { User, Phone, Mail, Calendar, Key, AlertTriangle, CheckCircle, ArrowRight } from 'lucide-react'
import { ToastContainer, toast } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'

export default function Admission() {
  const [formData, setFormData] = useState({
    fullName: '',
    phone: '',
    gender: '',
    dob: '',
    course: '',
    email: '',
    password: '',
    confirmPassword: ''
  })

  // Validation messages & states
  const [status, setStatus] = useState({
    fullName: { valid: null, msg: '' },
    phone: { valid: null, msg: '' },
    gender: { valid: null, msg: '' },
    dob: { valid: null, msg: '' },
    course: { valid: null, msg: '' },
    email: { valid: null, msg: '' },
    password: { valid: null, msg: '' },
    confirmPassword: { valid: null, msg: '' }
  })

  const [loading, setLoading] = useState(false)
  const [successId, setSuccessId] = useState(null)
  const [showModal, setShowModal] = useState(false)
  const [passwordStrength, setPasswordStrength] = useState({ score: 0, label: 'Weak', color: 'bg-rose-500' })

  // "ai&ml" is kept strictly lowercase, others are proper case
  const courseFees = {
    "BCA": 50000,
    "BSc IT": 60000,
    "BSc CA & IT": 70000,
    "ai&ml": 80000
  }

  // Calculate completion percentage
  const totalFields = 8
  const validFieldsCount = Object.values(status).filter((s) => s.valid === true).length
  const progressPercent = Math.round((validFieldsCount / totalFields) * 100)

  // Handlers for validation
  const validateFullName = (val) => {
    if (!val) return { valid: false, msg: 'Full name is required.' }
    if (val.length < 3) return { valid: false, msg: 'Minimum 3 characters required.' }
    if (val.length > 50) return { valid: false, msg: 'Maximum 50 characters allowed.' }
    if (!/^[A-Za-z\s]+$/.test(val)) return { valid: false, msg: 'Only alphabets and spaces allowed.' }
    return { valid: true, msg: 'Valid name format.' }
  }

  const validatePhone = async (val, checkDB = true) => {
  if (!val) {
    return {
      valid: false,
      msg: 'Phone number is required.'
    }
  }

  // First digit must be 6, 7, 8 or 9
  if (!/^[6-9]/.test(val)) {
    return {
      valid: false,
      msg: 'Phone number must start with 6, 7, 8 or 9.'
    }
  }

  // Phone number must contain exactly 10 digits
  if (!/^\d{10}$/.test(val)) {
    return {
      valid: false,
      msg: 'Phone number must be 10 digits.'
    }
  }

  // Check whether phone number already exists
  if (checkDB) {
    try {
      const { data, error } = await supabase
        .from('student_list1')
        .select('student_id')
        .eq('phone', val)
        .limit(1)

      if (error) {
        console.error('Phone DB Check Error:', error)

        return {
          valid: false,
          msg: 'Database connection failed.'
        }
      }

      if (data && data.length > 0) {
        return {
          valid: false,
          msg: 'Phone number already registered.'
        }
      }

    } catch (err) {
      console.error('Phone validation error:', err)

      return {
        valid: false,
        msg: 'Database connection failed.'
      }
    }
  }

  return {
    valid: true,
    msg: 'Phone number available.'
  }
}

  const validateEmail = async (val, checkDB = true) => {
    if (!val) return { valid: false, msg: 'Email is required.' }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(val)) return { valid: false, msg: 'Enter a valid email address.' }
    
    if (checkDB) {
      try {
        const { data } = await supabase.from('student_list1').select('student_id').eq('email', val).limit(1)
        if (data && data.length > 0) return { valid: false, msg: 'Email already registered.' }
      } catch (err) {
        return { valid: false, msg: 'Database connection failed.' }
      }
    }
    return { valid: true, msg: 'Email address available.' }
  }

  const validateDob = (val) => {
    if (!val) return { valid: false, msg: 'Date of birth is required.' }
    const birthDate = new Date(val)
    const today = new Date()
    birthDate.setHours(0, 0, 0, 0)
    today.setHours(0, 0, 0, 0)

    if (birthDate > today) return { valid: false, msg: 'DOB cannot be in the future.' }
    let age = today.getFullYear() - birthDate.getFullYear()
    const m = today.getMonth() - birthDate.getMonth()
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
      age--
    }
    if (age < 15) return { valid: false, msg: 'Must be at least 15 years old.' }
    return { valid: true, msg: `Age verified: ${age} years old.` }
  }

  const validatePassword = (val) => {
    if (!val) return { valid: false, msg: 'Password is required.' }
    if (val.length < 8) return { valid: false, msg: 'Password must be at least 8 characters.' }
    if (!/[A-Z]/.test(val)) return { valid: false, msg: 'Include at least 1 uppercase letter.' }
    if (!/[a-z]/.test(val)) return { valid: false, msg: 'Include at least 1 lowercase letter.' }
    if (!/\d/.test(val)) return { valid: false, msg: 'Include at least 1 number.' }
    if (!/[^A-Za-z0-9]/.test(val)) return { valid: false, msg: 'Include at least 1 special character.' }
    return { valid: true, msg: 'Password is strong and secure.' }
  }

  // Password strength calculator
  useEffect(() => {
    const pw = formData.password
    if (!pw) {
      setPasswordStrength({ score: 0, label: 'Weak', color: 'bg-rose-500' })
      return
    }
    let score = 0
    if (pw.length >= 8) score++
    if (/[A-Z]/.test(pw)) score++
    if (/[a-z]/.test(pw)) score++
    if (/\d/.test(pw)) score++
    if (/[^A-Za-z0-9]/.test(pw)) score++

    if (score <= 2) {
      setPasswordStrength({ score, label: 'Weak', color: 'w-1/3 bg-rose-500' })
    } else if (score <= 4) {
      setPasswordStrength({ score, label: 'Medium', color: 'w-2/3 bg-amber-500' })
    } else {
      setPasswordStrength({ score, label: 'Strong', color: 'w-full bg-emerald-500' })
    }
  }, [formData.password])

  // Handle inputs and validation triggers
  const handleInputChange = (field, val) => {
    setFormData((prev) => ({ ...prev, [field]: val }))
    
    // Immediate simple validations
    if (field === 'fullName') {
      setStatus((prev) => ({ ...prev, fullName: validateFullName(val) }))
    } else if (field === 'gender') {
      setStatus((prev) => ({ ...prev, gender: val ? { valid: true, msg: 'Gender selected.' } : { valid: false, msg: 'Gender is required.' } }))
    } else if (field === 'course') {
      setStatus((prev) => ({ ...prev, course: val ? { valid: true, msg: 'Course selected.' } : { valid: false, msg: 'Course selection is required.' } }))
    } else if (field === 'dob') {
      setStatus((prev) => ({ ...prev, dob: validateDob(val) }))
    } else if (field === 'password') {
      const v = validatePassword(val)
      setStatus((prev) => ({ ...prev, password: v }))
      if (formData.confirmPassword) {
        setStatus((prev) => ({ ...prev, confirmPassword: val === formData.confirmPassword ? { valid: true, msg: 'Passwords match.' } : { valid: false, msg: 'Passwords do not match.' } }))
      }
    } else if (field === 'confirmPassword') {
      setStatus((prev) => ({ ...prev, confirmPassword: val === formData.password ? { valid: true, msg: 'Passwords match.' } : { valid: false, msg: 'Passwords do not match.' } }))
    }
  }

  // Debounced DB Checkers
  useEffect(() => {
  const phone = formData.phone

  if (!phone) {
    setStatus((prev) => ({
      ...prev,
      phone: {
        valid: null,
        msg: ''
      }
    }))
    return
  }

  // Check immediately for first digit
  if (!/^[6-9]/.test(phone)) {
    setStatus((prev) => ({
      ...prev,
      phone: {
        valid: false,
        msg: 'Phone number must start with 6, 7, 8 or 9.'
      }
    }))
    return
  }

  // Until 10 digits are entered
  if (phone.length < 10) {
    setStatus((prev) => ({
      ...prev,
      phone: {
        valid: false,
        msg: 'Phone number must be 10 digits.'
      }
    }))
    return
  }

  // Check database only after 10 digits
  const checkPhone = setTimeout(async () => {
    const v = await validatePhone(phone, true)

    setStatus((prev) => ({
      ...prev,
      phone: v
    }))
  }, 500)

  return () => clearTimeout(checkPhone)

}, [formData.phone])

  useEffect(() => {
    if (!formData.email || !formData.email.includes('@')) return
    const checkEmail = setTimeout(async () => {
      const v = await validateEmail(formData.email, true)
      setStatus((prev) => ({ ...prev, email: v }))
    }, 500)
    return () => clearTimeout(checkEmail)
  }, [formData.email])

  // Form Submission
  const handleSubmit = async (e) => {
    e.preventDefault()

    // Trigger all validations
    const n = validateFullName(formData.fullName)
    const p = await validatePhone(formData.phone, true)
    const g = formData.gender ? { valid: true, msg: '' } : { valid: false, msg: 'Select gender.' }
    const d = validateDob(formData.dob)
    const c = formData.course ? { valid: true, msg: '' } : { valid: false, msg: 'Select course.' }
    const em = await validateEmail(formData.email, true)
    const pw = validatePassword(formData.password)
    const cp = formData.confirmPassword === formData.password ? { valid: true, msg: 'Match.' } : { valid: false, msg: 'Passwords mismatch.' }

    setStatus({
      fullName: n,
      phone: p,
      gender: g,
      dob: d,
      course: c,
      email: em,
      password: pw,
      confirmPassword: cp
    })

    if (!n.valid || !p.valid || !g.valid || !d.valid || !c.valid || !em.valid || !pw.valid || !cp.valid) {
      toast.warning("Please fix the highlighted errors before submitting.")
      return
    }

    setLoading(true)
    const loadingToastId = toast.loading("Processing your admission...")

    try {
      const feeAmount = courseFees[formData.course] || 50000

      // Insert Student with admitted_at timestamp
      const { data: insertedStudent, error: insertError } = await supabase
        .from('student_list1')
        .insert([{
          name: formData.fullName,
          phone: formData.phone,
          gender: formData.gender,
          dob: formData.dob,
          course: formData.course,
          email: formData.email,
          password: formData.password,
          fees: feeAmount,
          admitted_at: new Date().toISOString()
        }])
        .select('student_id')
        .single()

      if (insertError) throw insertError

      const studentId = insertedStudent.student_id

      // Insert Fees Setup
      const { error: feeError } = await supabase
        .from('fees_table')
        .insert([{
          student_id: studentId,
          course: formData.course,
          fees: feeAmount,
          paid_fee: 0,
          pending_fee: feeAmount,
          name: formData.fullName
        }])

      if (feeError) throw feeError

      // Triggers celebratory confetti
      confetti({
        particleCount: 150,
        spread: 80,
        origin: { y: 0.6 }
      })

      setSuccessId(studentId)
      setShowModal(true)
      
      // Update toast to success
      toast.update(loadingToastId, { render: "Admission Submitted Successfully!", type: "success", isLoading: false, autoClose: 3000 })
      
      // Reset form
      setFormData({
        fullName: '',
        phone: '',
        gender: '',
        dob: '',
        course: '',
        email: '',
        password: '',
        confirmPassword: ''
      })
      setStatus({
        fullName: { valid: null, msg: '' },
        phone: { valid: null, msg: '' },
        gender: { valid: null, msg: '' },
        dob: { valid: null, msg: '' },
        course: { valid: null, msg: '' },
        email: { valid: null, msg: '' },
        password: { valid: null, msg: '' },
        confirmPassword: { valid: null, msg: '' }
      })

    } catch (err) {
      console.error('Admission Error:', err)
      toast.update(loadingToastId, { render: `Error: ${err.message}`, type: "error", isLoading: false, autoClose: 5000 })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-12 py-6">
      
      {/* Toast Notification Container */}
      <ToastContainer theme="dark" position="top-right" />
      
      {/* Title */}
      <div className="text-center space-y-3">
        <span className="text-blue-500 text-xs font-semibold uppercase tracking-wider">Registrations Open</span>
        <h1 className="text-3xl md:text-5xl font-extrabold text-white">Student Admission Form</h1>
        <p className="text-slate-400 text-xs max-w-xl mx-auto leading-relaxed">
          Please fill in your details accurately to register. Make sure to choose your preferred program and write down your login password.
        </p>
      </div>

      {/* Progress Card */}
      <div className="p-5 bg-slate-900 border border-slate-850 rounded-2xl space-y-3">
        <div className="flex justify-between items-center text-xs">
          <span className="text-slate-400">Application Completeness</span>
          <span className="font-semibold text-blue-400">{progressPercent}%</span>
        </div>
        <div className="h-2 w-full bg-slate-950 rounded-full overflow-hidden">
          <div className="h-full bg-gradient-to-r from-blue-500 to-indigo-600 rounded-full transition-all duration-500" style={{ width: `${progressPercent}%` }}></div>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="bg-slate-900/40 border border-slate-900 rounded-3xl p-6 md:p-10 space-y-8 backdrop-blur-sm">
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Full Name */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-slate-500" /> Full Name
            </label>
            <input
              type="text"
              placeholder="Enter your full name"
              value={formData.fullName}
              onChange={(e) => handleInputChange('fullName', e.target.value)}
              className={`w-full text-xs bg-slate-950 border rounded-xl px-4 py-3 focus:outline-none transition-colors ${
                status.fullName.valid === true ? 'border-emerald-500/30 text-slate-100' : status.fullName.valid === false ? 'border-rose-500/50 text-slate-200' : 'border-slate-800 focus:border-blue-500'
              }`}
            />
            {status.fullName.msg && (
              <p className={`text-[10px] flex items-center gap-1 ${status.fullName.valid ? 'text-emerald-400' : 'text-rose-400'}`}>
                {status.fullName.valid ? <CheckCircle className="w-3 h-3" /> : <AlertTriangle className="w-3 h-3" />}
                {status.fullName.msg}
              </p>
            )}
          </div>

          {/* Phone Number */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-slate-500" /> Phone Number
            </label>
            <input
              type="tel"
              placeholder="e.g. 9876543210"
              maxLength="10"
              value={formData.phone}
              onChange={(e) => handleInputChange('phone', e.target.value)}
              className={`w-full text-xs bg-slate-950 border rounded-xl px-4 py-3 focus:outline-none transition-colors ${
                status.phone.valid === true ? 'border-emerald-500/30 text-slate-100' : status.phone.valid === false ? 'border-rose-500/50 text-slate-200' : 'border-slate-800 focus:border-blue-500'
              }`}
            />
            {status.phone.msg && (
              <p className={`text-[10px] flex items-center gap-1 ${status.phone.valid ? 'text-emerald-400' : 'text-rose-400'}`}>
                {status.phone.valid ? <CheckCircle className="w-3 h-3" /> : <AlertTriangle className="w-3 h-3" />}
                {status.phone.msg}
              </p>
            )}
          </div>

          {/* Email Address */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-slate-500" /> Email Address
            </label>
            <input
              type="email"
              placeholder="e.g. yourname@gmail.com"
              value={formData.email}
              onChange={(e) => handleInputChange('email', e.target.value)}
              className={`w-full text-xs bg-slate-950 border rounded-xl px-4 py-3 focus:outline-none transition-colors ${
                status.email.valid === true ? 'border-emerald-500/30 text-slate-100' : status.email.valid === false ? 'border-rose-500/50 text-slate-200' : 'border-slate-800 focus:border-blue-500'
              }`}
            />
            {status.email.msg && (
              <p className={`text-[10px] flex items-center gap-1 ${status.email.valid ? 'text-emerald-400' : 'text-rose-400'}`}>
                {status.email.valid ? <CheckCircle className="w-3 h-3" /> : <AlertTriangle className="w-3 h-3" />}
                {status.email.msg}
              </p>
            )}
          </div>

          {/* Date of Birth */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-slate-500" /> Date of Birth
            </label>
            <input
              type="date"
              value={formData.dob}
              onChange={(e) => handleInputChange('dob', e.target.value)}
              className={`w-full text-xs bg-slate-950 border rounded-xl px-4 py-3 focus:outline-none transition-colors text-slate-300 ${
                status.dob.valid === true ? 'border-emerald-500/30 text-slate-100' : status.dob.valid === false ? 'border-rose-500/50 text-slate-200' : 'border-slate-800 focus:border-blue-500'
              }`}
            />
            {status.dob.msg && (
              <p className={`text-[10px] flex items-center gap-1 ${status.dob.valid ? 'text-emerald-400' : 'text-rose-400'}`}>
                {status.dob.valid ? <CheckCircle className="w-3 h-3" /> : <AlertTriangle className="w-3 h-3" />}
                {status.dob.msg}
              </p>
            )}
          </div>

          {/* Gender */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-300">Gender</label>
            <select
              value={formData.gender}
              onChange={(e) => handleInputChange('gender', e.target.value)}
              className={`w-full text-xs bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 focus:outline-none focus:border-blue-500 text-slate-300`}
            >
              <option value="">Select Gender</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
          </div>

          {/* Course Program */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-300">Course Preference</label>
            <select
              value={formData.course}
              onChange={(e) => handleInputChange('course', e.target.value)}
              className={`w-full text-xs bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 focus:outline-none focus:border-blue-500 text-slate-300`}
            >
              <option value="">Select Program</option>
              <option value="BCA">BCA (₹50,000 / Year)</option>
              <option value="BSc IT">BSc IT (₹60,000 / Year)</option>
              <option value="BSc CA & IT">BSc CA & IT (₹70,000 / Year)</option>
              <option value="ai&ml">AI & ML (₹80,000 / Year)</option>
            </select>
          </div>

          {/* Password */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
              <Key className="w-3.5 h-3.5 text-slate-500" /> Create Password
            </label>
            <input
              type="password"
              placeholder="At least 8 characters, upper/lower/special"
              value={formData.password}
              onChange={(e) => handleInputChange('password', e.target.value)}
              className={`w-full text-xs bg-slate-950 border rounded-xl px-4 py-3 focus:outline-none transition-colors ${
                status.password.valid === true ? 'border-emerald-500/30 text-slate-100' : status.password.valid === false ? 'border-rose-500/50 text-slate-200' : 'border-slate-800 focus:border-blue-500'
              }`}
            />
            {formData.password && (
              <div className="space-y-1">
                <div className="h-1 w-full bg-slate-950 rounded-full overflow-hidden">
                  <div className={`h-full rounded-full transition-all duration-300 ${passwordStrength.color}`} style={{ width: passwordStrength.score === 1 ? '20%' : passwordStrength.score === 2 ? '40%' : passwordStrength.score === 3 ? '60%' : passwordStrength.score === 4 ? '80%' : '100%' }}></div>
                </div>
                <span className="text-[9px] font-semibold text-slate-400 block text-right">Strength: {passwordStrength.label}</span>
              </div>
            )}
            {status.password.msg && (
              <p className={`text-[10px] flex items-center gap-1 ${status.password.valid ? 'text-emerald-400' : 'text-rose-400'}`}>
                {status.password.valid ? <CheckCircle className="w-3 h-3" /> : <AlertTriangle className="w-3 h-3" />}
                {status.password.msg}
              </p>
            )}
          </div>

          {/* Confirm Password */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
              <Key className="w-3.5 h-3.5 text-slate-500" /> Confirm Password
            </label>
            <input
              type="password"
              placeholder="Retype password to confirm"
              value={formData.confirmPassword}
              onChange={(e) => handleInputChange('confirmPassword', e.target.value)}
              className={`w-full text-xs bg-slate-950 border rounded-xl px-4 py-3 focus:outline-none transition-colors ${
                status.confirmPassword.valid === true ? 'border-emerald-500/30 text-slate-100' : status.confirmPassword.valid === false ? 'border-rose-500/50 text-slate-200' : 'border-slate-800 focus:border-blue-500'
              }`}
            />
            {status.confirmPassword.msg && (
              <p className={`text-[10px] flex items-center gap-1 ${status.confirmPassword.valid ? 'text-emerald-400' : 'text-rose-400'}`}>
                {status.confirmPassword.valid ? <CheckCircle className="w-3 h-3" /> : <AlertTriangle className="w-3 h-3" />}
                {status.confirmPassword.msg}
              </p>
            )}
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-4 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white font-bold text-sm shadow-lg shadow-indigo-500/20 hover:shadow-indigo-500/30 disabled:opacity-50 transition-all cursor-pointer flex items-center justify-center gap-2"
        >
          {loading ? 'Processing Registration...' : 'Submit Admission Application'}
          <ArrowRight className="w-4 h-4" />
        </button>

      </form>

      {/* Success Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={() => setShowModal(false)}></div>
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 max-w-md w-full relative z-10 text-center space-y-6 animate-in fade-in zoom-in-95 duration-200">
            <div className="w-16 h-16 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 rounded-full flex items-center justify-center mx-auto shadow-inner">
              <CheckCircle className="w-8 h-8" />
            </div>

            <div className="space-y-2">
              <h3 className="text-2xl font-extrabold text-white">Admission Submitted!</h3>
              <p className="text-slate-400 text-xs leading-relaxed">
                Your application has been received. Your dynamic BITS Student ID has been generated successfully.
              </p>
            </div>

            <div className="bg-slate-950 border border-slate-850 p-4 rounded-2xl">
              <span className="text-[10px] text-slate-500 uppercase tracking-widest block mb-1">Your Student ID</span>
              <strong className="text-3xl font-extrabold text-blue-400 tracking-wider">{successId}</strong>
            </div>

            <p className="text-[10px] text-slate-500">
              Please copy your Student ID. You will use this ID along with your password to access the Student Portal and check your fee status.
            </p>

            <button
              onClick={() => setShowModal(false)}
              className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-md transition-colors cursor-pointer"
            >
              Continue to Portal
            </button>
          </div>
        </div>
      )}

    </div>
  )
}