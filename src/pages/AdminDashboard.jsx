import React, { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { Users, CreditCard, Landmark, BookOpen, Plus, FileSpreadsheet, Trash2, Edit, Save, X, Search, Filter, RefreshCw } from 'lucide-react'

export default function AdminDashboard() {
  const [students, setStudents] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchName, setSearchName] = useState('')
  const [filterCourse, setFilterCourse] = useState('')
  const [filterGender, setFilterGender] = useState('')
  const [filterStatus, setFilterStatus] = useState('')

  // Editing Row State
  const [editingId, setEditingId] = useState(null)
  const [editForm, setEditForm] = useState({ name: '', email: '', phone: '', gender: '', course: '', dob: '' })

  // Modal State
  const [showAddModal, setShowAddModal] = useState(false)
  const [newStudent, setNewStudent] = useState({
    studentId: '',
    name: '',
    email: '',
    phone: '',
    gender: 'male',
    dob: '',
    course: 'bca',
    fees: 50000,
    paid: 0,
    password: 'Password@123'
  })

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    setLoading(true)
    try {
      const { data: studentList, error: studentError } = await supabase.from('student_list1').select('*')
      const { data: feeList, error: feeError } = await supabase.from('fees_table').select('*')

      if (studentError) throw studentError
      if (feeError) throw feeError

      const feeMap = {}
      feeList.forEach(fee => {
        feeMap[String(fee.student_id)] = fee
      })

      const combined = studentList.map(s => {
        const f = feeMap[String(s.student_id)] || {}
        
        // FIXED: Using ?? (Nullish Coalescing) instead of || so 0 is not treated as falsy
        const total = Number(f.fees ?? s.fees ?? 0)
        const paid = Number(f.paid_fee ?? 0)
        const pending = Number(f.pending_fee ?? total)
        
        let status = 'Pending'
        if (total > 0 && pending <= 0) status = 'Paid'
        else if (paid > 0 && pending > 0) status = 'Partial Paid'

        return {
          ...s,
          fees: total,
          paid_fee: paid,
          pending_fee: pending,
          status,
          age: calculateAge(s.dob)
        }
      })

      setStudents(combined)

    } catch (err) {
      console.error('Error loading admin dashboard details:', err)
    } finally {
      setLoading(false)
    }
  }

  const calculateAge = (dob) => {
    if (!dob) return ''
    const birthDate = new Date(dob)
    if (isNaN(birthDate.getTime())) return ''
    const today = new Date()
    let age = today.getFullYear() - birthDate.getFullYear()
    const m = today.getMonth() - birthDate.getMonth()
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
      age--
    }
    return age
  }

  // Row operations
  const startEdit = (student) => {
    setEditingId(student.student_id)
    setEditForm({
      name: student.name || '',
      email: student.email || '',
      phone: student.phone || '',
      gender: student.gender || 'male',
      course: student.course || 'bca',
      dob: student.dob || ''
    })
  }

  const saveEdit = async (studentId) => {
    try {
      const { error } = await supabase
        .from('student_list1')
        .update({
          name: editForm.name,
          email: editForm.email,
          phone: editForm.phone,
          gender: editForm.gender,
          course: editForm.course,
          dob: editForm.dob
        })
        .eq('student_id', studentId)

      if (error) throw error

      setEditingId(null)
      loadData()
      alert('Record updated successfully.')

    } catch (err) {
      console.error(err)
      alert('Failed to save edit: ' + err.message)
    }
  }

  const deleteStudent = async (studentId) => {
    if (!window.confirm(`Are you sure you want to delete student ID ${studentId}?`)) return

    try {
      // Delete fees row
      await supabase.from('fees_table').delete().eq('student_id', studentId)
      // Delete student row
      const { error } = await supabase.from('student_list1').delete().eq('student_id', studentId)
      
      if (error) throw error
      loadData()
      alert('Student record deleted.')

    } catch (err) {
      console.error(err)
      alert('Deletion failed: ' + err.message)
    }
  }

  // Adding Student from admin panel
  const handleAddStudent = async (e) => {
    e.preventDefault()
    if (!newStudent.studentId || !newStudent.name || !newStudent.email || !newStudent.phone) {
      alert('ID, Name, Email, and Phone are required.')
      return
    }

    try {
      const pending = Number(newStudent.fees) - Number(newStudent.paid)
      
      // Insert student
      const { error: sError } = await supabase.from('student_list1').insert([{
        student_id: newStudent.studentId,
        name: newStudent.name,
        email: newStudent.email,
        phone: newStudent.phone,
        gender: newStudent.gender,
        dob: newStudent.dob,
        course: newStudent.course,
        password: newStudent.password,
        fees: Number(newStudent.fees)
      }])

      if (sError) throw sError

      // Insert fees setup
      const { error: fError } = await supabase.from('fees_table').insert([{
        student_id: newStudent.studentId,
        course: newStudent.course,
        fees: Number(newStudent.fees),
        paid_fee: Number(newStudent.paid),
        pending_fee: pending,
        name: newStudent.name
      }])

      if (fError) throw fError

      setShowAddModal(false)
      setNewStudent({
        studentId: '',
        name: '',
        email: '',
        phone: '',
        gender: 'male',
        dob: '',
        course: 'bca',
        fees: 50000,
        paid: 0,
        password: 'Password@123'
      })
      loadData()
      alert('Student added successfully!')

    } catch (err) {
      console.error(err)
      alert('Failed to insert student: ' + err.message)
    }
  }

  // FIXED: Safer filtering logic preventing fatal errors when values are null
// FIXED: Highly robust filtering that handles spaces and casing variations in the database
  const filtered = students.filter(s => {
    const search = searchName.trim().toLowerCase()
    
    // 1. Search Match
    const nameMatch = !search || 
      (s.name && s.name.toLowerCase().includes(search)) || 
      (s.student_id && s.student_id.toString().toLowerCase().includes(search));
      
    // 2. Course Match (Strips all spaces to ensure "BSc IT" matches "bscit")
    const normalizedDbCourse = s.course ? s.course.replace(/\s+/g, '').toLowerCase() : '';
    const normalizedFilterCourse = filterCourse ? filterCourse.replace(/\s+/g, '').toLowerCase() : '';
    const courseMatch = !filterCourse || normalizedDbCourse === normalizedFilterCourse;
      
    // 3. Gender Match
    const genderMatch = !filterGender || 
      (s.gender && s.gender.toLowerCase() === filterGender.toLowerCase());
      
    // 4. Status Match
    const statusMatch = !filterStatus || 
      (s.status && s.status.toLowerCase() === filterStatus.toLowerCase());

    return nameMatch && courseMatch && genderMatch && statusMatch;
  })

  // Calculations for KPI Cards
  const totalRevenue = students.reduce((sum, s) => sum + Number(s.paid_fee ?? 0), 0)
  const pendingRevenue = students.reduce((sum, s) => sum + Number(s.pending_fee ?? 0), 0)

  // Chart 1: Course Counts
  const courseCounts = students.reduce((acc, curr) => {
    const courseKey = curr.course ? curr.course.toUpperCase() : 'BCA'
    acc[courseKey] = (acc[courseKey] || 0) + 1
    return acc
  }, {})

  const courseChartData = Object.entries(courseCounts).map(([name, value]) => ({ name, value }))
  const PIE_COLORS = ['#3b82f6', '#06b6d4', '#8b5cf6', '#ec4899']

  // Chart 2: Paid vs Pending fees by course
  const courseFeesSum = students.reduce((acc, curr) => {
    const c = curr.course ? curr.course.toUpperCase() : 'BCA'
    if (!acc[c]) acc[c] = { course: c, Paid: 0, Pending: 0 }
    acc[c].Paid += Number(curr.paid_fee ?? 0)
    acc[c].Pending += Number(curr.pending_fee ?? 0)
    return acc
  }, {})
  const feesChartData = Object.values(courseFeesSum)

  // Export CSV Helper
  const exportToCSV = () => {
    const headers = 'Student ID,Name,Email,Phone,Gender,Course,Paid Fee,Pending Fee,Status\n'
    const rows = filtered.map(s => 
      `"${s.student_id}","${s.name}","${s.email}","${s.phone}","${s.gender}","${s.course}","${s.paid_fee}","${s.pending_fee}","${s.status}"`
    ).join('\n')

    const blob = new Blob([headers + rows], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'students_export.csv'
    link.click()
  }

  return (
    <div className="space-y-8 pb-12 animate-in fade-in duration-300">
      
      {/* Title Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-900 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Student Registration Database</h1>
          <p className="text-xs text-slate-400">View registered students, update information, and analyze collections.</p>
        </div>
        
        <div className="flex gap-2">
          <button
            onClick={loadData}
            className="p-2.5 bg-slate-900 hover:bg-slate-850 rounded-xl text-slate-350 hover:text-white border border-slate-800 transition-colors cursor-pointer"
            title="Refresh database"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            onClick={exportToCSV}
            className="px-4 py-2.5 bg-slate-900 border border-slate-800 hover:bg-slate-850 text-slate-350 hover:text-white rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-500" /> Export CSV
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:brightness-110 text-white rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add Student
          </button>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
        
        <div className="bg-slate-900 border border-slate-850 rounded-2xl p-5 flex items-center space-x-4">
          <div className="p-3.5 bg-blue-500/10 text-blue-400 border border-blue-500/20 rounded-xl shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider block">Registrations</span>
            <strong className="text-xl font-extrabold text-white">{students.length}</strong>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-850 rounded-2xl p-5 flex items-center space-x-4">
          <div className="p-3.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-xl shrink-0">
            <CreditCard className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider block">Collected Fees</span>
            <strong className="text-xl font-extrabold text-white">₹{totalRevenue.toLocaleString('en-IN')}</strong>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-850 rounded-2xl p-5 flex items-center space-x-4">
          <div className="p-3.5 bg-amber-500/10 text-amber-400 border border-amber-500/20 rounded-xl shrink-0">
            <Landmark className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider block">Pending Fees</span>
            <strong className="text-xl font-extrabold text-white">₹{pendingRevenue.toLocaleString('en-IN')}</strong>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-850 rounded-2xl p-5 flex items-center space-x-4">
          <div className="p-3.5 bg-purple-500/10 text-purple-400 border border-purple-500/20 rounded-xl shrink-0">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider block">Active Courses</span>
            <strong className="text-xl font-extrabold text-white">4 Programs</strong>
          </div>
        </div>

      </div>

      {/* Graph Analytics Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Graph 1: Course Enrollment Distribution */}
        <div className="bg-slate-900 border border-slate-850 p-6 rounded-2xl space-y-4">
          <h3 className="text-sm font-bold text-white tracking-wide">Program Enrollment Share</h3>
          <div className="h-64">
            {students.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={courseChartData}
                    cx="50%"
                    cy="45%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {courseChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', fontSize: 11 }} />
                  <Legend verticalAlign="bottom" height={36} iconSize={10} wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-500">No chart data.</div>
            )}
          </div>
        </div>

        {/* Graph 2: Paid vs Pending collections by course */}
        <div className="bg-slate-900 border border-slate-850 p-6 rounded-2xl space-y-4">
          <h3 className="text-sm font-bold text-white tracking-wide">Tuition Collections by Program</h3>
          <div className="h-64">
            {students.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={feesChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="course" stroke="#94a3b8" fontSize={10} />
                  <YAxis stroke="#94a3b8" fontSize={10} />
                  <Tooltip 
                    cursor={{ fill: 'transparent' }} 
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', fontSize: 11 }} 
                  />
                  <Legend iconSize={10} wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="Paid" stackId="a" fill="#10b981" />
                  <Bar dataKey="Pending" stackId="a" fill="#f59e0b" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-500">No chart data.</div>
            )}
          </div>
        </div>
      </div>

      {/* Query Filters */}
      <div className="bg-slate-900 border border-slate-850 p-5 rounded-2xl grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 items-center">
        
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input
            type="text"
            placeholder="Search student or ID..."
            value={searchName}
            onChange={(e) => setSearchName(e.target.value)}
            className="w-full text-xs bg-slate-950 border border-slate-800 focus:border-emerald-500 pl-9 pr-3 py-2.5 focus:outline-none rounded-xl text-slate-100"
          />
        </div>

        <select
          value={filterCourse}
          onChange={(e) => setFilterCourse(e.target.value)}
          className="text-xs bg-slate-950 border border-slate-800 focus:border-emerald-500 py-2.5 px-3 rounded-xl text-slate-300 focus:outline-none"
        >
          <option value="">All Programs</option>
          <option value="bca">BCA</option>
          <option value="bscit">BSc IT</option>
          <option value="bscca&it">BSc CA & IT</option>
          <option value="ai&ml">AI & ML</option>
        </select>

        <select
          value={filterGender}
          onChange={(e) => setFilterGender(e.target.value)}
          className="text-xs bg-slate-950 border border-slate-800 focus:border-emerald-500 py-2.5 px-3 rounded-xl text-slate-300 focus:outline-none"
        >
          <option value="">All Genders</option>
          <option value="male">Male</option>
          <option value="female">Female</option>
        </select>

        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="text-xs bg-slate-950 border border-slate-800 focus:border-emerald-500 py-2.5 px-3 rounded-xl text-slate-300 focus:outline-none"
        >
          <option value="">All Fee Statuses</option>
          <option value="Paid">Paid</option>
          <option value="Pending">Pending</option>
          <option value="Partial Paid">Partial Paid</option>
        </select>

      </div>

      {/* Database Student List Table */}
      <div className="bg-slate-900 border border-slate-850 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-950/70 border-b border-slate-850 text-slate-400 font-semibold">
                <th className="p-4">ID</th>
                <th className="p-4">Name</th>
                <th className="p-4">Phone</th>
                <th className="p-4">Email</th>
                <th className="p-4">Gender</th>
                <th className="p-4">Course</th>
                <th className="p-4">DOB</th>
                <th className="p-4">Course Fee</th>
                <th className="p-4">Collected</th>
                <th className="p-4">Pending</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-850 text-slate-200">
              {loading ? (
                <tr>
                  <td colSpan="12" className="p-8 text-center text-slate-500 font-medium">Querying production database tables...</td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan="12" className="p-8 text-center text-slate-500 font-medium">No matching student records found.</td>
                </tr>
              ) : (
                filtered.map((s) => {
                  const isEditing = editingId === s.student_id
                  return (
                    <tr key={s.student_id} className="hover:bg-slate-950/40 transition-colors">
                      <td className="p-4 font-mono font-semibold text-slate-400">{s.student_id}</td>
                      <td className="p-4 font-semibold text-white">
                        {isEditing ? (
                          <input
                            type="text"
                            value={editForm.name}
                            onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                            className="bg-slate-950 border border-slate-800 rounded px-2 py-1 text-xs text-white max-w-[120px]"
                          />
                        ) : (
                          s.name
                        )}
                      </td>
                      <td className="p-4">
                        {isEditing ? (
                          <input
                            type="text"
                            value={editForm.phone}
                            onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                            className="bg-slate-950 border border-slate-800 rounded px-2 py-1 text-xs text-white max-w-[100px]"
                          />
                        ) : (
                          s.phone
                        )}
                      </td>
                      <td className="p-4">
                        {isEditing ? (
                          <input
                            type="email"
                            value={editForm.email}
                            onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                            className="bg-slate-950 border border-slate-800 rounded px-2 py-1 text-xs text-white max-w-[120px]"
                          />
                        ) : (
                          s.email
                        )}
                      </td>
                      <td className="p-4 uppercase">
                        {isEditing ? (
                          <select
                            value={editForm.gender}
                            onChange={(e) => setEditForm({ ...editForm, gender: e.target.value })}
                            className="bg-slate-950 border border-slate-800 rounded px-1.5 py-1 text-xs text-white"
                          >
                            <option value="male">Male</option>
                            <option value="female">Female</option>
                          </select>
                        ) : (
                          s.gender || 'male'
                        )}
                      </td>
                      <td className="p-4 uppercase font-bold text-slate-300">
                        {isEditing ? (
                          <select
                            value={editForm.course}
                            onChange={(e) => setEditForm({ ...editForm, course: e.target.value })}
                            className="bg-slate-950 border border-slate-800 rounded px-1.5 py-1 text-xs text-white"
                          >
                            <option value="bca">BCA</option>
                            <option value="bscit">BSc IT</option>
                            <option value="bscca&it">BSc CA & IT</option>
                            <option value="ai&ml">AI & ML</option>
                          </select>
                        ) : (
                          s.course
                        )}
                      </td>
                      <td className="p-4 font-medium">
                        {isEditing ? (
                          <input
                            type="date"
                            value={editForm.dob}
                            onChange={(e) => setEditForm({ ...editForm, dob: e.target.value })}
                            className="bg-slate-950 border border-slate-800 rounded px-2 py-1 text-xs text-white"
                          />
                        ) : (
                          s.dob || '--'
                        )}
                      </td>
                      <td className="p-4">₹{s.fees?.toLocaleString('en-IN')}</td>
                      <td className="p-4 text-emerald-400 font-semibold">₹{s.paid_fee?.toLocaleString('en-IN')}</td>
                      <td className="p-4 text-amber-400 font-semibold">₹{s.pending_fee?.toLocaleString('en-IN')}</td>
                      <td className="p-4">
                        <span className={`px-2 py-0.5 rounded-[4px] text-[10px] font-bold ${
                          s.status === 'Paid' ? 'bg-emerald-500/10 text-emerald-400' : s.status === 'Partial Paid' ? 'bg-indigo-500/10 text-indigo-400' : 'bg-amber-500/10 text-amber-400'
                        }`}>
                          {s.status}
                        </span>
                      </td>
                      <td className="p-4 text-right">
                        {isEditing ? (
                          <div className="flex justify-end space-x-1.5">
                            <button
                              onClick={() => saveEdit(s.student_id)}
                              className="p-1 hover:bg-slate-850 rounded text-emerald-400 cursor-pointer"
                              title="Save Changes"
                            >
                              <Save className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setEditingId(null)}
                              className="p-1 hover:bg-slate-850 rounded text-slate-450 cursor-pointer"
                              title="Cancel"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex justify-end space-x-1.5">
                            <button
                              onClick={() => startEdit(s)}
                              className="p-1 hover:bg-slate-850 rounded text-blue-400 cursor-pointer"
                              title="Edit Record"
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => deleteStudent(s.student_id)}
                              className="p-1 hover:bg-slate-850 rounded text-rose-400 cursor-pointer"
                              title="Delete Record"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Student Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={() => setShowAddModal(false)}></div>
          <form onSubmit={handleAddStudent} className="bg-slate-900 border border-slate-800 rounded-3xl p-6 md:p-8 max-w-lg w-full relative z-10 space-y-5 animate-in fade-in zoom-in-95 duration-200 text-slate-100 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-2.5 border-b border-slate-850">
              <h3 className="font-bold text-white text-base">Add New Student Profile</h3>
              <button type="button" onClick={() => setShowAddModal(false)} className="p-1 hover:bg-slate-800 rounded-lg text-slate-400 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] uppercase font-semibold text-slate-450">Student ID (Custom)</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 50"
                  value={newStudent.studentId}
                  onChange={(e) => setNewStudent({ ...newStudent, studentId: e.target.value })}
                  className="w-full text-xs bg-slate-950 border border-slate-805 rounded-xl px-3 py-2.5 focus:outline-none focus:border-emerald-500 text-slate-100"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] uppercase font-semibold text-slate-450">Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="Rahul Sharma"
                  value={newStudent.name}
                  onChange={(e) => setNewStudent({ ...newStudent, name: e.target.value })}
                  className="w-full text-xs bg-slate-950 border border-slate-805 rounded-xl px-3 py-2.5 focus:outline-none focus:border-emerald-500 text-slate-100"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] uppercase font-semibold text-slate-450">Email Address</label>
                <input
                  type="email"
                  required
                  placeholder="rahul@gmail.com"
                  value={newStudent.email}
                  onChange={(e) => setNewStudent({ ...newStudent, email: e.target.value })}
                  className="w-full text-xs bg-slate-950 border border-slate-805 rounded-xl px-3 py-2.5 focus:outline-none focus:border-emerald-500 text-slate-100"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] uppercase font-semibold text-slate-450">Phone Number</label>
                <input
                  type="text"
                  required
                  placeholder="9876543210"
                  value={newStudent.phone}
                  onChange={(e) => setNewStudent({ ...newStudent, phone: e.target.value })}
                  className="w-full text-xs bg-slate-950 border border-slate-805 rounded-xl px-3 py-2.5 focus:outline-none focus:border-emerald-500 text-slate-100"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] uppercase font-semibold text-slate-450">Date of Birth</label>
                <input
                  type="date"
                  required
                  value={newStudent.dob}
                  onChange={(e) => setNewStudent({ ...newStudent, dob: e.target.value })}
                  className="w-full text-xs bg-slate-950 border border-slate-805 rounded-xl px-3 py-2 focus:outline-none focus:border-emerald-500 text-slate-350"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] uppercase font-semibold text-slate-450">Password</label>
                <input
                  type="text"
                  required
                  value={newStudent.password}
                  onChange={(e) => setNewStudent({ ...newStudent, password: e.target.value })}
                  className="w-full text-xs bg-slate-950 border border-slate-805 rounded-xl px-3 py-2.5 focus:outline-none focus:border-emerald-500 text-slate-100"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] uppercase font-semibold text-slate-450">Gender</label>
                <select
                  value={newStudent.gender}
                  onChange={(e) => setNewStudent({ ...newStudent, gender: e.target.value })}
                  className="w-full text-xs bg-slate-950 border border-slate-805 rounded-xl px-3 py-2.5 focus:outline-none text-slate-300"
                >
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] uppercase font-semibold text-slate-450">Program Course</label>
                <select
                  value={newStudent.course}
                  onChange={(e) => setNewStudent({ ...newStudent, course: e.target.value })}
                  className="w-full text-xs bg-slate-950 border border-slate-805 rounded-xl px-3 py-2.5 focus:outline-none text-slate-300"
                >
                  <option value="bca">BCA</option>
                  <option value="bscit">BSc IT</option>
                  <option value="bscca&it">BSc CA & IT</option>
                  <option value="ai&ml">AI & ML</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] uppercase font-semibold text-slate-450">Tuition Fees (Expected)</label>
                <input
                  type="number"
                  required
                  value={newStudent.fees}
                  onChange={(e) => setNewStudent({ ...newStudent, fees: e.target.value })}
                  className="w-full text-xs bg-slate-950 border border-slate-805 rounded-xl px-3 py-2.5 focus:outline-none focus:border-emerald-500 text-slate-100"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] uppercase font-semibold text-slate-450">Tuition Fees Paid (Advance)</label>
                <input
                  type="number"
                  required
                  value={newStudent.paid}
                  onChange={(e) => setNewStudent({ ...newStudent, paid: e.target.value })}
                  className="w-full text-xs bg-slate-950 border border-slate-805 rounded-xl px-3 py-2.5 focus:outline-none focus:border-emerald-500 text-slate-100"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:brightness-110 text-white font-bold text-xs rounded-xl shadow-lg transition-all cursor-pointer"
            >
              Add Student to Database
            </button>
          </form>
        </div>
      )}

    </div>
  )
}