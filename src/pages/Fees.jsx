import React, { useState } from 'react'
import { supabase } from '../lib/supabase'
import confetti from 'canvas-confetti'
import { 
  Search, CreditCard, Landmark, Smartphone, DollarSign, 
  Download, ArrowRight, CheckCircle, Receipt, X, 
  User, Calendar, Lock 
} from 'lucide-react'

export default function Fees() {
  const [studentId, setStudentId] = useState('')
  const [searching, setSearching] = useState(false)
  const [student, setStudent] = useState(null)
  const [feeData, setFeeData] = useState(null)
  const [paying, setPaying] = useState(false)

  // Payment Form States
  const [payAmount, setPayAmount] = useState('')
  const [payMethod, setPayMethod] = useState('') // 'upi' | 'card' | 'netbanking'
  const [upiId, setUpiId] = useState('')
  const [cardData, setCardData] = useState({ cardNo: '', holder: '', expiry: '', cvv: '' })
  const [netbankData, setNetbankData] = useState({ bank: '', userId: '', password: '' })

  // Validation feedback
  const [errorMsg, setErrorMsg] = useState('')
  const [receipt, setReceipt] = useState(null)

  const handleSearch = async (e) => {
    e.preventDefault()
    if (!studentId.trim()) return

    setSearching(true)
    setErrorMsg('')
    setStudent(null)
    setFeeData(null)

    try {
      // Find Student Profile
      const { data: studentRows, error: studentError } = await supabase
        .from('student_list1')
        .select('*')
        .eq('student_id', studentId.trim())
        .maybeSingle()

      if (studentError) throw studentError

      if (!studentRows) {
        setErrorMsg('Student ID not found in database.')
        setSearching(false)
        return
      }

      // Find Fee Status
      const { data: feeRows, error: feeError } = await supabase
        .from('fees_table')
        .select('*')
        .eq('student_id', studentId.trim())
        .maybeSingle()

      if (feeError) throw feeError

      setStudent(studentRows)
      setFeeData(feeRows || {
        student_id: studentRows.student_id,
        course: studentRows.course,
        fees: studentRows.fees || 50000,
        paid_fee: 0,
        pending_fee: studentRows.fees || 50000
      })
      
      // Prefill pending fee amount
      setPayAmount((feeRows ? feeRows.pending_fee : studentRows.fees).toString())

    } catch (err) {
      console.error(err)
      setErrorMsg('Error retrieving records from Supabase.')
    } finally {
      setSearching(false)
    }
  }

  const validatePayment = () => {
    const amt = Number(payAmount)
    if (isNaN(amt) || amt <= 0) {
      return 'Enter a valid payment amount.'
    }
    if (amt > (feeData?.pending_fee || 0)) {
      return `Amount exceeds the total pending fee of ₹${(feeData?.pending_fee || 0).toLocaleString('en-IN')}.`
    }

    if (!payMethod) {
      return 'Select a payment method.'
    }

    if (payMethod === 'upi') {
      const upiPattern = /^[a-zA-Z0-9.\-_]+@[a-zA-Z]+$/
      if (!upiId) return 'Enter your UPI ID.'
      if (!upiPattern.test(upiId)) return 'UPI ID format invalid (use user@upi).'
    }

    if (payMethod === 'card') {
      if (cardData.cardNo.length !== 16 || isNaN(cardData.cardNo)) return 'Enter a valid 16-digit card number.'
      if (!cardData.holder.trim() || cardData.holder.length < 3) return 'Enter card holder name (min 3 letters).'
      if (!cardData.expiry) return 'Specify card expiry date.'
      
      const expiryDate = new Date(cardData.expiry + '-01')
      const today = new Date()
      if (expiryDate <= today) return 'Card expiry must be in the future.'
      
      if (cardData.cvv.length !== 3 || isNaN(cardData.cvv)) return 'Enter a valid 3-digit CVV.'
    }

    if (payMethod === 'netbanking') {
      if (!netbankData.bank) return 'Please select a bank.'
      if (!netbankData.userId.trim() || netbankData.userId.length < 4) return 'Enter netbanking User ID (min 4 characters).'
      if (!netbankData.password) return 'Enter netbanking password.'
    }

    return ''
  }

  const handlePay = async (e) => {
    e.preventDefault()
    const validationError = validatePayment()
    if (validationError) {
      alert(validationError)
      return
    }

    setPaying(true)
    try {
      const amt = Number(payAmount)
      const currentPaid = Number(feeData.paid_fee || 0)
      const currentPending = Number(feeData.pending_fee || 0)

      const newPaid = currentPaid + amt
      const newPending = Math.max(currentPending - amt, 0)

      // Update fees_table
      const { error: updateError } = await supabase
        .from('fees_table')
        .update({
          paid_fee: newPaid,
          pending_fee: newPending
        })
        .eq('student_id', student.student_id)

      if (updateError) throw updateError

      // Update local state
      setFeeData((prev) => ({ ...prev, paid_fee: newPaid, pending_fee: newPending }))

      // Generate Receipt Details
      const transactionId = 'TXN' + Math.floor(100000000 + Math.random() * 900000000)
      const receiptNumber = 'REC-' + Math.floor(100000 + Math.random() * 900000)
      const receiptData = {
        transactionId,
        receiptNumber,
        studentId: student.student_id,
        studentName: student.name,
        course: student.course?.toUpperCase(),
        amount: amt,
        method: payMethod.toUpperCase(),
        pending: newPending,
        timestamp: new Date().toLocaleString()
      }

      setReceipt(receiptData)
      
      // Trigger celebrate confetti
      confetti({
        particleCount: 120,
        spread: 70,
        origin: { y: 0.6 }
      })

    } catch (err) {
      console.error(err)
      alert('Payment processing failed: ' + err.message)
    } finally {
      setPaying(false)
    }
  }

  const downloadReceipt = () => {
    if (!receipt) return

    const content = `
BITS PILANI UNIVERSITY PORTAL
=============================
OFFICIAL FEES PAYMENT RECEIPT

Receipt No   : ${receipt.receiptNumber}
Txn ID       : ${receipt.transactionId}
Date & Time  : ${receipt.timestamp}
-----------------------------
Student ID   : ${receipt.studentId}
Student Name : ${receipt.studentName}
Course       : ${receipt.course}
-----------------------------
Amount Paid  : INR ${receipt.amount.toLocaleString('en-IN')}.00
Payment Mode : ${receipt.method}
-----------------------------
Pending Bal  : INR ${receipt.pending.toLocaleString('en-IN')}.00
-----------------------------
Status       : SUCCESS / COMPLETED
Thank you for your payment.
=============================
    `
    const blob = new Blob([content], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `receipt_${receipt.receiptNumber}.txt`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  return (
    <div className="max-w-4xl mx-auto space-y-12 py-6">
      
      {/* Title */}
      <div className="text-center space-y-3">
        <span className="text-blue-500 text-xs font-semibold uppercase tracking-wider">Fees Management</span>
        <h1 className="text-3xl md:text-5xl font-extrabold text-white">Online Fee Payment</h1>
        <p className="text-slate-400 text-xs max-w-xl mx-auto leading-relaxed">
          Verify your enrollment details, check pending tuition amounts, and complete payments securely.
        </p>
      </div>

      {/* Lookup Bar */}
      <div className="bg-slate-900/60 border border-slate-900 rounded-2xl p-6 backdrop-blur-sm">
        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input
              type="text"
              placeholder="Enter Student ID (e.g. 15)"
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              className="w-full text-xs bg-slate-950 border border-slate-800 focus:border-blue-500 rounded-xl pl-11 pr-4 py-3.5 focus:outline-none text-slate-200"
            />
          </div>
          <button
            type="submit"
            disabled={searching || !studentId.trim()}
            className="px-6 py-3.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            {searching ? 'Verifying...' : 'Search Record'}
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </form>
        {errorMsg && <p className="text-rose-400 text-[10px] mt-2 font-medium">{errorMsg}</p>}
      </div>

      {/* Student Details and Payment Panel */}
      {student && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Col 1: Summary Account Details */}
          <div className="lg:col-span-1 space-y-6">
            <div className="bg-slate-905 border border-slate-900 rounded-2xl p-6 space-y-6">
              <div className="flex items-center space-x-3.5">
                <div className="w-11 h-11 rounded-xl bg-blue-600/10 border border-blue-500/25 text-blue-400 flex items-center justify-center font-extrabold text-sm uppercase">
                  {student.name ? student.name.split(' ').slice(0, 2).map(n => n[0]).join('') : '--'}
                </div>
                <div>
                  <h3 className="font-bold text-white text-xs">{student.name}</h3>
                  <span className="text-[10px] text-slate-400">ID: {student.student_id}</span>
                </div>
              </div>

              <div className="space-y-3.5 pt-4 border-t border-slate-900 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Program</span>
                  <span className="text-slate-300 font-semibold">{student.course?.toUpperCase()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Total Fee</span>
                  <span className="text-slate-300 font-semibold">₹{(feeData.fees || 0).toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-emerald-500 font-medium">Amount Paid</span>
                  <span className="text-emerald-400 font-semibold">₹{(feeData.paid_fee || 0).toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-amber-500 font-medium">Pending Balance</span>
                  <span className="text-amber-400 font-bold">₹{(feeData.pending_fee || 0).toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-slate-900 items-center">
                  <span className="text-[10px] uppercase text-slate-500 tracking-wider">Status</span>
                  <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                    (feeData.pending_fee || 0) <= 0 ? 'bg-emerald-500/10 text-emerald-400' : 'bg-amber-500/10 text-amber-400'
                  }`}>
                    {(feeData.pending_fee || 0) <= 0 ? 'COMPLETED' : 'PENDING'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Col 2 & 3: Make Payment Form */}
          <div className="lg:col-span-2 space-y-6">
            {(feeData.pending_fee || 0) > 0 ? (
              <form onSubmit={handlePay} className="bg-slate-900/40 border border-slate-900 rounded-3xl p-6 md:p-8 space-y-6 backdrop-blur-sm">
                <h3 className="font-bold text-white text-base">Process Tuition Payment</h3>

                {/* Amount to Pay */}
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-slate-300 flex items-center gap-1">
                    <DollarSign className="w-3.5 h-3.5 text-slate-500" /> Enter Payment Amount (INR)
                  </label>
                  <input
                    type="number"
                    value={payAmount}
                    onChange={(e) => setPayAmount(e.target.value)}
                    max={feeData.pending_fee}
                    className="w-full text-xs bg-slate-950 border border-slate-800 focus:border-blue-500 rounded-xl px-4 py-3 focus:outline-none text-slate-100 font-bold"
                  />
                </div>

                {/* Payment Methods Tabs */}
                <div className="space-y-3">
                  <label className="text-xs font-semibold text-slate-300">Select Mode of Payment</label>
                  <div className="grid grid-cols-3 gap-3">
                    <button
                      type="button"
                      onClick={() => setPayMethod('upi')}
                      className={`p-3 rounded-xl border text-xs font-semibold transition-all flex flex-col items-center gap-1.5 cursor-pointer ${
                        payMethod === 'upi'
                          ? 'bg-blue-600/10 border-blue-500 text-blue-400'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      <Smartphone className="w-4 h-4" />
                      <span>UPI</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPayMethod('card')}
                      className={`p-3 rounded-xl border text-xs font-semibold transition-all flex flex-col items-center gap-1.5 cursor-pointer ${
                        payMethod === 'card'
                          ? 'bg-blue-600/10 border-blue-500 text-blue-400'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      <CreditCard className="w-4 h-4" />
                      <span>Card</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPayMethod('netbanking')}
                      className={`p-3 rounded-xl border text-xs font-semibold transition-all flex flex-col items-center gap-1.5 cursor-pointer ${
                        payMethod === 'netbanking'
                          ? 'bg-blue-600/10 border-blue-500 text-blue-400'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      <Landmark className="w-4 h-4" />
                      <span>Net Bank</span>
                    </button>
                  </div>
                </div>

                {/* Method-Specific Inputs */}
                {payMethod === 'upi' && (
                  <div className="p-4 bg-slate-950 border border-slate-900 rounded-xl space-y-2 animate-in fade-in duration-200">
                    <label className="text-[11px] font-semibold text-slate-400">UPI Address (Virtual Payment Address)</label>
                    <input
                      type="text"
                      placeholder="e.g. mobile@upi or name@okaxis"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      className="w-full text-xs bg-slate-900 border border-slate-800 focus:border-blue-500 rounded-lg px-3.5 py-2.5 focus:outline-none text-slate-100"
                    />
                  </div>
                )}

                {payMethod === 'card' && (
                  <div className="p-5 bg-slate-950 border border-slate-900 rounded-2xl space-y-6 animate-in fade-in duration-200">
                    
                    {/* Dynamic Interactive Card Preview */}
                    <div className="relative w-full h-[200px] rounded-2xl p-6 flex flex-col justify-between overflow-hidden shadow-2xl bg-gradient-to-br from-[#1a2c4e] via-[#10203f] to-[#0c162a] border border-slate-700/50">
                      <div>
                        {/* Gold Chip */}
                        <div className="w-11 h-8 bg-gradient-to-br from-[#E2B75A] to-[#B38D35] rounded-md mb-4 shadow-inner opacity-90"></div>
                        <p className="text-[10px] text-slate-300 font-semibold tracking-wide mb-1">BITS Secure Card Gateway</p>
                        <h4 className="text-[22px] font-mono text-white font-bold tracking-widest text-shadow-sm">
                          {cardData.cardNo ? cardData.cardNo.match(/.{1,4}/g)?.join(' ') : '•••• •••• •••• ••••'}
                        </h4>
                      </div>
                      
                      <div className="flex justify-between items-end mt-4">
                        <div className="flex flex-col">
                          <span className="text-[9px] text-slate-400 uppercase font-semibold tracking-widest mb-1">Card Holder</span>
                          <strong className="text-sm font-mono text-white font-bold tracking-wider uppercase truncate max-w-[180px]">
                            {cardData.holder || 'YOUR NAME'}
                          </strong>
                        </div>
                        <div className="flex flex-col items-end">
                          <span className="text-[9px] text-slate-400 uppercase font-semibold tracking-widest mb-1">Expires</span>
                          <strong className="text-sm font-mono text-white font-bold tracking-wider">
                            {cardData.expiry ? `${cardData.expiry.split('-')[1]}/${cardData.expiry.split('-')[0].slice(2)}` : 'MM/YY'}
                          </strong>
                        </div>
                      </div>
                    </div>

                    {/* Card Input Forms */}
                    <div className="grid grid-cols-1 gap-4">
                      
                      <div className="space-y-1.5">
                        <label className="text-[11px] font-semibold text-slate-400">Card Number</label>
                        <div className="relative">
                          <CreditCard className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                          <input
                            type="text"
                            maxLength="16"
                            placeholder="Enter 16-digit card number"
                            value={cardData.cardNo}
                            onChange={(e) => setCardData((prev) => ({ ...prev, cardNo: e.target.value.replace(/\D/g, '') }))}
                            className="w-full text-xs bg-slate-900/80 border border-slate-800 focus:border-blue-500 rounded-xl pl-10 pr-4 py-3 focus:outline-none text-slate-100 transition-colors"
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[11px] font-semibold text-slate-400">Card Holder Name</label>
                        <div className="relative">
                          <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                          <input
                            type="text"
                            placeholder="Enter card holder name"
                            value={cardData.holder}
                            onChange={(e) => setCardData((prev) => ({ ...prev, holder: e.target.value }))}
                            className="w-full text-xs bg-slate-900/80 border border-slate-800 focus:border-blue-500 rounded-xl pl-10 pr-4 py-3 focus:outline-none text-slate-100 transition-colors"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <label className="text-[11px] font-semibold text-slate-400">Expiry (MM/YYYY)</label>
                          <div className="relative">
                            <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                            <input
                              type="month"
                              value={cardData.expiry}
                              onChange={(e) => setCardData((prev) => ({ ...prev, expiry: e.target.value }))}
                              className="w-full text-xs bg-slate-900/80 border border-slate-800 focus:border-blue-500 rounded-xl pl-10 pr-4 py-3 focus:outline-none text-slate-400 transition-colors"
                            />
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-[11px] font-semibold text-slate-400">CVV (3-Digit)</label>
                          <div className="relative">
                            <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                            <input
                              type="password"
                              maxLength="3"
                              placeholder="***"
                              value={cardData.cvv}
                              onChange={(e) => setCardData((prev) => ({ ...prev, cvv: e.target.value.replace(/\D/g, '') }))}
                              className="w-full text-xs bg-slate-900/80 border border-slate-800 focus:border-blue-500 rounded-xl pl-10 pr-4 py-3 focus:outline-none text-slate-100 transition-colors tracking-widest"
                            />
                          </div>
                        </div>
                      </div>

                    </div>
                  </div>
                )}

                {payMethod === 'netbanking' && (
                  <div className="p-4 bg-slate-950 border border-slate-900 rounded-xl space-y-3 animate-in fade-in duration-200">
                    <div className="space-y-1">
                      <label className="text-[10px] font-semibold text-slate-400">Select Bank</label>
                      <select
                        value={netbankData.bank}
                        onChange={(e) => setNetbankData((prev) => ({ ...prev, bank: e.target.value }))}
                        className="w-full text-xs bg-slate-900 border border-slate-800 focus:border-blue-500 rounded-lg px-3 py-2.5 focus:outline-none text-slate-300"
                      >
                        <option value="">Select Bank</option>
                        <option value="sbi">State Bank of India</option>
                        <option value="hdfc">HDFC Bank</option>
                        <option value="icici">ICICI Bank</option>
                        <option value="axis">Axis Bank</option>
                      </select>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-[10px] font-semibold text-slate-400">User ID</label>
                        <input
                          type="text"
                          value={netbankData.userId}
                          onChange={(e) => setNetbankData((prev) => ({ ...prev, userId: e.target.value }))}
                          className="w-full text-xs bg-slate-900 border border-slate-800 focus:border-blue-500 rounded-lg px-3 py-2.5 focus:outline-none text-slate-100"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-semibold text-slate-400">Password</label>
                        <input
                          type="password"
                          value={netbankData.password}
                          onChange={(e) => setNetbankData((prev) => ({ ...prev, password: e.target.value }))}
                          className="w-full text-xs bg-slate-900 border border-slate-800 focus:border-blue-500 rounded-lg px-3 py-2.5 focus:outline-none text-slate-100"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Submit Pay */}
                <button
                  type="submit"
                  disabled={paying || !payMethod || !payAmount}
                  className="w-full py-4 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white font-bold text-xs shadow-lg shadow-indigo-500/20 hover:shadow-indigo-500/30 transition-all disabled:opacity-50 cursor-pointer"
                >
                  {paying ? 'Processing Gateway...' : `Authorize Payment of ₹${Number(payAmount || 0).toLocaleString('en-IN')}`}
                </button>
              </form>
            ) : (
              <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-2xl p-6 text-center space-y-3">
                <CheckCircle className="w-8 h-8 text-emerald-400 mx-auto" />
                <h3 className="text-white font-bold text-sm">Fees fully paid!</h3>
                <p className="text-slate-400 text-[11px] leading-relaxed max-w-sm mx-auto">
                  You have completed your fee obligation for this semester. No pending payments are due.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Receipt Modal */}
      {receipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={() => setReceipt(null)}></div>
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 md:p-8 max-w-md w-full relative z-10 space-y-6 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center pb-3 border-b border-slate-800">
              <div className="flex items-center space-x-2 text-emerald-400">
                <Receipt className="w-5 h-5" />
                <h3 className="font-extrabold text-white text-base">Receipt Generated</h3>
              </div>
              <button onClick={() => setReceipt(null)} className="p-1 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-slate-950 p-4 rounded-2xl border border-slate-850 font-mono text-[11px] space-y-3 text-slate-300">
              <div className="flex justify-between">
                <span>Receipt Number:</span>
                <strong className="text-white">{receipt.receiptNumber}</strong>
              </div>
              <div className="flex justify-between">
                <span>Transaction ID:</span>
                <strong className="text-white">{receipt.transactionId}</strong>
              </div>
              <div className="flex justify-between">
                <span>Student ID:</span>
                <strong className="text-white">{receipt.studentId}</strong>
              </div>
              <div className="flex justify-between">
                <span>Student Name:</span>
                <strong className="text-white">{receipt.studentName}</strong>
              </div>
              <div className="flex justify-between">
                <span>Course Program:</span>
                <strong className="text-white">{receipt.course}</strong>
              </div>
              <div className="flex justify-between border-t border-slate-800 pt-3 text-xs">
                <span>Amount Paid:</span>
                <strong className="text-emerald-400">₹{receipt.amount.toLocaleString('en-IN')}.00</strong>
              </div>
              <div className="flex justify-between">
                <span>Mode:</span>
                <strong className="text-white">{receipt.method}</strong>
              </div>
              <div className="flex justify-between border-t border-slate-850 pt-3">
                <span>Pending Balance:</span>
                <strong className="text-white">₹{receipt.pending.toLocaleString('en-IN')}</strong>
              </div>
              <div className="text-[9px] text-slate-500 pt-2 border-t border-slate-850 flex justify-between">
                <span>Timestamp:</span>
                <span>{receipt.timestamp}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3.5">
              <button
                onClick={downloadReceipt}
                className="py-3 bg-slate-800 hover:bg-slate-750 text-slate-200 border border-slate-700/50 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Save Receipt</span>
              </button>
              <button
                onClick={() => setReceipt(null)}
                className="py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}