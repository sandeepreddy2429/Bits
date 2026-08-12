import React, { useRef, useEffect, useState } from 'react'
import { Bot, X, Send, Database } from 'lucide-react'
import { queryLocalAdminDatabase } from '../lib/adminData' // Import local data fetcher

export default function AdminChatbot() {
  const [isAdminChatOpen, setAdminChatOpen] = useState(false)
  const [isAdminBotTyping, setIsAdminBotTyping] = useState(false)
  const [inputVal, setInputVal] = useState('')
  
  // Initialize with a welcome message and shortcut suggestions
  const [adminMessages, setAdminMessages] = useState([
    {
      role: 'bot',
      text: 'Hello! I am connected to your local database file. Ask me anything about students, courses, or fees.',
      suggestions: ['How many students are there?', 'Who are the AI & ML students?', 'What are the pending fees?', 'Sandeep Reddy']
    }
  ])
  
  const bodyRef = useRef(null)

  // Auto-scroll to the bottom when new messages arrive
  useEffect(() => {
    if (bodyRef.current) {
      bodyRef.current.scrollTop = bodyRef.current.scrollHeight
    }
  }, [adminMessages, isAdminBotTyping, isAdminChatOpen])

  // Process and fetch message from the local data file
  const send = async (text) => {
    const query = text || inputVal
    if (!query.trim()) return

    // 1. Immediately show the admin's message in the UI and show typing indicator
    setInputVal('')
    setAdminMessages(prev => [...prev, { role: 'user', text: query }])
    setIsAdminBotTyping(true)

    // Simulate a brief natural typing delay (e.g., 400ms)
    setTimeout(() => {
      try {
        // 2. Fetch response from the local file function
        const responseMessage = queryLocalAdminDatabase(query);

        // 3. Display the response in the chat
        setAdminMessages(prev => [...prev, { role: 'bot', text: responseMessage }])
      } catch (error) {
        console.error("Local Data Error:", error);
        setAdminMessages(prev => [
          ...prev, 
          { role: 'bot', text: "❌ An error occurred while querying the local database records." }
        ])
      } finally {
        setIsAdminBotTyping(false)
      }
    }, 400)
  }

  return (
    <>
      {/* Floating Admin Button */}
      {/* {!isAdminChatOpen && (
        <button
          onClick={() => setAdminChatOpen(true)}
          className="fixed right-6 bottom-6 w-14 h-14 rounded-full bg-gradient-to-tr from-emerald-500 to-teal-600 text-white shadow-xl hover:shadow-2xl flex items-center justify-center transition-all duration-300 transform hover:-translate-y-1 hover:scale-105 z-50 cursor-pointer"
          aria-label="Open Admin Database Assistant"
        >
          <Bot className="w-6 h-6 animate-pulse" />
        </button>
      )} */}

      {/* Admin Chat Drawer */}
      {isAdminChatOpen && (
        <div className="fixed right-6 bottom-6 w-[400px] max-w-[calc(100vw-32px)] h-[560px] max-h-[calc(100vh-100px)] bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden z-50 animate-in fade-in slide-in-from-bottom-4 duration-300">
          
          {/* Header */}
          <div className="px-4 py-3.5 bg-gradient-to-r from-emerald-600 to-teal-600 flex justify-between items-center text-white">
            <div className="flex items-center space-x-2">
              <Database className="w-4 h-4 text-emerald-100" />
              <div>
                <h3 className="font-semibold text-sm">BITS Admin Copilot</h3>
                <p className="text-[10px] text-emerald-100 opacity-90">Local File DB Active • Instant Lookup</p>
              </div>
            </div>
            <button
              onClick={() => setAdminChatOpen(false)}
              className="p-1.5 hover:bg-white/10 rounded-lg text-white transition-all cursor-pointer"
              aria-label="Close Assistant"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Messages Body */}
          <div
            ref={bodyRef}
            className="flex-1 p-4 overflow-y-auto space-y-3 flex flex-col bg-slate-950 text-slate-100"
          >
            {adminMessages.map((msg, index) => (
              <div
                key={index}
                className={`flex flex-col max-w-[85%] ${
                  msg.role === 'user' ? 'self-end items-end' : 'self-start'
                }`}
              >
                <div
                  className={`px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-gradient-to-tr from-emerald-500 to-teal-600 text-white rounded-br-none'
                      : 'bg-slate-800/80 border border-slate-700/50 text-slate-200 rounded-bl-none whitespace-pre-wrap'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}

            {/* Typing Indicator */}
            {isAdminBotTyping && (
              <div className="self-start max-w-[85%]">
                <div className="px-4 py-2.5 bg-slate-800/80 border border-slate-700/50 rounded-2xl rounded-bl-none flex items-center space-x-1">
                  <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce duration-300"></span>
                  <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:0.2s] duration-300"></span>
                  <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:0.4s] duration-300"></span>
                </div>
              </div>
            )}
          </div>

          {/* Shortcuts / Suggestions */}
          {adminMessages.length > 0 && adminMessages[adminMessages.length - 1].suggestions && (
            <div className="px-3 py-2 bg-slate-950/95 flex flex-wrap gap-1.5 max-h-24 overflow-y-auto border-t border-slate-900">
              {adminMessages[adminMessages.length - 1].suggestions.map((sug, idx) => (
                <button
                  key={idx}
                  onClick={() => send(sug)}
                  className="px-2.5 py-1 text-[10px] bg-slate-800 hover:bg-emerald-950/40 hover:text-emerald-300 text-slate-300 rounded-full border border-slate-700/50 transition-colors cursor-pointer"
                >
                  {sug}
                </button>
              ))}
            </div>
          )}

          {/* Input Bar */}
          <div className="p-3 bg-slate-900 border-t border-slate-800 flex items-center space-x-2">
            <input
              type="text"
              placeholder="Search students, courses, or fees..."
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') send()
              }}
              className="flex-1 bg-slate-950 text-slate-100 text-xs border border-slate-800 rounded-xl px-3 py-2 focus:outline-none focus:border-emerald-500 transition-colors"
            />
            <button
              onClick={() => send()}
              disabled={!inputVal.trim()}
              className="p-2 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-600 text-white disabled:opacity-50 hover:brightness-110 flex items-center justify-center transition-all cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </div>

        </div>
      )}
    </>
  )
}