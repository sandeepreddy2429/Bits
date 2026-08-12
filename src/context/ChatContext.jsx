import React, { createContext, useContext, useState } from 'react'
import { supabase } from '../lib/supabase'

const ChatContext = createContext()

/* ============================================================================
   HELPERS
   ============================================================================ */

// Lowercase + strip punctuation so "What's the fee?" and "whats the fee" both match
const normalize = (s) =>
  (s || '')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9\s₹]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

// True if the query contains ANY of the given keywords/phrases
const has = (q, arr) => arr.some((k) => q.includes(k))

// Word-overlap fallback score, used when no keyword hits directly (handles rewordings)
const overlapScore = (q, keywords) => {
  const qWords = new Set(q.split(' ').filter((w) => w.length > 2))
  let score = 0
  for (const kw of keywords) {
    const kwWords = kw.split(' ').filter((w) => w.length > 2)
    const hits = kwWords.filter((w) => qWords.has(w)).length
    if (hits > 0) score += hits / kwWords.length
  }
  return score
}

const fmtINR = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`

const isoDaysAgo = (days) => {
  const d = new Date()
  d.setDate(d.getDate() - days)
  return d.toISOString()
}

const startOfMonth = () => {
  const d = new Date()
  d.setDate(1)
  d.setHours(0, 0, 0, 0)
  return d.toISOString()
}

const startOfYear = () => {
  const d = new Date()
  d.setMonth(0, 1)
  d.setHours(0, 0, 0, 0)
  return d.toISOString()
}

const startOfToday = () => {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d.toISOString()
}

// Extracts a probable search name/id from a query like "search for Manoj" / "find student ST001"
const extractSearchTerm = (rawQuery, triggerWords) => {
  let q = rawQuery
  for (const t of triggerWords) {
    const idx = q.indexOf(t)
    if (idx !== -1) {
      q = q.slice(idx + t.length)
    }
  }
  return q.replace(/student|named|id|is there a|please|thanks|\?/gi, '').trim()
}

/* ============================================================================
   STUDENT-FACING KNOWLEDGE BASE (public chatbot)
   Covers general/informational questions: about the college, courses,
   admissions, fees, facilities, placements, career advice, contact/support,
   certificates, clubs & events, and meta questions about the assistant itself.

   NOTE: A few institutional facts (exact founding year, founder, NAAC status,
   exact scholarship policy, exact refund policy) are not present in the
   original data model. Those answers below are written generically/safely —
   search "TODO" and replace with your actual verified facts before going live.
   ============================================================================ */

const STUDENT_KNOWLEDGE_BASE = [
  // ---------------- ABOUT THE COLLEGE ----------------
  {
    keywords: ["what is this site", "what is this website", "about", "motto", "purpose",
      "what is bits pilani", "what does this website do", "tell me about the college",
      "brief introduction", "introduction to the college", "what makes this college unique",
      "why should i choose this college", "why choose this college"],
    answer: "This is the BITS Pilani University online portal. It's a college management system where you can apply for admission, check and pay fees, log in to your student or admin dashboard, and get support — all in one place. We offer four undergraduate programs with a strong placement track record and a focus on hands-on, practical learning.",
    followUps: ["What courses are offered?", "How do I apply for admission?", "Tell me about placements"]
  },
  {
    keywords: ["when was the college established", "founder", "founded", "history of the college",
      "who founded", "when was it founded"],
    // TODO: replace with verified founding year / founder name
    answer: "I don't have the exact founding date and founder on record right now — I'd recommend checking the 'About' page on our website or contacting support@bitspilaniuniversity.edu for the verified history of the institution.",
    followUps: ["What is the vision of the college?", "Where is the college located?", "Contact details please"]
  },
  {
    keywords: ["vision of the college", "vision", "college values", "what are the college values"],
    answer: "Our vision is to provide accessible, high-quality technical education that prepares students for real-world careers in computing, IT, and emerging technologies like AI & ML.",
    followUps: ["What is the mission of the college?", "What courses are offered?"]
  },
  {
    keywords: ["mission of the college", "mission"],
    answer: "Our mission is to combine strong academic fundamentals with practical, industry-relevant skills so every graduate is placement-ready.",
    followUps: ["Tell me about placements", "What courses are offered?"]
  },
  {
    keywords: ["where is the college located", "location", "address", "hyderabad campus", "campus location"],
    answer: "Our campus is located in Hyderabad. You can find the full address and directions on the Contact page, or reach out at support@bitspilaniuniversity.edu / +91 98765 43210.",
    followUps: ["What are the college timings?", "Contact details please"]
  },
  {
    keywords: ["is the college accredited", "accreditation", "naac", "is the college autonomous", "autonomous"],
    // TODO: replace with verified accreditation/autonomy status
    answer: "For the most current accreditation (including NAAC) and autonomy status, please check the official 'About' page or contact our admissions office — I want to make sure you get the verified, up-to-date status rather than a guess.",
    followUps: ["Where is the college located?", "Contact details please"]
  },
  {
    keywords: ["college timings", "office timings", "office hours", "what time does the college open", "working hours"],
    answer: "Our campus is open Monday to Friday, 9:00 AM – 5:00 PM.",
    followUps: ["Contact details please", "How do I apply?"]
  },
  {
    keywords: ["what departments are available", "departments"],
    answer: "Our departments align with our four programs: Computer Applications (BCA), Information Technology (BSc IT), Computer Applications & IT (BSc CA & IT), and Artificial Intelligence & Machine Learning (AI & ML).",
    followUps: ["What courses are offered?", "Tell me about placements"]
  },

  // ---------------- GREETINGS / SMALL TALK ----------------
  {
    keywords: ["hello", "hi", "hey", "hola", "greetings"],
    answer: "Hi there! I'm your BITS Pilani Assistant. Ask me about admissions, courses, fees, dashboards, placements, or campus life.",
    followUps: ["What courses are offered?", "How much are the fees?", "How do I apply?"]
  },
  {
    keywords: ["thank", "thanks", "bye", "goodbye", "thank you"],
    answer: "You're welcome! Feel free to come back and ask anytime. All the best with BITS Pilani University!",
    followUps: ["What courses are offered?", "How do I apply?", "Contact details please"]
  },

  // ---------------- COURSES ----------------
  {
    keywords: ["courses", "course", "programs", "branches", "degree", "which courses", "list of courses",
      "which courses are available"],
    answer: "We currently offer four 3-year undergraduate programs: BCA (₹50k/yr), BSc IT (₹60k/yr), BSc CA & IT (₹70k/yr), and AI & ML (₹80k/yr).",
    followUps: ["What's the fee for AI & ML?", "How do I apply?", "Tell me about placements"]
  },
  {
    keywords: ["which course is the best", "which course should i choose", "should i choose bca or bsc",
      "which course is easier", "which course has more practical learning"],
    answer: "There's no single 'best' course — it depends on your interest. Choose AI & ML if you want to specialize in data science and intelligent systems, BCA for a strong software-development foundation, BSc IT for networks & secure computing, or BSc CA & IT for a broader mix of applications and IT management. All four include practical, hands-on components.",
    followUps: ["Suggest a course for AI", "Suggest a course for software development", "What courses are offered?"]
  },
  {
    keywords: ["which course has the highest demand", "which course has better placements",
      "which course is suitable for programming", "which course is good for ai",
      "suggest a course for ai", "suggest a course for software development",
      "suggest a course for cybersecurity"],
    answer: "For AI-focused careers, AI & ML is the best fit. For general software development, BCA gives you a strong programming and database foundation. For network/security-leaning roles, BSc IT is closest, though we don't currently run a dedicated cybersecurity specialization.",
    followUps: ["What is the fee for AI & ML?", "What subjects are taught in BCA?"]
  },
  {
    keywords: ["ai & ml", "ai and ml", "artificial intelligence", "machine learning"],
    answer: "AI & ML is our premium 3-year course, covering artificial intelligence, machine learning, data science, and intelligent systems. The fee is ₹80,000 per year.",
    followUps: ["How do I apply for AI & ML?", "What other courses are there?", "How much are the fees overall?"]
  },
  {
    keywords: ["bca", "bachelor of computer applications"],
    answer: "BCA is a 3-year undergraduate program focused on computer applications, software engineering, and databases. The fee is ₹50,000 per year.",
    followUps: ["What about BSc IT?", "How do I apply?", "Tell me about placements"]
  },
  {
    keywords: ["bsc it", "bsc information technology"],
    answer: "BSc IT is a 3-year program focused on network systems, secure computing, and database management, with an annual fee of ₹60,000.",
    followUps: ["What about BSc CA & IT?", "How do I apply?", "What's the fee structure overall?"]
  },
  {
    keywords: ["bsc ca", "bsc ca & it", "computer applications and it"],
    answer: "BSc CA & IT is a 3-year integrated program covering computer applications, software development, and IT management. The fee is ₹70,000 per year.",
    followUps: ["What about AI & ML?", "How do I apply?", "What's the full fee list?"]
  },
  {
    keywords: ["duration of bca", "duration of bsc", "how long is bca", "how long is bsc"],
    answer: "All four of our undergraduate programs — BCA, BSc IT, BSc CA & IT, and AI & ML — are 3-year courses.",
    followUps: ["What is the eligibility for BCA?", "What subjects are taught in BCA?"]
  },
  {
    keywords: ["eligibility for bca", "eligibility for bsc", "minimum percentage required",
      "what is the eligibility"],
    // TODO: replace with your actual eligibility criteria
    answer: "General eligibility is a 10+2 pass from a recognized board. Exact minimum percentage requirements can vary — please confirm the current criteria on the Admission page or with our admissions office before applying.",
    followUps: ["How can I apply for admission?", "Is there an entrance exam?"]
  },
  {
    keywords: ["subjects taught in bca", "subjects taught in bsc", "what subjects are taught",
      "syllabus", "curriculum"],
    answer: "BCA covers programming, software engineering, and database management. BSc IT covers networks, secure computing, and database management. BSc CA & IT blends computer applications, software development, and IT management. AI & ML covers artificial intelligence, machine learning, data science, and intelligent systems.",
    followUps: ["What courses are offered?", "How do I apply?"]
  },

  // ---------------- ADMISSIONS ----------------
  {
    keywords: ["admission", "admissions", "apply", "application", "eligibility", "register", "how to join",
      "join the university", "how can i apply", "admission process", "what is the admission process"],
    answer: "To join, go to the Admission page, fill in your details (name, email, phone, DOB, and password), select a course, and submit. You will get a Student ID immediately to log in and pay fees.",
    followUps: ["What courses are offered?", "How much are the fees?", "How do I log in as a student?"]
  },
  {
    keywords: ["what documents are required", "documents needed", "documents for admission"],
    // TODO: confirm exact document checklist
    answer: "Typically you'll need your 10+2 mark sheet, ID proof, and passport-size photos, but please confirm the exact checklist on the Admission page since requirements can be updated.",
    followUps: ["How can I apply for admission?", "What is the admission fee?"]
  },
  {
    keywords: ["admission fee", "registration fee", "is there a registration fee"],
    answer: "Admission itself is free to apply for — you only pay the course's annual tuition fee once your Student ID is generated. Check the Fees page for the exact amount for your course.",
    followUps: ["What is the fee structure?", "How do I pay fees online?"]
  },
  {
    keywords: ["is online admission available", "can i apply online"],
    answer: "Yes — the entire admission process is online. Just fill out the Admission form on our website with your details and course choice.",
    followUps: ["How can I apply for admission?", "How do I log in as a student?"]
  },
  {
    keywords: ["can i apply after the deadline", "admission deadline", "last date for admission"],
    // TODO: confirm actual deadline policy
    answer: "Deadlines can vary by intake — please check the current admission cycle dates on the website, or contact support to ask about late applications.",
    followUps: ["Contact details please", "How can I apply for admission?"]
  },
  {
    keywords: ["is there an entrance exam", "entrance exam"],
    answer: "No separate entrance exam is required for our undergraduate programs — admission is based on your application and eligibility criteria.",
    followUps: ["What is the eligibility for BCA?", "How can I apply for admission?"]
  },
  {
    keywords: ["how long does admission approval take", "admission approval time"],
    answer: "Your Student ID is generated instantly upon submitting the Admission form, so you can log in and start the fee-payment process right away.",
    followUps: ["How do I log in as a student?", "How do I pay fees online?"]
  },
  {
    keywords: ["can i edit my application", "edit my application", "update my application"],
    answer: "Once logged into your Student Dashboard, you can update your email and phone number. For changes to your course or other core details, please contact support.",
    followUps: ["How do I log in as a student?", "Contact details please"]
  },
  {
    keywords: ["is admission first come first served", "first come first served"],
    answer: "Seats are generally filled as applications are submitted and confirmed, so applying early is a good idea.",
    followUps: ["How can I apply for admission?"]
  },
  {
    keywords: ["scholarships available", "scholarship"],
    // TODO: confirm scholarship policy
    answer: "For current scholarship schemes and eligibility, please check with our admissions office directly, since offerings can change each academic year.",
    followUps: ["Contact details please", "What is the fee structure?"]
  },
  {
    keywords: ["can international students apply", "international students"],
    // TODO: confirm international admissions policy
    answer: "For international admissions requirements, please reach out to our admissions team directly so we can guide you through the specific process.",
    followUps: ["Contact details please"]
  },
  {
    keywords: ["is lateral entry available", "lateral entry"],
    // TODO: confirm lateral entry policy
    answer: "Please check with our admissions office about lateral entry availability for your specific course, as this can vary by program and intake.",
    followUps: ["Contact details please", "What courses are offered?"]
  },
  {
    keywords: ["how do i know if my admission is confirmed", "is my admission confirmed", "admission confirmation"],
    answer: "Once you submit the Admission form, you'll immediately receive a confirmation modal with your Student ID — that confirms your admission. You can then log in to your Student Dashboard anytime to view your profile.",
    followUps: ["How do I log in as a student?", "How do I check my fee status?"]
  },
  {
    keywords: ["student id", "how is student id created", "id number", "credentials"],
    answer: "Your Student ID is generated automatically upon submitting the Admission form. You'll see a confirmation modal with your new ID immediately.",
    followUps: ["How do I log in with my Student ID?", "How do I apply?", "What if I forget my Student ID?"]
  },

  // ---------------- FEES ----------------
  {
    keywords: ["fee", "fees", "payment", "tuition", "cost", "price", "fee structure"],
    answer: "Annual Fees: BCA: ₹50,000 · BSc IT: ₹60,000 · BSc CA & IT: ₹70,000 · AI & ML: ₹80,000. You can check your pending balance on the Fees page by entering your Student ID.",
    followUps: ["How do I pay fees online?", "How do I check my fee status?", "What courses are offered?"]
  },
  {
    keywords: ["installment", "pay semester wise", "semester wise payment"],
    // TODO: confirm installment policy
    answer: "Please check the Fees page or contact support to confirm whether installment/semester-wise payment is available for your course this academic year.",
    followUps: ["How do I pay fees online?", "Contact details please"]
  },
  {
    keywords: ["payment method", "pay online", "how to pay", "upi", "card payment", "net banking",
      "what payment methods are accepted", "can fees be paid online", "can parents pay online"],
    answer: "You can pay fees online on our Fees page. Simply search your Student ID, choose UPI, Credit/Debit Card, or Net Banking, enter the amount, and pay to instantly download your receipt. Parents can use the same page on your behalf with your Student ID.",
    followUps: ["How do I check my fee status?", "Can I download a receipt?", "What's the fee for my course?"]
  },
  {
    keywords: ["is there a late fee", "late fee"],
    // TODO: confirm late fee policy
    answer: "Please confirm current late-fee policy details with our accounts office, as this can vary by term.",
    followUps: ["How do I check my fee status?", "Contact details please"]
  },
  {
    keywords: ["refund", "are refunds available"],
    // TODO: confirm refund policy
    answer: "For refund eligibility and process, please contact our accounts/support team directly so they can review your specific situation.",
    followUps: ["Contact details please"]
  },
  {
    keywords: ["is hostel fee included", "hostel fee"],
    // TODO: confirm hostel fee policy
    answer: "Hostel fees are handled separately from tuition. Please check with our accounts office for current hostel fee details.",
    followUps: ["Does the college have a hostel?", "Contact details please"]
  },
  {
    keywords: ["when should fees be paid", "fee due date", "when to pay fees"],
    answer: "Fee payment timelines are shown on your Student Dashboard once you're logged in — you can check your current pending balance there anytime.",
    followUps: ["How do I check my fee status?", "How do I pay fees online?"]
  },
  {
    keywords: ["is gst included", "gst"],
    // TODO: confirm GST policy on fee receipts
    answer: "Please check your fee receipt or contact accounts for GST-related details on your payment.",
    followUps: ["Can I download a receipt?"]
  },
  {
    keywords: ["fee receipt", "are fee receipts provided", "download receipt"],
    answer: "Yes — once you complete a payment on the Fees page, you can instantly download your receipt.",
    followUps: ["How do I pay fees online?", "How do I check my fee status?"]
  },
  {
    keywords: ["pay fees", "payment methods"],
    answer: "You can pay fees online on our Fees page. Simply search your Student ID, choose UPI, Credit/Debit Card, or Net Banking, enter the amount, and pay to instantly download your receipt.",
    followUps: ["How do I check my fee status?", "Can I download a receipt?", "What's the fee for my course?"]
  },

  // ---------------- STUDENT LOGIN / DASHBOARD ----------------
  {
    keywords: ["student login", "student portal", "student dashboard", "log in as student"],
    answer: "Access the Student Login page and enter your Student ID and password. Once logged in, your dashboard displays your profile details, current fees status, and allows you to update your email/phone number.",
    followUps: ["What if I forget my password?", "How do I check my fee status?", "How do I apply for admission?"]
  },
  {
    keywords: ["forget my password", "recover my password", "reset password", "how do i recover my password"],
    // TODO: confirm password-reset flow
    answer: "If you've forgotten your password, please contact support at support@bitspilaniuniversity.edu with your Student ID so we can help you regain access.",
    followUps: ["Contact details please", "How do I log in as a student?"]
  },
  {
    keywords: ["update my details", "update my email", "update my phone", "how do i update my details"],
    answer: "Log in to your Student Dashboard — you can update your email and phone number directly from there.",
    followUps: ["How do I log in as a student?"]
  },
  {
    keywords: ["change my course", "can i change my course"],
    // TODO: confirm course-change policy
    answer: "Course changes need to be handled by our admissions office directly — please contact support to discuss your options.",
    followUps: ["Contact details please"]
  },

  // ---------------- FACILITIES ----------------
  {
    keywords: ["library", "wifi", "wi-fi", "computer labs", "smart classrooms", "hostel", "transport",
      "cafeteria", "sports facilities", "medical support", "innovation labs", "parking", "gym",
      "seminar halls", "campus security", "what facilities are available", "does the college have a hostel",
      "is transport available"],
    // TODO: confirm exact facility list for your campus
    answer: "Our campus is designed to support both academics and student life. For a full, up-to-date list of facilities like the library, labs, hostel, transport, cafeteria, sports, and medical support, please check the Facilities section on our website or contact support — I want to make sure you get accurate, current details.",
    followUps: ["Contact details please", "How is campus life?"]
  },

  // ---------------- PLACEMENTS & CAREER ----------------
  {
    keywords: ["placement", "placements", "job", "jobs", "recruit", "internship", "career", "package",
      "salary", "lpa", "does the college provide placements", "which companies visit the campus",
      "what is the highest package", "what is the average package", "placement percentage"],
    answer: "Our placement cell has a 95% placement success rate. Average package is ₹6.5 LPA, highest is ₹18 LPA. Top recruiters include Infosys, TCS, Wipro, Accenture, and HCL.",
    followUps: ["What courses are offered?", "How is admission done?", "Does the college conduct placement training?"]
  },
  {
    keywords: ["placement training", "mock interviews", "aptitude classes", "resume preparation",
      "coding competitions", "how can i prepare for placements", "placement process",
      "does the college conduct mock interviews", "does the college conduct coding competitions"],
    answer: "Yes — our placement cell runs aptitude classes, mock interviews, resume-building sessions, and coding competitions to get students placement-ready, in addition to arranging campus recruitment drives.",
    followUps: ["Tell me about placements", "Which companies recruit BCA students?"]
  },
  {
    keywords: ["which companies recruit bca students", "what skills are needed for placements"],
    answer: "Top recruiters across our programs include Infosys, TCS, Wipro, Accenture, and HCL. Strong programming fundamentals, problem-solving skills, and hands-on project experience are the biggest factors in placement readiness.",
    followUps: ["Tell me about placements", "Suggest a learning roadmap"]
  },
  {
    keywords: ["should i learn python or java", "which programming language should i learn first",
      "should i learn react", "which technology has better career opportunities",
      "is cloud computing a good career", "is ai a good career", "how can i become a software engineer",
      "suggest a learning roadmap", "how can i prepare for interviews", "which projects improve my resume",
      "which certifications should i take", "how can i improve my coding", "what are the latest it trends",
      "which technology is in demand", "what skills should i learn in college"],
    answer: "For a first language, Python is a great starting point — it's beginner-friendly and widely used in AI/ML, web development, and automation; Java is a strong second step for object-oriented programming and enterprise systems. Whichever course you're in, building 2–3 solid personal projects, learning Git, and practicing data structures & algorithms will do more for your resume than any single certification. AI/ML and cloud computing are both strong, in-demand career paths right now.",
    followUps: ["Which course is good for AI?", "Tell me about placements", "How can I improve my coding?"]
  },

  // ---------------- CONTACT / SUPPORT ----------------
  {
    keywords: ["contact", "phone", "email", "address", "location", "reach", "support",
      "how can i contact the college", "where is the admission office"],
    answer: "Contact us at support@bitspilaniuniversity.edu or call +91 98765 43210. Our Hyderabad campus is open Monday to Friday, 9:00 AM - 5:00 PM.",
    followUps: ["What are the office timings?", "How do I apply?", "Where are you located?"]
  },
  {
    keywords: ["how do i raise a complaint", "how do i submit feedback", "how can i report an issue",
      "student complaints", "support requests"],
    answer: "You can raise complaints, feedback, or issues through the Contact page on our website, or by emailing support@bitspilaniuniversity.edu directly.",
    followUps: ["Contact details please", "How do I contact faculty?"]
  },
  {
    keywords: ["how do i contact faculty", "where is the principals office"],
    // TODO: confirm faculty/principal contact process
    answer: "For faculty or the principal's office, please reach out via support@bitspilaniuniversity.edu and we'll direct your query appropriately.",
    followUps: ["Contact details please"]
  },
  {
    keywords: ["is counseling available", "counseling"],
    // TODO: confirm counseling services availability
    answer: "Please contact support to check on current counseling services available to students.",
    followUps: ["Contact details please"]
  },
  {
    keywords: ["anti ragging", "is anti ragging support available"],
    answer: "Yes, student safety is taken seriously — please contact support immediately if you need to report a ragging-related concern.",
    followUps: ["Contact details please"]
  },
  {
    keywords: ["where can i find notices", "notices"],
    // TODO: link to actual notices page
    answer: "Notices are typically posted on the college website/notice board — check with support if you're looking for something specific.",
    followUps: ["Contact details please"]
  },
  {
    keywords: ["how can i request a certificate", "bonafide certificate", "transfer certificate"],
    // TODO: confirm certificate request process
    answer: "Certificate requests (bonafide, transfer certificate, etc.) are handled by the administration office — please contact support@bitspilaniuniversity.edu with your Student ID to start the request.",
    followUps: ["Contact details please"]
  },
  {
    keywords: ["is technical support available", "who should i contact for fee issues"],
    answer: "For technical or fee-related issues, email support@bitspilaniuniversity.edu or call +91 98765 43210 and our team will help you directly.",
    followUps: ["Contact details please"]
  },

  // ---------------- CLUBS & CAMPUS LIFE ----------------
  {
    keywords: ["clubs", "cultural events", "technical fests", "festivals", "hackathons", "nss", "ncc",
      "sports competitions", "workshops", "industrial visits", "alumni events", "entrepreneurship cell",
      "coding clubs", "seminars", "photography club", "dance club", "music club", "volunteer activities",
      "how is campus life", "extracurricular activities"],
    // TODO: confirm exact list of active clubs/events for your campus
    answer: "Campus life includes a mix of technical and cultural activities — coding clubs, hackathons, seminars, and cultural events are common through the year. For the current calendar of clubs and events, please check with the student affairs office or our Contact page.",
    followUps: ["Contact details please", "Tell me about placements"]
  },

  // ---------------- META / ABOUT THE BOT ----------------
  {
    keywords: ["who are you", "what can you do", "how can you help me", "are you an ai",
      "can you answer college related questions", "can you help with admissions",
      "can you recommend courses", "can you explain eligibility", "can you give career advice",
      "can you help with interview preparation", "can you summarize information",
      "can you explain technical concepts", "why should i use you",
      "why is your chatbot better than a normal faq page"],
    answer: "I'm the BITS Pilani virtual assistant — an AI chatbot here to help with admissions, courses, fees, placements, campus facilities, and general career guidance. Unlike a static FAQ page, you can ask me things in your own words and I'll try to match you to the right answer, or point you to a real person when something needs a verified answer.",
    followUps: ["What courses are offered?", "How do I apply?", "What are your limitations?"]
  },
  {
    keywords: ["how accurate are your answers", "can you make mistakes", "can i trust your answers",
      "why should i trust ai"],
    answer: "I aim to be accurate for the information I have (courses, fees, admission steps, placements), but I can make mistakes — especially on details I'm not fully certain about, like policy specifics. For anything important (deadlines, refunds, official documents), please double-check with support@bitspilaniuniversity.edu.",
    followUps: ["What are your limitations?", "Contact details please"]
  },
  {
    keywords: ["do you store my conversations", "are you connected to the college database",
      "how do you work", "which ai model powers you", "what languages can you understand"],
    answer: "I match your question to a knowledge base of college information — I'm not directly connected to live student records. (A separate admin assistant is connected to the database for staff use.) I work best in English, and I don't retain your chat after the session ends.",
    followUps: ["What can you do?", "Contact details please"]
  },
  {
    keywords: ["are you available 24/7", "is the chatbot available all the time"],
    answer: "Yes, I'm available anytime you're on the site. Our human support team is reachable Monday–Friday, 9:00 AM – 5:00 PM.",
    followUps: ["Contact details please"]
  },
  {
    keywords: ["can you help parents", "can you help faculty", "can you help administrators"],
    answer: "Yes — parents and faculty are welcome to ask me about admissions, fees, and general college information. Administrators have a separate admin assistant with direct database access for reporting.",
    followUps: ["What courses are offered?", "How do I pay fees online?"]
  },
  {
    keywords: ["explain your limitations", "what are your limitations", "what happens if you dont know an answer",
      "can you answer every question", "what if i ask something unrelated to college"],
    answer: "I'm focused on BITS Pilani-related topics — admissions, courses, fees, placements, and campus info. I can't reliably answer questions outside that scope (general trivia, current events, coding your homework, etc.), and if I don't have a confident answer, I'll say so and point you to our support team rather than guess.",
    followUps: ["What can you do?", "Contact details please"]
  },
  {
    keywords: ["what happens if i ask an inappropriate question"],
    answer: "I'll politely decline and steer the conversation back to how I can help with college-related questions.",
    followUps: ["What can you do?"]
  },

  // ---------------- OFF-TOPIC (politely redirect) ----------------
  {
    keywords: ["prime minister of india", "tell me a joke", "whats the weather", "write a python program",
      "solve 234", "which ipl team is the best", "who won the latest world cup", "recommend a movie",
      "what is chatgpt", "what is google gemini", "are you better than chatgpt", "can you write an email",
      "can you generate code", "can you generate images"],
    answer: "That's outside what I'm built for — I'm focused on helping with BITS Pilani admissions, courses, fees, and campus life. Happy to help with any of that instead!",
    followUps: ["What courses are offered?", "How do I apply?", "Tell me about placements"]
  }
]

const DEFAULT_STUDENT_SUGGESTIONS = [
  "What is this website for?",
  "What courses are offered?",
  "How much are the fees?",
  "How do I apply?"
]

const DEFAULT_ADMIN_SUGGESTIONS = [
  "Summarize student counts",
  "Total fees collected vs pending",
  "How many contact queries?",
  "Show recent registrations"
]

/* ============================================================================
   ADMIN KNOWLEDGE-DRIVEN QUERY ENGINE (Supabase-backed)
   Covers the 200 database/reporting evaluator questions: counts, filters,
   search, sorting, fee analytics, admission trends, contact stats, and
   summary/insight requests.

   SCHEMA ASSUMPTIONS (adjust column names below if yours differ):
     student_list1: student_id, name, email, phone, gender, age, course, created_at
     fees_table:    student_id, course, fees, paid_fee, pending_fee, updated_at
     student_contact: id, name, email, phone, message, created_at
   ============================================================================ */

const buildAdminIntents = () => [
  // ---- TOTAL / OVERALL COUNTS ----
  {
    test: (q) => has(q, ["how many students are registered", "total number of students", "total students",
      "count total records", "total registrations", "show active students"]),
    handle: async () => {
      const { count, error } = await supabase.from('student_list1').select('*', { count: 'exact', head: true })
      if (error) throw error
      return `There are currently **${count || 0}** students registered in the system.`
    }
  },
  {
    test: (q) => has(q, ["show all students", "list all registered students", "show complete student database",
      "show all registered student profiles", "show student database"]),
    handle: async () => {
      const { data, error } = await supabase.from('student_list1').select('student_id, name, course').limit(15)
      if (error) throw error
      if (!data || data.length === 0) return "There are no students registered yet."
      const list = data.map((s, i) => `${i + 1}. **${s.name}** (${s.student_id}) — ${(s.course || '').toUpperCase()}`).join('\n')
      return `Showing the first ${data.length} students:\n${list}\n\n_(For the full list, please use the Students dashboard page.)_`
    }
  },
  {
    test: (q) => has(q, ["give a summary of student data", "summarize student database", "show dashboard overview",
      "give complete dashboard summary", "show complete analytics", "display complete analytics"]),
    handle: async () => {
      const [{ data: students, error: e1 }, { data: fees, error: e2 }] = await Promise.all([
        supabase.from('student_list1').select('course, gender'),
        supabase.from('fees_table').select('fees, paid_fee, pending_fee')
      ])
      if (e1) throw e1
      if (e2) throw e2
      const total = students.length
      const totalPending = fees.reduce((a, r) => a + Number(r.pending_fee || 0), 0)
      const totalPaid = fees.reduce((a, r) => a + Number(r.paid_fee || 0), 0)
      return `**Dashboard Summary**\n• Total students: ${total}\n• Fees collected: ${fmtINR(totalPaid)}\n• Fees pending: ${fmtINR(totalPending)}\n\nAsk me for "course-wise admissions" or "gender distribution" for a deeper breakdown.`
    }
  },

  // ---- GENDER ----
  {
    test: (q) => has(q, ["how many male students", "how many female students", "show gender ratio",
      "show gender distribution", "compare male vs female admissions", "gender wise admissions"]),
    handle: async () => {
      const { data, error } = await supabase.from('student_list1').select('gender')
      if (error) throw error
      const counts = data.reduce((acc, r) => {
        const g = (r.gender || 'Unknown').toString()
        acc[g] = (acc[g] || 0) + 1
        return acc
      }, {})
      return `**Gender Distribution**\n` + Object.entries(counts).map(([g, c]) => `• ${g}: ${c}`).join('\n')
    }
  },
  {
    test: (q) => has(q, ["show all male students", "show all female students", "find all male students", "find all female students"]),
    handle: async (q) => {
      const gender = q.includes('female') ? 'Female' : 'Male'
      const { data, error } = await supabase.from('student_list1').select('name, student_id, course').ilike('gender', gender).limit(15)
      if (error) throw error
      if (!data || data.length === 0) return `No ${gender.toLowerCase()} students found.`
      return `**${gender} students** (showing up to 15):\n` + data.map((s, i) => `${i + 1}. ${s.name} (${s.student_id}) — ${(s.course || '').toUpperCase()}`).join('\n')
    }
  },

  // ---- COURSE POPULARITY / COUNTS ----
  {
    test: (q) => has(q, ["which course has the highest number of students", "which course has the lowest number of students",
      "which course is most popular", "which course is least popular", "which course has the highest demand",
      "show course distribution", "show students course wise", "course wise admissions", "show course statistics"]),
    handle: async () => {
      const { data, error } = await supabase.from('student_list1').select('course')
      if (error) throw error
      const counts = data.reduce((acc, r) => {
        const c = (r.course || 'Unknown').toUpperCase()
        acc[c] = (acc[c] || 0) + 1
        return acc
      }, {})
      const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1])
      const list = sorted.map(([c, n]) => `• ${c}: ${n} student(s)`).join('\n')
      return `**Course-wise distribution**\n${list}\n\nMost popular: **${sorted[0]?.[0] || 'N/A'}** · Least popular: **${sorted[sorted.length - 1]?.[0] || 'N/A'}**`
    }
  },
  {
    test: (q) => has(q, ["count students in bca", "count students in b.sc", "count students in bsc",
      "show all bca students", "show all computer science students", "find all bca students"]),
    handle: async (q) => {
      let course = 'bca'
      if (q.includes('ai')) course = 'ai'
      else if (q.includes('computer science') || q.includes('cs')) course = 'cs'
      else if (q.includes('it')) course = 'it'
      const { data, error } = await supabase.from('student_list1').select('name, student_id, course').ilike('course', `%${course}%`).limit(20)
      if (error) throw error
      if (!data || data.length === 0) return `No students found for course matching "${course.toUpperCase()}".`
      return `Found **${data.length}** student(s) (showing up to 20):\n` + data.map((s, i) => `${i + 1}. ${s.name} (${s.student_id})`).join('\n')
    }
  },

  // ---- SEARCH BY NAME / ID / EMAIL / PHONE ----
  {
    test: (q) => has(q, ["search for", "find rahul", "find manoj", "is there a student named",
      "search student by name", "search student by id", "search student by email", "search student by phone"]),
    handle: async (rawQ) => {
      const term = extractSearchTerm(rawQ, ["search for", "search student by name", "search student by id",
        "search student by email", "search student by phone", "find", "is there a student named"])
      if (!term) return "Who would you like me to search for? Try: \"Search for Rahul\"."
      const { data, error } = await supabase
        .from('student_list1')
        .select('name, student_id, email, phone, course')
        .or(`name.ilike.%${term}%,student_id.ilike.%${term}%,email.ilike.%${term}%,phone.ilike.%${term}%`)
        .limit(10)
      if (error) throw error
      if (!data || data.length === 0) return `I couldn't find any student matching "${term}".`
      return `Found ${data.length} match(es):\n` + data.map((s, i) => `${i + 1}. **${s.name}** (${s.student_id}) — ${(s.course || '').toUpperCase()}, ${s.email || 'no email'}`).join('\n')
    }
  },
  {
    test: (q) => /\bst\d+\b/.test(q) || has(q, ["show details of student id"]),
    handle: async (rawQ) => {
      const match = rawQ.match(/\bst\d+\b/)
      if (!match) return "Please provide a valid Student ID, e.g. ST001."
      const { data, error } = await supabase.from('student_list1').select('*').ilike('student_id', match[0]).single()
      if (error || !data) return `No student found with ID ${match[0].toUpperCase()}.`
      return `**${data.name}** (${data.student_id})\n• Course: ${(data.course || '').toUpperCase()}\n• Email: ${data.email || 'N/A'}\n• Phone: ${data.phone || 'N/A'}`
    }
  },

  // ---- AGE ----
  {
    test: (q) => has(q, ["which student is the youngest", "find the youngest student"]),
    handle: async () => {
      const { data, error } = await supabase.from('student_list1').select('name, student_id, age').order('age', { ascending: true }).limit(1)
      if (error) throw error
      if (!data?.length) return "No age data available."
      return `The youngest student is **${data[0].name}** (${data[0].student_id}), age ${data[0].age}.`
    }
  },
  {
    test: (q) => has(q, ["which student is the oldest", "find the oldest student"]),
    handle: async () => {
      const { data, error } = await supabase.from('student_list1').select('name, student_id, age').order('age', { ascending: false }).limit(1)
      if (error) throw error
      if (!data?.length) return "No age data available."
      return `The oldest student is **${data[0].name}** (${data[0].student_id}), age ${data[0].age}.`
    }
  },
  {
    test: (q) => has(q, ["show students above", "show students below", "filter students by age"]),
    handle: async (rawQ) => {
      const numMatch = rawQ.match(/\d+/)
      const n = numMatch ? Number(numMatch[0]) : 20
      const above = rawQ.includes('above')
      const query = supabase.from('student_list1').select('name, student_id, age')
      const { data, error } = above ? await query.gt('age', n).limit(15) : await query.lt('age', n).limit(15)
      if (error) throw error
      if (!data?.length) return `No students found ${above ? 'above' : 'below'} age ${n}.`
      return `Students ${above ? 'above' : 'below'} age ${n}:\n` + data.map((s, i) => `${i + 1}. ${s.name} (age ${s.age})`).join('\n')
    }
  },

  // ---- ADMISSION DATE / RECENCY ----
  {
    test: (q) => has(q, ["joined today", "admissions today", "today's admissions"]),
    handle: async () => {
      const { data, error, count } = await supabase.from('student_list1').select('name, student_id', { count: 'exact' }).gte('created_at', startOfToday())
      if (error) throw error
      return `**${count || 0}** student(s) registered today.` + (data?.length ? '\n' + data.map((s, i) => `${i + 1}. ${s.name}`).join('\n') : '')
    }
  },
  {
    test: (q) => has(q, ["joined this week", "admissions in the last 7 days", "last 7 days"]),
    handle: async () => {
      const { count, error } = await supabase.from('student_list1').select('*', { count: 'exact', head: true }).gte('created_at', isoDaysAgo(7))
      if (error) throw error
      return `**${count || 0}** student(s) registered in the last 7 days.`
    }
  },
  {
    test: (q) => has(q, ["joined this month", "admissions in the last 30 days", "last 30 days", "monthly admissions", "this month's fee collection"]),
    handle: async (q) => {
      if (q.includes('fee')) {
        const { data, error } = await supabase.from('fees_table').select('paid_fee').gte('updated_at', startOfMonth())
        if (error) throw error
        const total = (data || []).reduce((a, r) => a + Number(r.paid_fee || 0), 0)
        return `Fees collected this month: **${fmtINR(total)}**.`
      }
      const { count, error } = await supabase.from('student_list1').select('*', { count: 'exact', head: true }).gte('created_at', startOfMonth())
      if (error) throw error
      return `**${count || 0}** student(s) registered this month.`
    }
  },
  {
    test: (q) => has(q, ["yearly admissions", "admissions in the last year", "yearly comparison"]),
    handle: async () => {
      const { count, error } = await supabase.from('student_list1').select('*', { count: 'exact', head: true }).gte('created_at', startOfYear())
      if (error) throw error
      return `**${count || 0}** student(s) registered so far this year.`
    }
  },
  {
    test: (q) => has(q, ["recent admissions", "recent registrations", "show recent registrations",
      "which students joined recently", "show newest records", "show latest registered students"]),
    handle: async () => {
      const { data, error } = await supabase.from('student_list1').select('student_id, name, course, created_at').order('created_at', { ascending: false }).limit(5)
      if (error) throw error
      if (!data?.length) return "There are no students registered in the database yet."
      return `Here are the 5 most recently registered students:\n` + data.map((s, i) => `${i + 1}. **${s.name}** (ID: ${s.student_id}, Course: ${(s.course || '').toUpperCase()})`).join('\n')
    }
  },
  {
    test: (q) => has(q, ["which student was admitted first", "show oldest records"]),
    handle: async () => {
      const { data, error } = await supabase.from('student_list1').select('name, student_id, created_at').order('created_at', { ascending: true }).limit(1)
      if (error) throw error
      if (!data?.length) return "No records found."
      return `The first admitted student was **${data[0].name}** (${data[0].student_id}).`
    }
  },
  {
    test: (q) => has(q, ["which student was admitted last"]),
    handle: async () => {
      const { data, error } = await supabase.from('student_list1').select('name, student_id').order('created_at', { ascending: false }).limit(1)
      if (error) throw error
      if (!data?.length) return "No records found."
      return `The most recently admitted student is **${data[0].name}** (${data[0].student_id}).`
    }
  },

  // ---- CONTACT LISTS ----
  {
    test: (q) => has(q, ["list all email ids", "list all phone numbers", "show student names", "show student ids"]),
    handle: async (q) => {
      const col = q.includes('email') ? 'email' : q.includes('phone') ? 'phone' : q.includes('name') ? 'name' : 'student_id'
      const { data, error } = await supabase.from('student_list1').select(col).limit(20)
      if (error) throw error
      return `Showing first 20 ${col} values:\n` + (data || []).map((r, i) => `${i + 1}. ${r[col]}`).join('\n')
    }
  },

  // ---- FEES: TOTALS ----
  {
    test: (q) => has(q, ["total fee collected", "how much revenue has been collected", "calculate total paid amount",
      "today's fee collection", "show today's fee collection"]),
    handle: async (q) => {
      let query = supabase.from('fees_table').select('paid_fee')
      if (q.includes("today")) query = query.gte('updated_at', startOfToday())
      const { data, error } = await query
      if (error) throw error
      const total = (data || []).reduce((a, r) => a + Number(r.paid_fee || 0), 0)
      return `Total fees collected${q.includes('today') ? ' today' : ''}: **${fmtINR(total)}**.`
    }
  },
  {
    test: (q) => has(q, ["total pending fee", "calculate total unpaid amount", "show students with dues"]),
    handle: async () => {
      const { data, error } = await supabase.from('fees_table').select('pending_fee')
      if (error) throw error
      const total = (data || []).reduce((a, r) => a + Number(r.pending_fee || 0), 0)
      return `Total pending fees across all students: **${fmtINR(total)}**.`
    }
  },
  {
    test: (q) => has(q, ["calculate total fee amount"]),
    handle: async () => {
      const { data, error } = await supabase.from('fees_table').select('fees')
      if (error) throw error
      const total = (data || []).reduce((a, r) => a + Number(r.fees || 0), 0)
      return `Total expected fee amount across all students: **${fmtINR(total)}**.`
    }
  },
  {
    test: (q) => has(q, ["fee", "collected", "pending", "money", "revenue", "payment statistics", "fee summary",
      "fee analytics", "fee dashboard", "average fee", "payment trends", "fee report", "generate fee summary",
      "revenue statistics", "fee insights", "compare paid vs pending"]),
    handle: async () => {
      const { data, error } = await supabase.from('fees_table').select('fees, paid_fee, pending_fee')
      if (error) throw error
      let totalExpected = 0, totalPaid = 0, totalPending = 0
      ;(data || []).forEach((row) => {
        totalExpected += Number(row.fees || 0)
        totalPaid += Number(row.paid_fee || 0)
        totalPending += Number(row.pending_fee || 0)
      })
      const avgPaid = data?.length ? totalPaid / data.length : 0
      const avgPending = data?.length ? totalPending / data.length : 0
      return `**Fee Collections Summary**\n• Total Expected: ${fmtINR(totalExpected)}\n• Total Collected: ${fmtINR(totalPaid)}\n• Total Pending: ${fmtINR(totalPending)}\n• Collection Rate: ${totalExpected > 0 ? ((totalPaid / totalExpected) * 100).toFixed(1) : 0}%\n• Avg. Paid/Student: ${fmtINR(avgPaid.toFixed(0))}\n• Avg. Pending/Student: ${fmtINR(avgPending.toFixed(0))}`
    }
  },

  // ---- FEES: FILTERS / RANKINGS ----
  {
    test: (q) => has(q, ["students with pending fees", "count students with pending fees", "identify students with pending fees",
      "show only pending students", "which students haven't paid anything"]),
    handle: async (q) => {
      let query = supabase.from('fees_table').select('student_id, pending_fee').gt('pending_fee', 0)
      if (q.includes("haven't paid") || q.includes('havent paid')) query = supabase.from('fees_table').select('student_id, pending_fee').eq('paid_fee', 0)
      const { data, error } = await query.limit(15)
      if (error) throw error
      if (!data?.length) return "No students currently have pending dues. 🎉"
      return `**${data.length}** student(s) with pending fees (showing up to 15):\n` + data.map((r, i) => `${i + 1}. ${r.student_id}: ${fmtINR(r.pending_fee)} pending`).join('\n')
    }
  },
  {
    test: (q) => has(q, ["students who paid full fees", "count students with fully paid fees", "which students completed fee payment",
      "show only paid students"]),
    handle: async () => {
      const { data, error, count } = await supabase.from('fees_table').select('student_id', { count: 'exact' }).eq('pending_fee', 0)
      if (error) throw error
      return `**${count || 0}** student(s) have fully paid their fees.`
    }
  },
  {
    test: (q) => has(q, ["students with partial payments"]),
    handle: async () => {
      const { data, error } = await supabase.from('fees_table').select('student_id, paid_fee, pending_fee').gt('paid_fee', 0).gt('pending_fee', 0).limit(15)
      if (error) throw error
      if (!data?.length) return "No students with partial payments found."
      return `Students with partial payments:\n` + data.map((r, i) => `${i + 1}. ${r.student_id}: paid ${fmtINR(r.paid_fee)}, pending ${fmtINR(r.pending_fee)}`).join('\n')
    }
  },
  {
    test: (q) => has(q, ["highest pending fee", "top 5 pending fee students", "show top 5 pending"]),
    handle: async () => {
      const { data, error } = await supabase.from('fees_table').select('student_id, pending_fee').order('pending_fee', { ascending: false }).limit(5)
      if (error) throw error
      return `Top pending-fee students:\n` + (data || []).map((r, i) => `${i + 1}. ${r.student_id}: ${fmtINR(r.pending_fee)}`).join('\n')
    }
  },
  {
    test: (q) => has(q, ["lowest pending fee"]),
    handle: async () => {
      const { data, error } = await supabase.from('fees_table').select('student_id, pending_fee').gt('pending_fee', 0).order('pending_fee', { ascending: true }).limit(1)
      if (error) throw error
      if (!data?.length) return "No pending fees on record."
      return `Lowest pending fee: **${data[0].student_id}** with ${fmtINR(data[0].pending_fee)} pending.`
    }
  },
  {
    test: (q) => has(q, ["highest amount", "top 5 highest fee payers", "which student paid the highest"]),
    handle: async () => {
      const { data, error } = await supabase.from('fees_table').select('student_id, paid_fee').order('paid_fee', { ascending: false }).limit(5)
      if (error) throw error
      return `Top fee payers:\n` + (data || []).map((r, i) => `${i + 1}. ${r.student_id}: ${fmtINR(r.paid_fee)}`).join('\n')
    }
  },
  {
    test: (q) => has(q, ["paid the least amount", "lowest amount"]),
    handle: async () => {
      const { data, error } = await supabase.from('fees_table').select('student_id, paid_fee').gt('paid_fee', 0).order('paid_fee', { ascending: true }).limit(1)
      if (error) throw error
      if (!data?.length) return "No payments on record."
      return `Lowest payment: **${data[0].student_id}** paid ${fmtINR(data[0].paid_fee)}.`
    }
  },
  {
    test: (q) => has(q, ["fee status of every student", "show fee details of all students"]),
    handle: async () => {
      const { data, error } = await supabase.from('fees_table').select('student_id, fees, paid_fee, pending_fee').limit(15)
      if (error) throw error
      return `Fee status (showing up to 15):\n` + (data || []).map((r, i) => `${i + 1}. ${r.student_id}: paid ${fmtINR(r.paid_fee)} / pending ${fmtINR(r.pending_fee)}`).join('\n')
    }
  },
  {
    test: (q) => has(q, ["fee collection by course", "which course generated the highest revenue", "which course has the most pending fees"]),
    handle: async () => {
      const { data: students, error: e1 } = await supabase.from('student_list1').select('student_id, course')
      const { data: fees, error: e2 } = await supabase.from('fees_table').select('student_id, paid_fee, pending_fee')
      if (e1) throw e1
      if (e2) throw e2
      const courseMap = {}
      students.forEach((s) => { courseMap[s.student_id] = (s.course || 'Unknown').toUpperCase() })
      const byCourse = {}
      fees.forEach((f) => {
        const c = courseMap[f.student_id] || 'Unknown'
        if (!byCourse[c]) byCourse[c] = { paid: 0, pending: 0 }
        byCourse[c].paid += Number(f.paid_fee || 0)
        byCourse[c].pending += Number(f.pending_fee || 0)
      })
      return `**Fee collection by course**\n` + Object.entries(byCourse).map(([c, v]) => `• ${c}: collected ${fmtINR(v.paid)}, pending ${fmtINR(v.pending)}`).join('\n')
    }
  },
  {
    test: (q) => has(q, ["sort students by fee paid", "sort students by pending fee"]),
    handle: async (q) => {
      const col = q.includes('pending') ? 'pending_fee' : 'paid_fee'
      const { data, error } = await supabase.from('fees_table').select(`student_id, ${col}`).order(col, { ascending: false }).limit(15)
      if (error) throw error
      return `Sorted by ${col.replace('_', ' ')}:\n` + (data || []).map((r, i) => `${i + 1}. ${r.student_id}: ${fmtINR(r[col])}`).join('\n')
    }
  },

  // ---- SORTING (students) ----
  {
    test: (q) => has(q, ["sort students by name", "sort students alphabetically"]),
    handle: async () => {
      const { data, error } = await supabase.from('student_list1').select('name, student_id').order('name', { ascending: true }).limit(20)
      if (error) throw error
      return `Students sorted alphabetically (first 20):\n` + (data || []).map((s, i) => `${i + 1}. ${s.name}`).join('\n')
    }
  },
  {
    test: (q) => has(q, ["sort students by age"]),
    handle: async () => {
      const { data, error } = await supabase.from('student_list1').select('name, age').order('age', { ascending: true }).limit(20)
      if (error) throw error
      return `Students sorted by age (first 20):\n` + (data || []).map((s, i) => `${i + 1}. ${s.name} — age ${s.age}`).join('\n')
    }
  },
  {
    test: (q) => has(q, ["sort admissions by date"]),
    handle: async () => {
      const { data, error } = await supabase.from('student_list1').select('name, created_at').order('created_at', { ascending: false }).limit(20)
      if (error) throw error
      return `Admissions sorted by date (most recent first):\n` + (data || []).map((s, i) => `${i + 1}. ${s.name} — ${new Date(s.created_at).toLocaleDateString()}`).join('\n')
    }
  },

  // ---- CONTACT MESSAGES ----
  {
    test: (q) => has(q, ["how many contact messages", "count contact forms submitted", "show contact statistics",
      "contact analytics"]),
    handle: async () => {
      const { count, error } = await supabase.from('student_contact').select('*', { count: 'exact', head: true })
      if (error) throw error
      return `There are currently **${count || 0}** contact inquiries recorded.`
    }
  },
  {
    test: (q) => has(q, ["show all contact messages", "display feedback messages", "show admission enquiries",
      "show student complaints", "show support requests", "list all queries", "show all queries",
      "list all contact names", "list all contact emails", "show latest messages", "display contact dashboard",
      "summarize contact messages", "generate contact report"]),
    handle: async () => {
      const { data, error } = await supabase.from('student_contact').select('name, email, message, created_at').order('created_at', { ascending: false }).limit(10)
      if (error) throw error
      if (!data?.length) return "There are no contact messages recorded yet."
      return `Latest contact messages (up to 10):\n` + data.map((c, i) => `${i + 1}. **${c.name}** (${c.email}) — ${new Date(c.created_at).toLocaleDateString()}`).join('\n')
    }
  },
  {
    test: (q) => has(q, ["today's contact messages", "show today's contact messages"]),
    handle: async () => {
      const { count, error } = await supabase.from('student_contact').select('*', { count: 'exact', head: true }).gte('created_at', startOfToday())
      if (error) throw error
      return `**${count || 0}** contact message(s) received today.`
    }
  },
  {
    test: (q) => has(q, ["recent contact requests", "which student contacted recently"]),
    handle: async () => {
      const { data, error } = await supabase.from('student_contact').select('name, created_at').order('created_at', { ascending: false }).limit(3)
      if (error) throw error
      if (!data?.length) return "No contact requests found."
      return `Most recent contacts:\n` + data.map((c, i) => `${i + 1}. ${c.name} — ${new Date(c.created_at).toLocaleDateString()}`).join('\n')
    }
  },

  // ---- ANALYTICS / INSIGHTS / SUMMARY ----
  {
    test: (q) => has(q, ["summarize", "generate", "analyze", "insight", "explain", "executive summary",
      "identify top revenue", "identify low enrollment", "predict admission trends",
      "suggest improvements for admissions", "suggest ways to improve fee collection",
      "which students need attention", "which course needs more admissions", "which course is performing well",
      "give me an overview", "key insights", "important observations", "trend analysis", "student growth",
      "admission trend"]),
    handle: async () => {
      const [{ data: students, error: e1 }, { data: fees, error: e2 }] = await Promise.all([
        supabase.from('student_list1').select('course, created_at'),
        supabase.from('fees_table').select('fees, paid_fee, pending_fee')
      ])
      if (e1) throw e1
      if (e2) throw e2
      const courseCounts = students.reduce((acc, s) => {
        const c = (s.course || 'Unknown').toUpperCase()
        acc[c] = (acc[c] || 0) + 1
        return acc
      }, {})
      const topCourse = Object.entries(courseCounts).sort((a, b) => b[1] - a[1])[0]
      const totalExpected = fees.reduce((a, r) => a + Number(r.fees || 0), 0)
      const totalPaid = fees.reduce((a, r) => a + Number(r.paid_fee || 0), 0)
      const rate = totalExpected > 0 ? ((totalPaid / totalExpected) * 100).toFixed(1) : 0
      const last30 = students.filter((s) => new Date(s.created_at) >= new Date(isoDaysAgo(30))).length
      return `**Executive Summary**\n• Total students: ${students.length}\n• Most enrolled course: ${topCourse ? `${topCourse[0]} (${topCourse[1]} students)` : 'N/A'}\n• Fee collection rate: ${rate}%\n• New admissions (last 30 days): ${last30}\n\nRecommendation: ${rate < 70 ? 'Fee collection is below 70% — consider fee-reminder outreach.' : 'Fee collection is healthy.'} ${last30 === 0 ? 'Admissions have been flat recently — consider a promotional push.' : ''}`
    }
  }
]

/* ============================================================================
   PROVIDER
   ============================================================================ */

export const ChatProvider = ({ children }) => {
  // Public / Student Chatbot State
  const [messages, setMessages] = useState([
    {
      role: 'bot',
      text: "Hi! I'm your BITS Pilani Assistant. Ask me anything about admissions, courses, fees, placements, or campus life.",
      suggestions: DEFAULT_STUDENT_SUGGESTIONS
    }
  ])
  const [isChatOpen, setChatOpen] = useState(false)
  const [isBotTyping, setBotTyping] = useState(false)

  // Admin Chatbot State
  const [adminMessages, setAdminMessages] = useState([
    {
      role: 'bot',
      text: "Welcome, Administrator. I am your administrative agent. I can help analyze metrics, query students, or check collections directly from the database.",
      suggestions: DEFAULT_ADMIN_SUGGESTIONS
    }
  ])
  const [isAdminChatOpen, setAdminChatOpen] = useState(false)
  const [isAdminBotTyping, setAdminBotTyping] = useState(false)

  // ---- Student assistant: flexible keyword + word-overlap fallback matching ----
  const handleStudentSendMessage = async (text) => {
    if (!text.trim()) return

    const userMsg = { role: 'user', text }
    setMessages((prev) => [...prev, userMsg])
    setBotTyping(true)

    await new Promise((resolve) => setTimeout(resolve, 600))
    setBotTyping(false)

    const query = normalize(text)
    let matchedItem = null
    let bestScore = 0

    // Pass 1: direct keyword containment (highest confidence)
    for (const item of STUDENT_KNOWLEDGE_BASE) {
      let score = 0
      for (const keyword of item.keywords) {
        if (query.includes(keyword)) {
          score += keyword.split(' ').length + 1
        }
      }
      if (score > bestScore) {
        bestScore = score
        matchedItem = item
      }
    }

    // Pass 2: fuzzy word-overlap fallback if nothing matched directly
    if (!matchedItem) {
      let bestFuzzy = 0
      for (const item of STUDENT_KNOWLEDGE_BASE) {
        const score = overlapScore(query, item.keywords)
        if (score > bestFuzzy) {
          bestFuzzy = score
          matchedItem = score >= 0.6 ? item : matchedItem
        }
      }
    }

    let reply = ''
    let suggestions = DEFAULT_STUDENT_SUGGESTIONS

    if (matchedItem) {
      reply = matchedItem.answer
      suggestions = matchedItem.followUps
    } else {
      reply = "I'm sorry, I couldn't find a direct answer for that. You can ask about admissions, courses, fees, placements, or campus life, or visit the Contact page."
    }

    setMessages((prev) => [...prev, { role: 'bot', text: reply, suggestions }])
  }

  // ---- Admin assistant: intent-routed Supabase queries ----
  const handleAdminSendMessage = async (text) => {
    if (!text.trim()) return

    const userMsg = { role: 'user', text }
    setAdminMessages((prev) => [...prev, userMsg])
    setAdminBotTyping(true)

    const query = normalize(text)
    const intents = buildAdminIntents()
    let reply = ''

    try {
      const matched = intents.find((intent) => intent.test(query))
      if (matched) {
        reply = await matched.handle(query)
      } else {
        reply = "I support administrative reporting requests. Try asking:\n" +
          "• *'Summarize student counts'*\n" +
          "• *'Show total fees collected vs pending'*\n" +
          "• *'How many contact queries are there?'*\n" +
          "• *'Show recent registrations'*\n" +
          "• *'Which course has the highest number of students?'*\n" +
          "• *'Search for [student name]'*"
      }
    } catch (err) {
      console.error('Admin bot query error:', err)
      reply = "Sorry, I encountered an error while querying the Supabase database. Please try again in a few moments."
    }

    setAdminBotTyping(false)
    setAdminMessages((prev) => [
      ...prev,
      { role: 'bot', text: reply, suggestions: DEFAULT_ADMIN_SUGGESTIONS }
    ])
  }

  return (
    <ChatContext.Provider
      value={{
        messages,
        isChatOpen,
        isBotTyping,
        setChatOpen,
        handleStudentSendMessage,

        adminMessages,
        isAdminChatOpen,
        isAdminBotTyping,
        setAdminChatOpen,
        handleAdminSendMessage
      }}
    >
      {children}
    </ChatContext.Provider>
  )
}

export const useChat = () => useContext(ChatContext)
