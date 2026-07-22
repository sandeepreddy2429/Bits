import React, { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { Search, RefreshCw } from 'lucide-react'

export default function ContactDashboard() {
  const [queries, setQueries] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchVal, setSearchVal] = useState('')

  useEffect(() => {
    loadQueries()
  }, [])

  const loadQueries = async () => {
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('student_contact')
        .select('name, email_id, message, created_at')
        .order('created_at', { ascending: false })

      if (error) {
        console.error("Supabase Error:", error)
        throw error
      }

      const normalized = (data || []).map((row, index) => {
        let topic = 'General'
        let msg = row.message || ''
        
        // Topic parser 
        const topicMatch = msg.match(/^\[Topic:\s*([^\]]+)\]/)
        if (topicMatch) {
          topic = topicMatch[1]
          msg = msg.replace(/^\[Topic:\s*([^\]]+)\]/, '').trim()
        }

        return {
          id: row.email_id || `Q-${Date.now()}-${index}`,
          name: row.name || 'Anonymous',
          email: row.email_id || '--',
          topic,
          message: msg,
          submitted_at: row.created_at || new Date().toISOString()
        }
      })

      setQueries(normalized)

    } catch (err) {
      console.error('Error fetching student inquiries:', err.message)
    } finally {
      setLoading(false)
    }
  }

  // Filter inquiries
  const filtered = queries.filter(q => 
    !searchVal || 
    q.name.toLowerCase().includes(searchVal.toLowerCase()) || 
    q.email.toLowerCase().includes(searchVal.toLowerCase()) || 
    q.message.toLowerCase().includes(searchVal.toLowerCase()) || 
    q.topic.toLowerCase().includes(searchVal.toLowerCase())
  )

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-300 max-w-7xl mx-auto py-6">
      
      {/* Header section */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Student Contact Queries</h1>
          <p className="text-xs text-slate-400 mt-1">Review messages submitted by prospective students.</p>
        </div>
        <button
          onClick={loadQueries}
          className="p-2.5 bg-slate-900 hover:bg-slate-800 rounded-xl text-slate-300 hover:text-white border border-slate-700 transition-colors flex items-center gap-2 text-xs font-semibold cursor-pointer"
        >
          <RefreshCw className="w-4 h-4" /> Refresh Data
        </button>
      </div>

      {/* Search Bar */}
      <div className="relative max-w-md">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
        <input
          type="text"
          placeholder="Search by name, email, topic..."
          value={searchVal}
          onChange={(e) => setSearchVal(e.target.value)}
          className="w-full text-xs bg-slate-900/50 border border-slate-800 focus:border-emerald-500 rounded-xl pl-11 pr-4 py-3 focus:outline-none text-slate-200"
        />
      </div>

      {/* Simple Data Table */}
      <div className="bg-slate-900/40 border border-slate-800 rounded-2xl overflow-hidden backdrop-blur-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300 whitespace-nowrap">
            <thead className="bg-slate-800/60 text-slate-400 font-semibold border-b border-slate-800">
              <tr>
                <th className="px-5 py-4">Name</th>
                <th className="px-5 py-4">Email</th>
                <th className="px-5 py-4">Topic</th>
                <th className="px-5 py-4 w-full">Message</th>
                <th className="px-5 py-4 text-right">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {loading ? (
                <tr>
                  <td colSpan="5" className="px-5 py-10 text-center text-slate-500">
                    Loading records...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-5 py-10 text-center text-slate-500">
                    No matching records found.
                  </td>
                </tr>
              ) : (
                filtered.map((q) => (
                  <tr key={q.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="px-5 py-4 font-medium text-slate-200">{q.name}</td>
                    <td className="px-5 py-4">{q.email}</td>
                    <td className="px-5 py-4">
                      <span className="px-2.5 py-1 rounded-md bg-slate-800 border border-slate-700 text-[10px] font-bold uppercase tracking-wider text-slate-300">
                        {q.topic}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-slate-400 whitespace-normal min-w-[300px]">
                      {q.message}
                    </td>
                    <td className="px-5 py-4 text-right text-slate-500">
                      {new Date(q.submitted_at).toLocaleDateString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  )
}