import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '../lib/supabase';
import { 
  Search, Mail, Phone, Filter, X, Plus, Edit2, Trash2, Save, ArrowUpDown, 
  GraduationCap, IndianRupee, FileText, UserPlus, BookOpen, Briefcase, 
  Bell, Settings, LogOut, Menu
} from 'lucide-react';

// Helper Functions
const calculateAge = (dob) => {
  if (!dob) return "-";
  const birthDate = new Date(dob);
  if (Number.isNaN(birthDate.getTime())) return "-";
  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const m = today.getMonth() - birthDate.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) age--;
  return age >= 0 ? age : "-";
};

const formatCurrency = (val) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(val || 0));
const formatDate = (date) => {
  if (!date) return "-";
  const d = new Date(date);
  return Number.isNaN(d.getTime()) ? "-" : new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).format(d);
};
const getFeeStatus = (fees, paid, pending) => {
  if (fees > 0 && pending === 0) return "Paid";
  if (paid === 0) return "Pending";
  if (paid > 0 && pending > 0) return "Partial Paid";
  return "Pending";
};

export default function AdminDashboard() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  
  // Filters & Sorting
  const [filters, setFilters] = useState({ search: '', email: '', phone: '', gender: '', course: '', status: '', date: '' });
  const [sortConfig, setSortConfig] = useState({ key: 'student_id', direction: 'asc' });

  // Inline Edit State
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({});

  // Add Student State
  const [newStudent, setNewStudent] = useState({
    student_id: '', name: '', email: '', phone: '', gender: 'Male', dob: '', course: 'BCA', fees: 0, paid_fee: 0, admitted_at: ''
  });

  // Fetch Data
  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [studentsRes, feesRes] = await Promise.all([
        supabase.from('student_list1').select('*'),
        supabase.from('fees_table').select('*')
      ]);

      if (studentsRes.error) throw studentsRes.error;

      const feeMap = {};
      (feesRes.data || []).forEach(f => { feeMap[String(f.student_id)] = f; });

      const mergedData = (studentsRes.data || []).map(student => {
        const feeInfo = feeMap[String(student.student_id)] || {};
        const fees = Number(feeInfo.fees || 0);
        const paid_fee = Number(feeInfo.paid_fee || 0);
        const pending_fee = Number(feeInfo.pending_fee || 0);
        
        return {
          ...student,
          fees, paid_fee, pending_fee,
          status: getFeeStatus(fees, paid_fee, pending_fee),
          age: calculateAge(student.dob)
        };
      });

      setStudents(mergedData);
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    window.location.href = "admin_login.html";
  };

  // Filter & Sort Logic
const filteredAndSortedStudents = useMemo(() => {
  // 1. Define the normalization helper inside the memo or component
  const normalize = (str) => String(str || "").toLowerCase().replace(/[^a-z0-9]/g, '');

  // 2. Filter Logic
  let result = students.filter(s => {
    const nameMatch = s.name?.toLowerCase().includes(filters.search.toLowerCase()) || String(s.student_id).toLowerCase().includes(filters.search.toLowerCase());
    const emailMatch = s.email?.toLowerCase().includes(filters.email.toLowerCase());
    const phoneMatch = String(s.phone || "").includes(filters.phone);
    const genderMatch = !filters.gender || s.gender?.toLowerCase() === filters.gender.toLowerCase();
    const courseMatch = !filters.course || normalize(s.course) === normalize(filters.course); // Using normalize
    const statusMatch = !filters.status || s.status?.toLowerCase() === filters.status.toLowerCase();
    const dateMatch = !filters.date || (s.admitted_at && s.admitted_at.startsWith(filters.date));

    return nameMatch && emailMatch && phoneMatch && genderMatch && courseMatch && statusMatch && dateMatch;
  });

  // 3. Sort Logic
  result.sort((a, b) => {
    let aVal = a[sortConfig.key];
    let bVal = b[sortConfig.key];
    
    if (['fees', 'paid_fee', 'pending_fee', 'age'].includes(sortConfig.key)) {
      aVal = Number(aVal || 0); 
      bVal = Number(bVal || 0);
    } else {
      // Using normalize for consistent sorting
      aVal = normalize(aVal);
      bVal = normalize(bVal);
    }

    if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
    if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
    return 0;
  });

  return result;
}, [students, filters, sortConfig]); // Dependencies
  // Metrics

  const metrics = useMemo(() => {
    return {
      total: students.length,
      bca: students.filter(s => s.course?.toLowerCase() === 'bca').length,
      bscit: students.filter(s => s.course?.toLowerCase() === 'bsc it' || s.course?.toLowerCase() === 'bscit').length,
      bscca: students.filter(s => s.course?.toLowerCase() === 'bsc ca & it' || s.course?.toLowerCase() === 'bscca&it').length,
      aiml: students.filter(s => s.course?.toLowerCase() === 'ai & ml' || s.course?.toLowerCase() === 'ai&ml').length,
      revenue: students.reduce((sum, s) => sum + s.paid_fee, 0),
      pending: students.reduce((sum, s) => sum + s.pending_fee, 0)
    };
  }, [students]);

  // Actions
  const handleSort = (key) => {
    setSortConfig(prev => ({ key, direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc' }));
  };

  const handleFilterChange = (e) => {
    setFilters(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const resetFilters = () => setFilters({ search: '', email: '', phone: '', gender: '', course: '', status: '', date: '' });

  // Inline Edit
  const startEditing = (student) => { setEditingId(student.student_id); setEditForm({ ...student }); };
  const cancelEditing = () => { setEditingId(null); setEditForm({}); };
  const saveEdit = async () => {
    try {
      const pending_fee = Number(editForm.fees) - Number(editForm.paid_fee);
      await supabase.from('student_list1').update({
        name: editForm.name, email: editForm.email, phone: editForm.phone, gender: editForm.gender, dob: editForm.dob, course: editForm.course
      }).eq('student_id', editForm.student_id);
      await supabase.from('fees_table').upsert({
        student_id: editForm.student_id, fees: Number(editForm.fees), paid_fee: Number(editForm.paid_fee), pending_fee, name: editForm.name, course: editForm.course
      }, { onConflict: 'student_id' });
      setEditingId(null);
      fetchData();
    } catch (err) { alert('Failed to update student'); }
  };

  // Delete
  const deleteStudent = async (id) => {
    if (!window.confirm("Delete this student?")) return;
    try {
      await supabase.from('student_list1').delete().eq('student_id', id);
      await supabase.from('fees_table').delete().eq('student_id', id);
      fetchData();
    } catch (err) { alert('Failed to delete'); }
  };

  // Add Student
  const handleAddStudent = async (e) => {
    e.preventDefault();
    try {
      const pendingFee = Number(newStudent.fees) - Number(newStudent.paid_fee);
      await supabase.from('student_list1').insert([{
        student_id: newStudent.student_id, name: newStudent.name, email: newStudent.email, phone: newStudent.phone, 
        gender: newStudent.gender, dob: newStudent.dob, course: newStudent.course, admitted_at: newStudent.admitted_at || new Date().toISOString()
      }]);
      await supabase.from('fees_table').insert([{
        student_id: newStudent.student_id, fees: Number(newStudent.fees), paid_fee: Number(newStudent.paid_fee), pending_fee: pendingFee, name: newStudent.name, course: newStudent.course
      }]);
      setIsModalOpen(false);
      setNewStudent({ student_id: '', name: '', email: '', phone: '', gender: 'Male', dob: '', course: 'BCA', fees: 0, paid_fee: 0, admitted_at: '' });
      fetchData();
    } catch (err) { alert('Failed to add student.'); }
  };

  return (
    <div className="min-h-screen bg-[#0a0f18] text-slate-300 font-sans relative overflow-hidden">
      {/* Main Content */}
      <main className="relative z-10  px-4 sm:px-6 pb-12 max-w-[1600px] mx-auto min-h-screen overflow-y-auto">
        
        {/* Hero Section */}
        <section className="mb-8 p-6 lg:p-10 rounded-[2rem] bg-white/5 backdrop-blur-md border border-white/10 relative overflow-hidden flex flex-col lg:flex-row justify-between lg:items-end gap-6 shadow-2xl">
          <div className="absolute top-0 right-0 p-8 opacity-5 pointer-events-none">
            <GraduationCap className="w-64 h-64 text-white" />
          </div>
          <div className="relative z-10 max-w-2xl space-y-3">
            <p className="text-xs font-bold text-cyan-400 uppercase tracking-widest">University ERP Command Center</p>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-white leading-tight">
              Premium administrative intelligence for academic & operations.
            </h2>
            <p className="text-sm text-slate-400 leading-relaxed max-w-xl">
              Real-time oversight across student records, fee collections, admissions growth, course engagement, placement performance, and institutional operations.
            </p>
          </div>
          <div className="relative z-10 flex flex-wrap gap-4">
            <div className="bg-black/40 border border-white/10 rounded-xl px-5 py-3 flex flex-col items-center justify-center backdrop-blur-sm grow sm:grow-0">
              <span className="text-[10px] text-slate-400 uppercase font-semibold">BCA</span>
              <strong className="text-xl font-bold text-white">{metrics.bca}</strong>
            </div>
            <div className="bg-black/40 border border-white/10 rounded-xl px-5 py-3 flex flex-col items-center justify-center backdrop-blur-sm grow sm:grow-0">
              <span className="text-[10px] text-slate-400 uppercase font-semibold">BSc IT</span>
              <strong className="text-xl font-bold text-white">{metrics.bscit}</strong>
            </div>
            <div className="bg-black/40 border border-white/10 rounded-xl px-5 py-3 flex flex-col items-center justify-center backdrop-blur-sm grow sm:grow-0">
              <span className="text-[10px] text-slate-400 uppercase font-semibold">BSc CA&IT</span>
              <strong className="text-xl font-bold text-white">{metrics.bscca}</strong>
            </div>
            <div className="bg-black/40 border border-white/10 rounded-xl px-5 py-3 flex flex-col items-center justify-center backdrop-blur-sm grow sm:grow-0">
              <span className="text-[10px] text-slate-400 uppercase font-semibold">AI & ML</span>
              <strong className="text-xl font-bold text-white">{metrics.aiml}</strong>
            </div>
          </div>
        </section>

        {/* 6 Stats Grid */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          {[
            { label: 'Total Students', value: metrics.total, sub: 'Across undergraduate programs', icon: GraduationCap, color: 'text-blue-400', bg: 'bg-blue-400/10', border: 'border-blue-400/20' },
            { label: 'Total Revenue', value: formatCurrency(metrics.revenue), sub: 'Academic & institutional fees', icon: IndianRupee, color: 'text-cyan-400', bg: 'bg-cyan-400/10', border: 'border-cyan-400/20' },
            { label: 'Pending Fees', value: formatCurrency(metrics.pending), sub: 'Outstanding dues this cycle', icon: FileText, color: 'text-violet-400', bg: 'bg-violet-400/10', border: 'border-violet-400/20' },
            { label: 'New Admissions', value: metrics.total, sub: 'Fresh enrollments processed', icon: UserPlus, color: 'text-emerald-400', bg: 'bg-emerald-400/10', border: 'border-emerald-400/20' },
            { label: 'Active Courses', value: '4', sub: 'Programs running this session', icon: BookOpen, color: 'text-orange-400', bg: 'bg-orange-400/10', border: 'border-orange-400/20' },
            { label: 'Placement Rate', value: '100%', sub: 'Campus placement performance', icon: Briefcase, color: 'text-pink-400', bg: 'bg-pink-400/10', border: 'border-pink-400/20' }
          ].map((stat, i) => (
            <article key={i} className={`p-6 rounded-3xl bg-white/5 backdrop-blur-md border ${stat.border} flex flex-col shadow-xl hover:bg-white/10 transition-colors`}>
              <div className="flex justify-between items-start mb-4">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${stat.bg} ${stat.color}`}>
                  <stat.icon className="w-6 h-6" />
                </div>
              </div>
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">{stat.label}</p>
              <h3 className="text-2xl font-extrabold text-white mt-1">{stat.value}</h3>
              <small className="text-[10px] text-slate-500 mt-2 block">{stat.sub}</small>
            </article>
          ))}
        </section>

        {/* Student Records Section */}
        <section className="bg-white/5 backdrop-blur-md border border-white/10 rounded-3xl overflow-hidden shadow-2xl flex flex-col">
          
          <div className="p-6 border-b border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-black/20">
            <div>
              <p className="text-[10px] font-bold text-cyan-400 uppercase tracking-widest">Student Records</p>
              <h3 className="text-lg font-bold text-white mt-1">Student Management Console</h3>
            </div>
            <button onClick={() => setIsModalOpen(true)} className="flex items-center justify-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl transition-colors shadow-lg shadow-blue-600/20">
              <Plus className="w-4 h-4" /> Add Student
            </button>
          </div>

          {/* Filters Panel */}
          <div className="p-5 border-b border-white/10 bg-black/40 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-8 gap-4">
            <div className="relative xl:col-span-2">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <input type="text" name="search" value={filters.search} onChange={handleFilterChange} placeholder="Search Name or ID" className="w-full text-xs bg-white/5 border border-white/10 rounded-lg pl-9 pr-3 py-2.5 text-white outline-none focus:border-cyan-500 placeholder-slate-500 transition-colors" />
            </div>
            <div className="relative xl:col-span-2">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <input type="text" name="email" value={filters.email} onChange={handleFilterChange} placeholder="Search Email" className="w-full text-xs bg-white/5 border border-white/10 rounded-lg pl-9 pr-3 py-2.5 text-white outline-none focus:border-cyan-500 placeholder-slate-500 transition-colors" />
            </div>
            <div className="relative">
              <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <input type="text" name="phone" value={filters.phone} onChange={handleFilterChange} placeholder="Phone" className="w-full text-xs bg-white/5 border border-white/10 rounded-lg pl-9 pr-3 py-2.5 text-white outline-none focus:border-cyan-500 placeholder-slate-500 transition-colors" />
            </div>
            <select name="gender" value={filters.gender} onChange={handleFilterChange} className="w-full text-xs bg-[#1a1f2b] border border-white/10 rounded-lg px-3 py-2.5 text-slate-300 outline-none focus:border-cyan-500 cursor-pointer">
              <option value="">All Genders</option><option value="Male">Male</option><option value="Female">Female</option>
            </select>
            <select name="status" value={filters.status} onChange={handleFilterChange} className="w-full text-xs bg-[#1a1f2b] border border-white/10 rounded-lg px-3 py-2.5 text-slate-300 outline-none focus:border-cyan-500 cursor-pointer">
              <option value="">Status</option><option value="Paid">Paid</option><option value="Partial Paid">Partial paid</option><option value="Pending">Pending</option>
            </select>
            <select name="course" value={filters.course} onChange={handleFilterChange} className="w-full text-xs bg-[#1a1f2b] border border-white/10 rounded-lg px-3 py-2.5 text-slate-300 outline-none focus:border-cyan-500 cursor-pointer">
              <option value="">All Courses</option>
              <option value="BCA">BCA</option>
              <option value="BSc IT">BSc IT</option>
              <option value="BSc CA & IT">BSc CA & IT</option>
              <option value="AI & ML">AI & ML</option>
            </select>
            <div className="xl:col-span-8 flex justify-between items-center pt-2">
              <span className="text-xs text-slate-400 font-medium">Showing {filteredAndSortedStudents.length} students</span>
              <button onClick={resetFilters} className="flex items-center gap-2 text-xs font-semibold text-slate-400 hover:text-white transition-colors">
                <Filter className="w-3.5 h-3.5" /> Reset Filters
              </button>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse whitespace-nowrap min-w-[1400px]">
              <thead>
                <tr className="bg-black/50 border-b border-white/10">
                  {[
                    { key: 'student_id', label: 'Student ID' }, { key: 'name', label: 'Name' }, { key: 'phone', label: 'Phone' },
                    { key: 'age', label: 'Age' }, { key: 'email', label: 'Email' }, { key: 'gender', label: 'Gender' }, 
                    { key: 'fees', label: 'Fees' }, { key: 'course', label: 'Course' }, { key: 'dob', label: 'DOB' },
                    { key: 'pending_fee', label: 'Pending fee' }, { key: 'paid_fee', label: 'Paid fee' }, 
                    { key: 'admitted_at', label: 'Admitted Date' }, { key: 'status', label: 'Status' }
                  ].map(col => (
                    <th key={col.key} onClick={() => handleSort(col.key)} className="p-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider cursor-pointer hover:bg-white/5 transition-colors group">
                      <div className="flex items-center gap-1.5">
                        {col.label}
                        <ArrowUpDown className={`w-3 h-3 ${sortConfig.key === col.key ? 'text-cyan-400' : 'text-slate-600 group-hover:text-slate-400'}`} />
                      </div>
                    </th>
                  ))}
                  <th className="p-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {loading ? (
                  <tr><td colSpan="14" className="p-8 text-center text-xs text-slate-500">Loading student records...</td></tr>
                ) : filteredAndSortedStudents.length === 0 ? (
                  <tr><td colSpan="14" className="p-8 text-center text-xs text-slate-500">No student records matched the current filters.</td></tr>
                ) : (
                  filteredAndSortedStudents.map(student => {
                    const isEditing = editingId === student.student_id;
                    return (
                      <tr key={student.student_id} className="hover:bg-white/5 transition-colors">
                        <td className="p-4 text-xs font-semibold text-slate-300">{student.student_id}</td>
                        
                        {isEditing ? (
                          <>
                            <td className="p-2"><input type="text" value={editForm.name} onChange={e => setEditForm({...editForm, name: e.target.value})} className="w-full text-xs bg-black/50 border border-white/20 rounded px-2 py-1.5 text-white outline-none focus:border-cyan-400" /></td>
                            <td className="p-2"><input type="text" value={editForm.phone} onChange={e => setEditForm({...editForm, phone: e.target.value})} className="w-full text-xs bg-black/50 border border-white/20 rounded px-2 py-1.5 text-white outline-none focus:border-cyan-400" /></td>
                            <td className="p-4 text-xs text-slate-400">{student.age}</td>
                            <td className="p-2"><input type="email" value={editForm.email} onChange={e => setEditForm({...editForm, email: e.target.value})} className="w-full text-xs bg-black/50 border border-white/20 rounded px-2 py-1.5 text-white outline-none focus:border-cyan-400" /></td>
                            <td className="p-2">
                              <select value={editForm.gender} onChange={e => setEditForm({...editForm, gender: e.target.value})} className="w-full text-xs bg-black/50 border border-white/20 rounded px-2 py-1.5 text-white outline-none focus:border-cyan-400">
                                <option value="Male">Male</option><option value="Female">Female</option>
                              </select>
                            </td>
                            <td className="p-2"><input type="number" value={editForm.fees} onChange={e => setEditForm({...editForm, fees: e.target.value})} className="w-full text-xs bg-black/50 border border-white/20 rounded px-2 py-1.5 text-white outline-none focus:border-cyan-400" /></td>
                            <td className="p-2">
                              <select value={editForm.course} onChange={e => setEditForm({...editForm, course: e.target.value})} className="w-full text-xs bg-black/50 border border-white/20 rounded px-2 py-1.5 text-white outline-none focus:border-cyan-400">
                                <option value="BCA">BCA</option>
                                <option value="BSc IT">BSc IT</option>
                                <option value="BSc CA & IT">BSc CA & IT</option>
                                <option value="AI & ML">AI & ML</option>
                              </select>
                            </td>
                            <td className="p-2"><input type="date" value={editForm.dob} onChange={e => setEditForm({...editForm, dob: e.target.value})} className="w-full text-xs bg-black/50 border border-white/20 rounded px-2 py-1.5 text-white outline-none focus:border-cyan-400" /></td>
                            <td className="p-4 text-xs font-medium text-violet-400">{formatCurrency(editForm.fees - editForm.paid_fee)}</td>
                            <td className="p-2"><input type="number" value={editForm.paid_fee} onChange={e => setEditForm({...editForm, paid_fee: e.target.value})} className="w-full text-xs bg-black/50 border border-white/20 rounded px-2 py-1.5 text-white outline-none focus:border-cyan-400" /></td>
                            <td className="p-4 text-xs text-slate-400">{formatDate(student.admitted_at)}</td>
                            <td className="p-4"><span className="px-2 py-1 rounded text-[10px] font-bold bg-white/10 text-slate-300">Editing</span></td>
                          </>
                        ) : (
                          <>
                            <td className="p-4 text-xs font-bold text-white">{student.name}</td>
                            <td className="p-4 text-xs text-slate-300">{student.phone}</td>
                            <td className="p-4 text-xs text-slate-400">{student.age}</td>
                            <td className="p-4 text-xs text-slate-400">{student.email}</td>
                            <td className="p-4 text-xs text-slate-300">{student.gender}</td>
                            <td className="p-4 text-xs font-bold text-white">{formatCurrency(student.fees)}</td>
                            <td className="p-4 text-xs font-semibold text-cyan-400">{student.course}</td>
                            <td className="p-4 text-xs text-slate-400">{formatDate(student.dob)}</td>
                            <td className="p-4 text-xs font-bold text-violet-400">{formatCurrency(student.pending_fee)}</td>
                            <td className="p-4 text-xs font-bold text-emerald-400">{formatCurrency(student.paid_fee)}</td>
                            <td className="p-4 text-xs text-slate-400">{formatDate(student.admitted_at)}</td>
                            <td className="p-4">
                              <span className={`px-2.5 py-1 rounded-md text-[10px] font-bold border ${
                                student.status === 'Paid' ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' :
                                student.status === 'Pending' ? 'bg-rose-500/10 border-rose-500/30 text-rose-400' :
                                'bg-orange-500/10 border-orange-500/30 text-orange-400'
                              }`}>{student.status}</span>
                            </td>
                          </>
                        )}
                        
                        <td className="p-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            {isEditing ? (
                              <>
                                <button onClick={saveEdit} className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500 hover:text-white transition-colors"><Save className="w-4 h-4" /></button>
                                <button onClick={cancelEditing} className="p-1.5 rounded-lg bg-white/10 text-slate-300 hover:bg-white/20 transition-colors"><X className="w-4 h-4" /></button>
                              </>
                            ) : (
                              <>
                                <button onClick={() => startEditing(student)} className="p-1.5 rounded-lg bg-white/5 text-slate-400 hover:bg-cyan-500 hover:text-white transition-colors border border-white/5"><Edit2 className="w-4 h-4" /></button>
                                <button onClick={() => deleteStudent(student.student_id)} className="p-1.5 rounded-lg bg-white/5 text-slate-400 hover:bg-rose-500 hover:text-white transition-colors border border-white/5"><Trash2 className="w-4 h-4" /></button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      {/* Add Student Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={() => setIsModalOpen(false)}></div>
          <div className="bg-[#0f141e] border border-white/10 rounded-[2rem] w-full max-w-3xl relative z-10 overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
            <div className="px-8 py-6 border-b border-white/10 flex justify-between items-center bg-white/5">
              <div>
                <p className="text-[10px] font-bold text-cyan-400 uppercase tracking-widest">Student Entry</p>
                <h3 className="text-xl font-extrabold text-white mt-1">Add New Student</h3>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="p-2 rounded-xl text-slate-400 hover:bg-white/10 hover:text-white transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-8 overflow-y-auto custom-scrollbar flex-1">
              <form id="addStudentForm" onSubmit={handleAddStudent} className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Student ID</label>
                  <input type="text" required value={newStudent.student_id} onChange={e => setNewStudent({...newStudent, student_id: e.target.value})} className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-cyan-500 outline-none transition-colors" />
                </div>
                <div className="space-y-2">
                  <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Full Name</label>
                  <input type="text" required value={newStudent.name} onChange={e => setNewStudent({...newStudent, name: e.target.value})} className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-cyan-500 outline-none transition-colors" />
                </div>
                <div className="space-y-2">
                  <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Email Address</label>
                  <input type="email" required value={newStudent.email} onChange={e => setNewStudent({...newStudent, email: e.target.value})} className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-cyan-500 outline-none transition-colors" />
                </div>
                <div className="space-y-2">
                  <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Phone Number</label>
                  <input type="tel" required value={newStudent.phone} onChange={e => setNewStudent({...newStudent, phone: e.target.value})} className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-cyan-500 outline-none transition-colors" />
                </div>
                <div className="space-y-2">
                  <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Gender</label>
                  <select required value={newStudent.gender} onChange={e => setNewStudent({...newStudent, gender: e.target.value})} className="w-full bg-[#1a1f2b] border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-cyan-500 outline-none transition-colors cursor-pointer">
                    <option value="Male">Male</option><option value="Female">Female</option><option value="Other">Other</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Date of Birth</label>
                  <input type="date" required value={newStudent.dob} onChange={e => setNewStudent({...newStudent, dob: e.target.value})} className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-sm text-slate-300 focus:border-cyan-500 outline-none transition-colors" />
                </div>
                <div className="space-y-2">
                  <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Course</label>
                  <select required value={newStudent.course} onChange={e => setNewStudent({...newStudent, course: e.target.value})} className="w-full bg-[#1a1f2b] border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-cyan-500 outline-none transition-colors cursor-pointer">
                    <option value="BCA">BCA</option>
                    <option value="BSc IT">BSc IT</option>
                    <option value="BSc CA & IT">BSc CA & IT</option>
                    <option value="AI & ML">AI & ML</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Admission Date</label>
                  <input type="date" required value={newStudent.admitted_at} onChange={e => setNewStudent({...newStudent, admitted_at: e.target.value})} className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-sm text-slate-300 focus:border-cyan-500 outline-none transition-colors" />
                </div>
                <div className="space-y-2 sm:col-span-2 pt-4 border-t border-white/10 mt-2">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-[11px] font-bold text-cyan-400 uppercase tracking-wider">Total Fees (₹)</label>
                      <input type="number" required value={newStudent.fees} onChange={e => setNewStudent({...newStudent, fees: e.target.value})} className="w-full bg-cyan-900/10 border border-cyan-500/30 rounded-xl px-4 py-3 text-sm text-white focus:border-cyan-500 outline-none transition-colors" />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider">Paid Fee (₹)</label>
                      <input type="number" required value={newStudent.paid_fee} onChange={e => setNewStudent({...newStudent, paid_fee: e.target.value})} className="w-full bg-emerald-900/10 border border-emerald-500/30 rounded-xl px-4 py-3 text-sm text-white focus:border-emerald-500 outline-none transition-colors" />
                    </div>
                  </div>
                </div>
              </form>
            </div>
            
            <div className="px-8 py-5 border-t border-white/10 flex justify-end gap-3 bg-white/5 shrink-0">
              <button type="button" onClick={() => setIsModalOpen(false)} className="px-6 py-3 rounded-xl text-xs font-bold text-slate-300 hover:bg-white/10 hover:text-white transition-colors">Cancel</button>
              <button type="submit" form="addStudentForm" className="px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-colors shadow-lg shadow-blue-500/30">Add Student Record</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}