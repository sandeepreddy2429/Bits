import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '../lib/supabase';
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import { 
  Home, Shield, Mail, UserPlus, Users, IndianRupee, BarChart3, LogOut, 
  Menu, RefreshCw, User, CalendarDays, GraduationCap, Wallet, FileText, Info
} from 'lucide-react';

const COURSES = ["BCA", "BSc IT", "BSc CA & IT", "AI & ML"];
const GENDERS = ["Male", "Female"];
const COLORS = {
  blue: '#3b82f6',
  green: '#10b981',
  orange: '#f97316',
  pink: '#ec4899'
};

// Helper Functions
const toNumber = (value) => {
  const num = Number(value);
  return Number.isFinite(num) ? num : 0;
};
const normalizeCourse = (course) => {
  const value = String(course || "").trim().toLowerCase();
  if (value === "bca") return "BCA";
  if (value === "bsc it") return "BSc IT";
  if (value === "bsc ca & it" || value === "bsc ca and it") return "BSc CA & IT";
  if (value.includes("ai") && value.includes("ml")) return "AI & ML";
  return String(course || "").trim();
};

const normalizeGender = (gender) => {
  const value = String(gender || "").trim().toLowerCase();
  if (value === "male" || value === "m") return "Male";
  if (value === "female" || value === "f") return "Female";
  return String(gender || "").trim();
};

const formatCurrency = (value) => {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  }).format(toNumber(value));
};

const compactCurrency = (value) => {
  const numericValue = toNumber(value);
  if (numericValue >= 10000000) return `₹${(numericValue / 10000000).toFixed(1)}Cr`;
  if (numericValue >= 100000) return `₹${(numericValue / 100000).toFixed(1)}L`;
  if (numericValue >= 1000) return `₹${(numericValue / 1000).toFixed(0)}K`;
  return `₹${numericValue}`;
};

export default function FeeAnalytics() {
  const [students, setStudents] = useState([]);
  const [fees, setFees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentTime, setCurrentTime] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Filters State
  const [courseFeeFilter, setCourseFeeFilter] = useState("All Courses");
  const [genderFeeFilter, setGenderFeeFilter] = useState("All");
  const [admissionCourseFilter, setAdmissionCourseFilter] = useState("All Courses");
  const [admissionGenderFilter, setAdmissionGenderFilter] = useState("All");
  const [admissionTimelineFilter, setAdmissionTimelineFilter] = useState("Last 7 Days");

  // Clock
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date().toLocaleString("en-IN", {
        day: "2-digit", month: "short", year: "numeric",
        hour: "2-digit", minute: "2-digit", hour12: true
      }));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Fetch Data
  useEffect(() => {
    fetchDashboardData();
  }, []);

  async function fetchDashboardData() {
    setLoading(true);
    setError('');
    try {
      const [studentsResult, feesResult] = await Promise.all([
        supabase.from("student_list1").select("student_id, name, gender, course, admitted_at"),
        supabase.from("fees_table").select("student_id, course, fees, paid_fee, pending_fee")
      ]);

      if (studentsResult.error) throw studentsResult.error;
      if (feesResult.error) throw feesResult.error;

      setStudents((studentsResult.data || []).map(s => ({
        ...s,
        gender: normalizeGender(s.gender),
        course: normalizeCourse(s.course)
      })));

      setFees((feesResult.data || []).map(f => ({
        ...f,
        course: normalizeCourse(f.course),
        fees: toNumber(f.fees),
        paid_fee: toNumber(f.paid_fee),
        pending_fee: toNumber(f.pending_fee)
      })));

    } catch (err) {
      console.error("Dashboard refresh failed:", err);
      setError("Unable to load analytics data. Please check your Supabase connection.");
    } finally {
      setLoading(false);
    }
  }

  const handleLogout = async (e) => {
    e.preventDefault();
    try {
      await supabase.auth.signOut();
      window.location.href = "admin_login.html";
    } catch (error) {
      console.warn("Logout error:", error);
    }
  };

  // --- MEMOIZED CALCULATIONS ---
  const totalStudents = students.length;
  const totalFee = fees.reduce((sum, row) => sum + row.fees, 0);
  const totalPaidFee = fees.reduce((sum, row) => sum + row.paid_fee, 0);
  const totalPendingFee = fees.reduce((sum, row) => sum + row.pending_fee, 0);

  const feePieData = [
    { name: 'Paid Fee', value: totalPaidFee, color: COLORS.green },
    { name: 'Outstanding Fee', value: totalPendingFee, color: COLORS.orange }
  ];

  const courseFeeData = useMemo(() => {
    const targetCourses = courseFeeFilter === "All Courses" ? COURSES : [courseFeeFilter];
    return targetCourses.map(course => {
      const rows = fees.filter(f => f.course === course);
      return {
        name: course,
        Paid: rows.reduce((s, r) => s + r.paid_fee, 0),
        Outstanding: rows.reduce((s, r) => s + r.pending_fee, 0)
      };
    });
  }, [fees, courseFeeFilter]);

  const genderFeeData = useMemo(() => {
    const studentMap = new Map(students.map(s => [String(s.student_id).trim(), s]));
    const targetGenders = genderFeeFilter === "All" ? GENDERS : [genderFeeFilter];
    
    return targetGenders.map(gender => {
      const rows = fees.filter(f => {
        const student = studentMap.get(String(f.student_id).trim());
        return student && student.gender === gender;
      });
      return {
        name: gender,
        Paid: rows.reduce((s, r) => s + r.paid_fee, 0),
        Outstanding: rows.reduce((s, r) => s + r.pending_fee, 0)
      };
    });
  }, [fees, students, genderFeeFilter]);

  const admissionPieData = useMemo(() => {
    return COURSES.map((course, i) => ({
      name: course,
      value: students.filter(s => s.course === course).length,
      color: [COLORS.blue, COLORS.green, COLORS.orange][i]
    }));
  }, [students]);

  const admissionBarData = useMemo(() => {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const todayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const yesterdayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
    
    const isWithinTimeline = (admittedAt) => {
      if (admissionTimelineFilter === "All Time") return true;
      if (!admittedAt) return false;
      const admittedDate = new Date(admittedAt);
      if (Number.isNaN(admittedDate.getTime())) return false;

      if (admissionTimelineFilter === "Today") return admittedDate >= todayStart && admittedDate < todayEnd;
      if (admissionTimelineFilter === "Yesterday") return admittedDate >= yesterdayStart && admittedDate < todayStart;
      
      const daysMap = { "Last 7 Days": 7, "Last 10 Days": 10, "Last 30 Days": 30 };
      const days = daysMap[admissionTimelineFilter] || 7;
      const rangeStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - days + 1);
      return admittedDate >= rangeStart && admittedDate < todayEnd;
    };

    const targetCourses = admissionCourseFilter === "All Courses" ? COURSES : [admissionCourseFilter];
    const filteredStudents = students.filter(s => isWithinTimeline(s.admitted_at));

    return targetCourses.map(course => {
      const rows = filteredStudents.filter(s => s.course === course);
      return {
        name: course,
        Male: rows.filter(s => s.gender === "Male").length,
        Female: rows.filter(s => s.gender === "Female").length,
      };
    });
  }, [students, admissionCourseFilter, admissionTimelineFilter]);

  // --- RENDER HELPERS ---
  const customCurrencyTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-slate-900 border border-slate-700 p-3 rounded-xl shadow-xl text-xs">
          <p className="font-bold text-white mb-2 pb-2 border-b border-slate-800">{label || payload[0].name}</p>
          {payload.map(entry => (
            <div key={entry.name} className="flex items-center gap-2 mt-1">
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }}></span>
              <span className="text-slate-300">{entry.name}:</span>
              <span className="text-white font-bold">{formatCurrency(entry.value)}</span>
            </div>
          ))}
        </div>
      );
    }
    return null;
  };

  const SidebarItem = ({ icon: Icon, text, active, onClick }) => (
    <a href="#" onClick={onClick} className={`flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-semibold transition-colors ${active ? 'bg-blue-600/10 text-blue-500' : 'text-slate-400 hover:text-white hover:bg-slate-800/50'}`}>
      <Icon className="w-4 h-4" />
      <span>{text}</span>
    </a>
  );

  return (
    <div className="flex h-screen bg-slate-950 text-slate-200 overflow-hidden font-sans">
      
      {/* Mobile Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/60 z-40 lg:hidden" onClick={() => setSidebarOpen(false)}></div>
      )}
 
   
      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        

        <section className="flex-1 overflow-y-auto p-4 lg:p-8 custom-scrollbar">
          <div className="max-w-7xl mx-auto space-y-8 pb-12">
            
            {/* Page Header */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-1">
                <h1 className="text-2xl lg:text-3xl font-extrabold text-white tracking-tight">Analytics Dashboard</h1>
                <p className="text-xs font-medium text-slate-400">Overview of admissions and fee statistics</p>
              </div>
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs font-semibold text-slate-300 shadow-sm">
                <CalendarDays className="w-4 h-4 text-blue-500" />
                {currentTime || 'Loading date...'}
              </div>
            </div>

            {error && (
              <div className="p-4 bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs rounded-xl flex items-center gap-2 font-medium">
                <Info className="w-4 h-4 shrink-0" /> {error}
              </div>
            )}

            {/* 1. Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
              {[
                { label: 'Total Students', value: totalStudents.toLocaleString('en-IN'), sub: 'All Registered Students', icon: GraduationCap, color: 'text-purple-500', bg: 'bg-purple-500/10' },
                { label: 'Total Fee', value: formatCurrency(totalFee), sub: 'All Courses', icon: IndianRupee, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
                { label: 'Total Fee Collected', value: formatCurrency(totalPaidFee), sub: 'All Courses', icon: Wallet, color: 'text-blue-500', bg: 'bg-blue-500/10' },
                { label: 'Outstanding Fee', value: formatCurrency(totalPendingFee), sub: 'All Courses', icon: FileText, color: 'text-orange-500', bg: 'bg-orange-500/10' }
              ].map((card, i) => (
                <div key={i} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex items-center gap-4 hover:border-slate-700 transition-colors shadow-sm">
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${card.bg} ${card.color}`}>
                    <card.icon className="w-6 h-6" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block truncate">{card.label}</span>
                    <h3 className="text-xl font-extrabold text-white mt-0.5 truncate">{card.value}</h3>
                    <p className="text-[10px] text-slate-400 mt-1 truncate">{card.sub}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Section 1 */}
            <div className="flex items-center gap-3 border-b border-slate-800/50 pb-2">
              <span className="w-6 h-6 rounded-md bg-blue-500/10 text-blue-500 flex items-center justify-center text-xs font-black">1</span>
              <h2 className="text-lg font-bold text-white tracking-wide">Fee Analytics</h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Fee Pie Chart */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl flex flex-col overflow-hidden shadow-sm">
                <div className="p-5 border-b border-slate-800/50">
                  <h3 className="text-sm font-bold text-white">Overall Fee Collection</h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">Total paid and outstanding fee overview</p>
                </div>
                <div className="p-5 h-[300px] relative">
                  {totalFee === 0 ? <div className="absolute inset-0 flex items-center justify-center text-xs text-slate-500 font-medium">No Data Available</div> : (
                    <>
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie data={feePieData} dataKey="value" innerRadius="70%" outerRadius="90%" paddingAngle={4} stroke="none">
                            {feePieData.map((entry, index) => <Cell key={index} fill={entry.color} />)}
                          </Pie>
                          <Tooltip content={customCurrencyTooltip} />
                        </PieChart>
                      </ResponsiveContainer>
                      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none mt-5">
                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Total Fee</span>
                        <strong className="text-xl font-extrabold text-white">{compactCurrency(totalFee)}</strong>
                      </div>
                    </>
                  )}
                </div>
                <div className="grid grid-cols-3 divide-x divide-slate-800/50 border-t border-slate-800/50 bg-slate-950/30">
                  <div className="p-3 text-center">
                    <span className="text-[10px] font-bold text-slate-500 uppercase flex items-center justify-center gap-1.5 mb-1"><div className="w-1.5 h-1.5 rounded-full bg-slate-500"></div>Total</span>
                    <strong className="text-xs font-bold text-slate-200">{formatCurrency(totalFee)}</strong>
                  </div>
                  <div className="p-3 text-center">
                    <span className="text-[10px] font-bold text-slate-500 uppercase flex items-center justify-center gap-1.5 mb-1"><div className="w-1.5 h-1.5 rounded-full bg-emerald-500"></div>Paid</span>
                    <strong className="text-xs font-bold text-slate-200">{formatCurrency(totalPaidFee)}</strong>
                  </div>
                  <div className="p-3 text-center">
                    <span className="text-[10px] font-bold text-slate-500 uppercase flex items-center justify-center gap-1.5 mb-1"><div className="w-1.5 h-1.5 rounded-full bg-orange-500"></div>Pending</span>
                    <strong className="text-xs font-bold text-slate-200">{formatCurrency(totalPendingFee)}</strong>
                  </div>
                </div>
              </div>

              {/* Course Fee Bar Chart */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl flex flex-col shadow-sm">
                <div className="p-5 border-b border-slate-800/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h3 className="text-sm font-bold text-white">Course-wise Fee Collection</h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">Paid and outstanding fee by course</p>
                  </div>
                  <select className="bg-slate-950 border border-slate-700 text-slate-300 text-[11px] font-medium rounded-lg px-3 py-2 outline-none focus:border-blue-500 cursor-pointer" value={courseFeeFilter} onChange={(e) => setCourseFeeFilter(e.target.value)}>
                    <option value="All Courses">All Courses</option>
                    {COURSES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="p-5 h-[350px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={courseFeeData} margin={{ top: 10, right: 0, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#1e293b" />
                      <XAxis dataKey="name" stroke="#64748b" tick={{ fill: '#94a3b8', fontSize: 11, fontWeight: 600 }} tickLine={false} axisLine={false} />
                      <YAxis tickFormatter={compactCurrency} stroke="#64748b" tick={{ fill: '#94a3b8', fontSize: 11 }} tickLine={false} axisLine={false} />
                      <Tooltip content={customCurrencyTooltip} cursor={{ fill: '#1e293b', opacity: 0.4 }} />
                      <Legend wrapperStyle={{ fontSize: '11px', fontWeight: 600, paddingTop: '10px' }} iconType="circle" />
                      <Bar dataKey="Paid" fill={COLORS.green} radius={[4, 4, 0, 0]} maxBarSize={32} />
                      <Bar dataKey="Outstanding" fill={COLORS.orange} radius={[4, 4, 0, 0]} maxBarSize={32} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Gender Fee Bar Chart */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl flex flex-col shadow-sm">
              <div className="p-5 border-b border-slate-800/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="text-sm font-bold text-white">Gender-wise Fee Collection</h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">Fee collection grouped by student gender</p>
                </div>
                <select className="bg-slate-950 border border-slate-700 text-slate-300 text-[11px] font-medium rounded-lg px-3 py-2 outline-none focus:border-blue-500 cursor-pointer" value={genderFeeFilter} onChange={(e) => setGenderFeeFilter(e.target.value)}>
                  <option value="All">All Genders</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                </select>
              </div>
              <div className="p-5 h-[320px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={genderFeeData} margin={{ top: 10, right: 0, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#1e293b" />
                    <XAxis dataKey="name" stroke="#64748b" tick={{ fill: '#94a3b8', fontSize: 11, fontWeight: 600 }} tickLine={false} axisLine={false} />
                    <YAxis tickFormatter={compactCurrency} stroke="#64748b" tick={{ fill: '#94a3b8', fontSize: 11 }} tickLine={false} axisLine={false} />
                    <Tooltip content={customCurrencyTooltip} cursor={{ fill: '#1e293b', opacity: 0.4 }} />
                    <Legend wrapperStyle={{ fontSize: '11px', fontWeight: 600, paddingTop: '10px' }} iconType="circle" />
                    <Bar dataKey="Paid" fill={COLORS.green} radius={[4, 4, 0, 0]} maxBarSize={48} />
                    <Bar dataKey="Outstanding" fill={COLORS.orange} radius={[4, 4, 0, 0]} maxBarSize={48} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Section 2 */}
            <div className="flex items-center gap-3 border-b border-slate-800/50 pb-2 pt-4">
              <span className="w-6 h-6 rounded-md bg-blue-500/10 text-blue-500 flex items-center justify-center text-xs font-black">2</span>
              <h2 className="text-lg font-bold text-white tracking-wide">Admission Analytics</h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Admission Pie Chart */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl flex flex-col shadow-sm">
                <div className="p-5 border-b border-slate-800/50">
                  <h3 className="text-sm font-bold text-white">Course-wise Admissions</h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">Admission distribution by course</p>
                </div>
                <div className="p-5 h-[300px] relative">
                  {totalStudents === 0 ? <div className="absolute inset-0 flex items-center justify-center text-xs text-slate-500 font-medium">No Data Available</div> : (
                    <>
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie data={admissionPieData} dataKey="value" innerRadius="70%" outerRadius="90%" paddingAngle={4} stroke="none">
                            {admissionPieData.map((entry, index) => <Cell key={index} fill={entry.color} />)}
                          </Pie>
                          <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '12px' }} itemStyle={{ color: '#fff', fontWeight: 'bold' }} />
                          <Legend wrapperStyle={{ fontSize: '11px', fontWeight: 600 }} iconType="circle" />
                        </PieChart>
                      </ResponsiveContainer>
                      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none pb-8">
                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Total Students</span>
                        <strong className="text-2xl font-extrabold text-white">{totalStudents}</strong>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Admission Bar Chart */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl flex flex-col shadow-sm">
                <div className="p-5 border-b border-slate-800/50 flex flex-col gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-white">Admissions by Course & Gender</h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">Admissions filtered by course, gender, and timeline</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <select className="bg-slate-950 border border-slate-700 text-slate-300 text-[10px] font-medium rounded-lg px-2.5 py-1.5 outline-none focus:border-blue-500 cursor-pointer" value={admissionCourseFilter} onChange={(e) => setAdmissionCourseFilter(e.target.value)}>
                      <option value="All Courses">All Courses</option>
                      {COURSES.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                    <select className="bg-slate-950 border border-slate-700 text-slate-300 text-[10px] font-medium rounded-lg px-2.5 py-1.5 outline-none focus:border-blue-500 cursor-pointer" value={admissionGenderFilter} onChange={(e) => setAdmissionGenderFilter(e.target.value)}>
                      <option value="All">All Genders</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                    </select>
                    <select className="bg-slate-950 border border-slate-700 text-slate-300 text-[10px] font-medium rounded-lg px-2.5 py-1.5 outline-none focus:border-blue-500 cursor-pointer" value={admissionTimelineFilter} onChange={(e) => setAdmissionTimelineFilter(e.target.value)}>
                      <option value="Today">Today</option>
                      <option value="Yesterday">Yesterday</option>
                      <option value="Last 7 Days">Last 7 Days</option>
                      <option value="Last 10 Days">Last 10 Days</option>
                      <option value="Last 30 Days">Last 30 Days</option>
                      <option value="All Time">All Time</option>
                    </select>
                  </div>
                </div>
                <div className="p-5 h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={admissionBarData} margin={{ top: 10, right: 0, left: -25, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#1e293b" />
                      <XAxis dataKey="name" stroke="#64748b" tick={{ fill: '#94a3b8', fontSize: 11, fontWeight: 600 }} tickLine={false} axisLine={false} />
                      <YAxis stroke="#64748b" tick={{ fill: '#94a3b8', fontSize: 11 }} tickLine={false} axisLine={false} allowDecimals={false} />
                      <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '10px', fontSize: '11px', color: '#fff' }} cursor={{ fill: '#1e293b', opacity: 0.4 }} />
                      <Legend wrapperStyle={{ fontSize: '11px', fontWeight: 600, paddingTop: '10px' }} iconType="circle" />
                      {(admissionGenderFilter === "All" || admissionGenderFilter === "Male") && (
                        <Bar dataKey="Male" fill={COLORS.blue} radius={[4, 4, 0, 0]} maxBarSize={28} />
                      )}
                      {(admissionGenderFilter === "All" || admissionGenderFilter === "Female") && (
                        <Bar dataKey="Female" fill={COLORS.pink} radius={[4, 4, 0, 0]} maxBarSize={28} />
                      )}
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Admission Summary Table */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl flex flex-col shadow-sm overflow-hidden">
              <div className="p-5 border-b border-slate-800/50">
                <h3 className="text-sm font-bold text-white">Admission Summary</h3>
                <p className="text-[11px] text-slate-400 mt-0.5">Course-wise male, female, total, and percentage summary</p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[500px]">
                  <thead>
                    <tr className="bg-slate-950/50">
                      <th className="p-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-800">Course</th>
                      <th className="p-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-800">Male</th>
                      <th className="p-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-800">Female</th>
                      <th className="p-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-800">Total</th>
                      <th className="p-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-800 w-1/3">Percentage</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/50">
                    {totalStudents === 0 ? (
                      <tr><td colSpan="5" className="p-8 text-center text-xs text-slate-500 font-medium">No Data Available</td></tr>
                    ) : (
                      <>
                        {COURSES.map((course, index) => {
                          const courseStudents = students.filter(s => s.course === course);
                          const maleCount = courseStudents.filter(s => s.gender === "Male").length;
                          const femaleCount = courseStudents.filter(s => s.gender === "Female").length;
                          const total = courseStudents.length;
                          const percentage = totalStudents > 0 ? (total / totalStudents) * 100 : 0;
                          const colors = [COLORS.blue, COLORS.green, COLORS.orange];

                          return (
                            <tr key={course} className="hover:bg-slate-800/20 transition-colors">
                              <td className="p-4 text-xs font-semibold text-slate-200">{course}</td>
                              <td className="p-4 text-xs font-medium text-blue-400">{maleCount}</td>
                              <td className="p-4 text-xs font-medium text-pink-400">{femaleCount}</td>
                              <td className="p-4 text-xs font-bold text-slate-200">{total}</td>
                              <td className="p-4">
                                <div className="flex items-center gap-3">
                                  <div className="flex-1 bg-slate-950 h-1.5 rounded-full overflow-hidden">
                                    <div className="h-full rounded-full transition-all duration-500" style={{ width: `${percentage}%`, backgroundColor: colors[index] }}></div>
                                  </div>
                                  <span className="text-xs font-bold text-slate-300 min-w-[3ch]">{percentage.toFixed(1)}%</span>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                        <tr className="bg-slate-950/30">
                          <td className="p-4 text-xs font-bold text-white uppercase">Total</td>
                          <td className="p-4 text-xs font-bold text-blue-400">{students.filter(s => s.gender === "Male" && COURSES.includes(s.course)).length}</td>
                          <td className="p-4 text-xs font-bold text-pink-400">{students.filter(s => s.gender === "Female" && COURSES.includes(s.course)).length}</td>
                          <td className="p-4 text-sm font-black text-white">{totalStudents}</td>
                          <td className="p-4 text-xs font-bold text-emerald-500">100%</td>
                        </tr>
                      </>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Note */}
            <div className="flex items-center justify-center sm:justify-start gap-2 pt-4 text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
              <Info className="w-3.5 h-3.5" />
              <span>All data is real-time and based on current records in the system.</span>
            </div>

          </div>
        </section>
      </main>
    </div>
  );
}