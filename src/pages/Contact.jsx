import React, { useState } from 'react'
import { supabase } from '../lib/supabase'
import { Mail, Phone, MapPin, Send, CheckCircle } from 'lucide-react'
import { ToastContainer, toast } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'

export default function Contact() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    topic: 'Admissions',
    message: ''
  })
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    // Toast warning instead of alert
if (!formData.name.trim() || !formData.email.trim() || !formData.message.trim()) {
  toast.warning('Please fill in all fields.')
  return
}

// Name minimum 3 characters
if (!formData.name.trim() || !formData.email.trim() || !formData.message.trim()) {
  toast.warning('Please fill in all fields.')
  return
}

// Name validation
if (/[^A-Za-z\s]/.test(formData.name)) {
  toast.warning('Numbers and special characters are not allowed in the name.')
  return
}

if (formData.name.trim().length < 3) {
  toast.warning('Name must contain at least 3 characters.')
  return
}

// Email validation
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

if (!emailRegex.test(formData.email.trim())) {
  toast.warning('Please enter a valid email address.')
  return
}

// Inquiry description validation
if (formData.message.trim().length < 10) {
  toast.warning('Inquiry description must contain at least 10 characters.')
  return
}
if (!emailRegex.test(formData.email.trim())) {
  toast.warning('Please enter a valid email address.')
  return
}
// Inquiry description minimum 10 characters
if (formData.message.trim().length < 10) {
  toast.warning('Inquiry description must contain at least 10 characters.')
  return
}
    setSubmitting(true)
    const toastId = toast.loading('Dispatching Query...')

    try {
      const payload = {
        name: formData.name,
        email_id: formData.email, 
        message: `[Topic: ${formData.topic}] ${formData.message}`
      }

      const { error } = await supabase
        .from('student_contact')
        .insert([payload])

      if (error) throw error

      // Toast success update
      toast.update(toastId, { render: 'Message Dispatched Successfully!', type: 'success', isLoading: false, autoClose: 3000 })
      
      setSuccess(true)
      setFormData({ name: '', email: '', topic: 'Admissions', message: '' })

    } catch (err) {
      console.error("Supabase Error:", err)
      // Toast error update instead of alert
      toast.update(toastId, { render: `Failed to send inquiry: ${err.message}`, type: 'error', isLoading: false, autoClose: 5000 })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="max-w-5xl mx-auto space-y-16 py-6">
      
      {/* Toast Notification Container */}
      <ToastContainer theme="dark" position="top-right" />

      {/* Title */}
      <div className="text-center space-y-3">
        <span className="text-blue-500 text-xs font-semibold uppercase tracking-wider">Get in Touch</span>
        <h1 className="text-3xl md:text-5xl font-extrabold text-white">Contact Our Team</h1>
        <p className="text-slate-400 text-xs max-w-xl mx-auto leading-relaxed">
          Have queries about admissions, fee structures, courses, or events? Fill in the form or reach us directly.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Side: Contact Cards */}
        <div className="lg:col-span-1 space-y-4">
          <div className="p-6 bg-slate-900/60 border border-slate-900 rounded-2xl space-y-4">
            <h3 className="font-bold text-white text-sm">BITS Pilani Support</h3>
            <p className="text-slate-400 text-xs leading-relaxed">
              Our academic assistance cell is open Monday to Friday, 9:00 AM to 5:00 PM.
            </p>

            <div className="space-y-4 pt-4 border-t border-slate-900 text-xs">
              <div className="flex items-start space-x-3">
                <Mail className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-slate-350 block">Email Support</span>
                  <span className="text-slate-400">info@bitspilaniuniversity.edu</span>
                </div>
              </div>

              <div className="flex items-start space-x-3">
                <Phone className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-slate-350 block">Phone Support</span>
                  <span className="text-slate-400">+91 98765 43210</span>
                </div>
              </div>

              <div className="flex items-start space-x-3">
                <MapPin className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold text-slate-350 block">Hyderabad Campus</span>
                  <span className="text-slate-400">Jawahar Nagar, Shameerpet, Hyderabad, Telangana, India</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side: Form */}
        <div className="lg:col-span-2">
          {success ? (
            <div className="p-8 bg-emerald-500/10 border border-emerald-500/20 rounded-3xl text-center space-y-4 animate-in fade-in duration-300">
              <CheckCircle className="w-10 h-10 text-emerald-400 mx-auto" />
              <h3 className="text-xl font-bold text-white">Message Dispatched Successfully!</h3>
              <p className="text-slate-450 text-xs max-w-sm mx-auto leading-relaxed">
                Thank you for reaching out. A representative from the BITS Pilani Administrative desk will verify your query and email you shortly.
              </p>
              <button
                onClick={() => setSuccess(false)}
                className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-slate-300 rounded-xl text-xs font-semibold border border-slate-850 cursor-pointer"
              >
                Send Another Message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="bg-slate-900/40 border border-slate-900 rounded-3xl p-6 md:p-8 space-y-5 backdrop-blur-sm">
              <h3 className="font-bold text-white text-base">Send Inquiry Message</h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-400">Your Name</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
                    className="w-full text-xs bg-slate-950 border border-slate-805 focus:border-blue-500 rounded-xl px-4 py-3 focus:outline-none text-slate-100"
                  />
{formData.name.length > 0 && /[^A-Za-z\s]/.test(formData.name) ? (
  <p className="text-red-400 text-xs mt-1">
    Numbers and special characters are not allowed.
  </p>
) : formData.name.length > 0 && formData.name.trim().length < 3 ? (
  <p className="text-red-400 text-xs mt-1">
    Name must contain at least 3 characters.
  </p>
) : null}
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-400">Email Address</label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData((prev) => ({ ...prev, email: e.target.value }))}
                    className="w-full text-xs bg-slate-950 border border-slate-805 focus:border-blue-500 rounded-xl px-4 py-3 focus:outline-none text-slate-100"
                  />
                  {formData.email.length > 0 &&
  !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(formData.email.trim()) && (
    <p className="text-red-400 text-xs mt-1">
      Please enter a valid email address.
    </p>
  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-400">Select Query Subject</label>
                <select
                  value={formData.topic}
                  onChange={(e) => setFormData((prev) => ({ ...prev, topic: e.target.value }))}
                  className="w-full text-xs bg-slate-950 border border-slate-805 focus:border-blue-500 rounded-xl px-4 py-3 focus:outline-none text-slate-300"
                >
                  <option value="Admissions">Admissions & Registration</option>
                  <option value="Fees">Fees & Transactions</option>
                  <option value="Courses">Academic Programs</option>
                  <option value="Placements">Placements & Recruitments</option>
                  <option value="Exams">Exams & Calendars</option>
                  <option value="Scholarships">Scholarships & Aid</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-400">Inquiry Description</label>
                <textarea
                  required
                  rows="4"
                  placeholder="Describe your query in detail..."
                  value={formData.message}
                  onChange={(e) => setFormData((prev) => ({ ...prev, message: e.target.value }))}
                  className="w-full text-xs bg-slate-950 border border-slate-805 focus:border-blue-500 rounded-xl px-4 py-3 focus:outline-none text-slate-100 leading-relaxed resize-none"
                />
                {formData.message.length > 0 && formData.message.trim().length < 10 && (
  <p className="text-red-400 text-xs mt-1">
    Inquiry description must contain at least 10 characters.
  </p>
)}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white font-bold text-xs shadow-lg shadow-indigo-500/20 hover:shadow-indigo-500/30 transition-all disabled:opacity-50 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                {submitting ? 'Dispatching Query...' : 'Send Inquiry Message'}
              </button>
            </form>
          )}
        </div>

      </div>

    </div>
  )
}