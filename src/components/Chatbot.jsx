import React, { useRef, useEffect, useState } from 'react'
import { useChat } from '../context/ChatContext'
import { MessageSquare, X, Send } from 'lucide-react'

export default function Chatbot() {
  const {
    messages,
    isChatOpen,
    isBotTyping,
    setChatOpen,
    handleStudentSendMessage
  } = useChat()

  const [inputVal, setInputVal] = useState('')
  const bodyRef = useRef(null)

  useEffect(() => {
    if (bodyRef.current) {
      bodyRef.current.scrollTop = bodyRef.current.scrollHeight
    }
  }, [messages, isBotTyping, isChatOpen])

  const send = (text) => {
    const query = text || inputVal
    if (!query.trim()) return
    handleStudentSendMessage(query)
    setInputVal('')
  }

  return (
    <>
      {/* Floating Action Button */}
      {!isChatOpen && (
       
        <button
          onClick={() => setChatOpen(true)}
          className="fixed right-6 bottom-6 w-14 h-14 rounded-full bg-gradient-to-tr from-blue-500 to-indigo-600 text-white shadow-xl hover:shadow-2xl flex items-center justify-center transition-all duration-300 transform hover:-translate-y-1 hover:scale-105 z-50 cursor-pointer"
          aria-label="Open BITS Pilani Assistant"
        >
           <img src="/public/bot.png" alt="BITS Pilani Assistant" />
          <MessageSquare className="w-6 h-6 animate-pulse" />
        </button>
      )}

      {/* Chat Window Panel */}
      {isChatOpen && (
        <div className="fixed right-6 bottom-6 w-[380px] max-w-[calc(100vw-32px)] h-[540px] max-h-[calc(100vh-100px)] bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden z-50 animate-in fade-in slide-in-from-bottom-4 duration-300">
          
          {/* Header */}
          <div className="px-4 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 flex justify-between items-center text-white">
            <div>
              <h3 className="font-semibold text-sm">BITS Pilani Assistant</h3>
              <p className="text-[10px] text-blue-100 opacity-90">Online • Simple answers & helpful tips</p>
            </div>
            <button
              onClick={() => setChatOpen(false)}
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
            {messages.map((msg, index) => (
              <div
                key={index}
                className={`flex flex-col max-w-[85%] ${
                  msg.role === 'user' ? 'self-end items-end' : 'self-start'
                }`}
              >
                <div
                  className={`px-3.5 py-2 rounded-2xl text-xs leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-gradient-to-tr from-blue-500 to-indigo-600 text-white rounded-br-none'
                      : 'bg-slate-800/80 border border-slate-700/50 text-slate-200 rounded-bl-none whitespace-pre-wrap'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}

            {isBotTyping && (
              <div className="self-start max-w-[85%]">
                <div className="px-4 py-2.5 bg-slate-800/80 border border-slate-700/50 rounded-2xl rounded-bl-none flex items-center space-x-1">
                  <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce duration-300"></span>
                  <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:0.2s] duration-300"></span>
                  <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:0.4s] duration-300"></span>
                </div>
              </div>
            )}
          </div>

          {/* Suggestions List */}
          {messages.length > 0 && messages[messages.length - 1].suggestions && (
            <div className="px-3 py-2 bg-slate-950/95 flex flex-wrap gap-1.5 max-h-24 overflow-y-auto border-t border-slate-900">
              {messages[messages.length - 1].suggestions.map((sug, idx) => (
                <button
                  key={idx}
                  onClick={() => send(sug)}
                  className="px-2.5 py-1 text-[10px] bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-full border border-slate-700/50 transition-colors cursor-pointer"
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
              placeholder="Ask a question..."
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') send()
              }}
              className="flex-1 bg-slate-950 text-slate-100 text-xs border border-slate-800 rounded-xl px-3 py-2 focus:outline-none focus:border-blue-500 transition-colors"
            />
             <button
              onClick={() => send()}
              disabled={!inputVal.trim()}
              className="p-2 rounded-xl bg-gradient-to-tr from-blue-500 to-indigo-600 text-white disabled:opacity-50 hover:brightness-110 flex items-center justify-center transition-all cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </div>

        </div>
      )}
    </>
  )
}
