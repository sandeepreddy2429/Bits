// Local database mock file for offline/file-based admin chat

const students = [
  { student_id: "1", name: "Sandeep Reddy", phone: "7993402058", gender: "Male", dob: "2003-05-15", course: "AI & ML", email: "sandeep@example.com", admitted_at: "2025-08-01" },
  { student_id: "2", name: "Rahul Sharma", phone: "9876543210", gender: "Male", dob: "2004-01-10", course: "BCA", email: "rahul@example.com", admitted_at: "2025-08-05" },
  { student_id: "3", name: "Priya Patel", phone: "8765432109", gender: "Female", dob: "2003-11-20", course: "AI & ML", email: "priya@example.com", admitted_at: "2025-08-02" }
];

const fees = [
  { student_id: "1", name: "Sandeep Reddy", course: "AI & ML", fees: 50000, pending_fee: 10000, paid_fee: 40000 },
  { student_id: "2", name: "Rahul Sharma", course: "BCA", fees: 45000, pending_fee: 0, paid_fee: 45000 },
  { student_id: "3", name: "Priya Patel", course: "AI & ML", fees: 50000, pending_fee: 5000, paid_fee: 45000 }
];

const contacts = [
  { name: "Sandeep Reddy", email_id: "sandeep@example.com", message: "Inquiry about paid fees status", created_at: "2026-01-10" }
];

// Local matching function (case-insensitive)
export function queryLocalAdminDatabase(query) {
  const q = query.toLowerCase();

  // 1. Total student count
  if (q.includes("how many students") || q.includes("total students")) {
    return `There are currently **${students.length}** registered students in the database.`;
  }

  // 2. AI & ML students
  if (q.includes("ai & ml") || q.includes("aiml")) {
    const aiStudents = students.filter(s => s.course.toLowerCase().includes("ai"));
    const names = aiStudents.map(s => `• **${s.name}** (ID: ${s.student_id})`).join("\n");
    return `Here are the students enrolled in **AI & ML**:\n${names}`;
  }

  // 3. Pending fees
  if (q.includes("pending fees") || q.includes("pending fee")) {
    const pendingList = fees.filter(f => f.pending_fee > 0);
    const details = pendingList.map(f => `• **${f.name}**: ₹${f.pending_fee} pending`).join("\n");
    return `Here are the students with pending fees:\n${details}`;
  }

  // 4. Search specific person (e.g. "Sandeep Reddy" or phone number "7993402058")
  const matchedStudent = students.find(s => 
    q.includes(s.name.toLowerCase()) || q.includes(s.phone)
  );

  if (matchedStudent) {
    const studentFee = fees.find(f => f.student_id === matchedStudent.student_id);
    return `Here are the details for **${matchedStudent.name}**:
• **Student ID**: ${matchedStudent.student_id}
• **Course**: ${matchedStudent.course}
• **Phone**: ${matchedStudent.phone}
• **Email**: ${matchedStudent.email}
• **Paid Fee**: ₹${studentFee ? studentFee.paid_fee : 'N/A'}
• **Pending Fee**: ₹${studentFee ? studentFee.pending_fee : 'N/A'}`;
  }

  // Fallback if no specific rule matches
  return `I searched local records for "${query}", but found no exact matches. Try asking about total students, AI & ML courses, pending fees, or specific names/phone numbers.`;
}