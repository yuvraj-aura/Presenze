export const initialStudents = [
  { id: "STU001", name: "Alex Mercer", rollNumber: "2K24/CO/02", department: "Computer Science" },
  { id: "STU002", name: "Bella Swan", rollNumber: "2K24/CO/03", department: "Computer Science" },
  { id: "STU003", name: "Charlie Chaplin", rollNumber: "2K24/CO/04", department: "Information Technology" },
  { id: "STU004", name: "Diana Prince", rollNumber: "2K24/CO/05", department: "Computer Science" },
  { id: "STU005", name: "Evan Wright", rollNumber: "2K24/CO/06", department: "Electronics" },
  { id: "STU006", name: "Fiona Gallagher", rollNumber: "2K24/CO/07", department: "Information Technology" },
  { id: "STU007", name: "George Miller", rollNumber: "2K24/CO/08", department: "Computer Science" },
  { id: "STU008", name: "Hannah Abbott", rollNumber: "2K24/CO/09", department: "Electronics" },
  { id: "STU009", name: "Isaac Newton", rollNumber: "2K24/CO/10", department: "Mechanical" },
  { id: "STU010", name: "Julia Roberts", rollNumber: "2K24/CO/11", department: "Computer Science" },
  { id: "STU011", name: "Kevin Hart", rollNumber: "2K24/CO/12", department: "Information Technology" },
  { id: "STU012", name: "Luna Lovegood", rollNumber: "2K24/CO/13", department: "Computer Science" },
  { id: "STU013", name: "Michael Scott", rollNumber: "2K24/CO/14", department: "Electronics" },
  { id: "STU014", name: "Nina Dobrev", rollNumber: "2K24/CO/15", department: "Mechanical" },
  { id: "STU015", name: "Oscar Isaac", rollNumber: "2K24/CO/16", department: "Computer Science" }
];

export const initialCourses = [
  { id: "CS101", code: "COE-202", title: "Data Structures & Algorithms", department: "Computer Science", enrolledIds: ["STU001", "STU002", "STU004", "STU007", "STU010", "STU012", "STU015"] },
  { id: "IT201", code: "ITE-301", title: "Database Management Systems", department: "Information Technology", enrolledIds: ["STU003", "STU006", "STU011"] },
  { id: "EL101", code: "ELE-101", title: "Basic Electronics", department: "Electronics", enrolledIds: ["STU005", "STU008", "STU013"] }
];

export const initialRecords = [
  {
    id: "REC_001",
    courseId: "CS101",
    date: new Date(Date.now() - 86400000 * 2).toISOString().split('T')[0], // 2 days ago
    slot: "09:00 AM - 10:00 AM",
    records: [
      { studentId: "STU001", status: "Present" },
      { studentId: "STU002", status: "Absent" },
      { studentId: "STU004", status: "Present" },
      { studentId: "STU007", status: "Late" },
      { studentId: "STU010", status: "Present" },
      { studentId: "STU012", status: "Present" },
      { studentId: "STU015", status: "Present" }
    ]
  },
  {
    id: "REC_002",
    courseId: "CS101",
    date: new Date(Date.now() - 86400000 * 1).toISOString().split('T')[0], // 1 day ago
    slot: "10:00 AM - 11:00 AM",
    records: [
      { studentId: "STU001", status: "Present" },
      { studentId: "STU002", status: "Late" },
      { studentId: "STU004", status: "Present" },
      { studentId: "STU007", status: "Present" },
      { studentId: "STU010", status: "Absent" },
      { studentId: "STU012", status: "Present" },
      { studentId: "STU015", status: "Present" }
    ]
  }
];
