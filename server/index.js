const express = require('express');
const mongoose = require('mongoose');
const fs = require('fs');
const createCsvWriter = require('csv-writer').createObjectCsvWriter;
const cors = require('cors');
const Docxtemplater = require('docxtemplater');
const officegen = require('officegen');

const path = require('path');
const app = express();
const StudentModel = require('./models/Student');
const CourseModel = require('./models/Course');
const AttendanceModel = require('./models/AttendanceLedger');
const UserModel = require('./models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const JWT_SECRET = 'attendance_management_secret_key_123';
app.use(express.json());
app.use(cors({ origin: ["http://localhost:3000","https://attendancemonitoringsyst-b1ae8.web.app", "https://mern-attendance-app.onrender.com"] }));
// mongodb+srv://gurucharan:Premguru125@cluster.t9bqdyu.mongodb.net/food?retryWrites=true&w=majority
mongoose.connect('mongodb+srv://NSSUser1:NSSUser123@nss.vncxd.mongodb.net/volunteer?retryWrites=true&w=majority', {
    useNewUrlParser: true,
});

app.post('/form/insert', async (req, res) => {
    const { name, rollNumber, department, email } = req.body;
    
    if (!name || !rollNumber || !department || !email) {
        return res.status(400).send('All fields (name, rollNumber, department, email) are required');
    }

    try {
        const existingRoll = await StudentModel.findOne({ rollNumber });
        if (existingRoll) {
            return res.status(400).send(`Roll number ${rollNumber} is already registered`);
        }

        const existingEmail = await StudentModel.findOne({ email });
        if (existingEmail) {
            return res.status(400).send(`Email ${email} is already registered`);
        }

        const student = new StudentModel({ name, rollNumber, department, email });
        await student.save();
        res.status(201).send('Inserted data successfully');
    } catch (err) {
        console.error('Error inserting student:', err);
        res.status(500).send('Internal Server Error');
    }
});

app.post('/students', async (req, res) => {
    const { name, rollNumber, department, email } = req.body;
    
    if (!name || !rollNumber || !department || !email) {
        return res.status(400).json({ message: 'All fields (name, rollNumber, department, email) are required' });
    }

    try {
        const existingRoll = await StudentModel.findOne({ rollNumber });
        if (existingRoll) {
            return res.status(400).json({ message: `Roll number ${rollNumber} is already registered` });
        }

        const existingEmail = await StudentModel.findOne({ email });
        if (existingEmail) {
            return res.status(400).json({ message: `Email ${email} is already registered` });
        }

        const student = new StudentModel({ name, rollNumber, department, email });
        await student.save();
        res.status(201).json(student);
    } catch (err) {
        console.error('Error in student intake:', err);
        res.status(500).json({ message: 'Internal Server Error' });
    }
});

app.get('/remove/getStudent/:rollNumber', async (req, res) => {
  const rollNumber = req.params.rollNumber;

  try {
    const student = await StudentModel.findOne({ rollNumber });

    if (student) {
      res.status(200).json(student);
    } else {
      res.status(404).send('Student not found');
    }
  } catch (error) {
    console.error('Error fetching student details:', error);
    res.status(500).send('Internal Server Error');
  }
});

app.delete('/remove/delete/:rollNumber', async (req, res) => {
  const rollNumber = req.params.rollNumber;

  try {
    const foundStudent = await StudentModel.findOne({ rollNumber });
    if (!foundStudent) {
      return res.status(404).send('Student not found');
    }
    const studentId = foundStudent._id;

    const removedStudent = await StudentModel.findByIdAndRemove(studentId);

    if (removedStudent) {
      // Clean references
      await CourseModel.updateMany({}, { $pull: { students: studentId } });
      await AttendanceModel.updateMany({}, { $pull: { records: { studentId } } });

      res.status(200).send('Student removed successfully');
    } else {
      res.status(404).send('Student not found');
    }
  } catch (error) {
    console.error('Error removing student:', error);
    res.status(500).send('Internal Server Error');
  }
});

app.post('/attendance', async (req, res) => {
  const { courseId, date, slot, records } = req.body;

  if (!courseId || !date || !slot || !records || !Array.isArray(records)) {
    return res.status(400).send('Invalid payload parameters');
  }

  try {
    const course = await CourseModel.findById(courseId);
    if (!course) {
      return res.status(404).send('Course not found');
    }

    const rosterStudentIds = course.students.map(id => id.toString());
    for (const record of records) {
      if (!rosterStudentIds.includes(record.studentId.toString())) {
        return res.status(400).send(`Validation Error: Student with ID ${record.studentId} is not enrolled in this course roster`);
      }
    }

    const attendanceRecord = await AttendanceModel.findOneAndUpdate(
      { courseId, date: new Date(date), slot },
      { $set: { records } },
      { upsert: true, new: true }
    );
    res.status(200).send('Attendance recorded successfully');
  } catch (error) {
    console.error('Error recording attendance:', error);
    res.status(500).send('Error recording attendance');
  }
});

app.get('/attendance', async (req, res) => {
  try {
    const attendance = await AttendanceModel.find({}).populate('records.studentId');
    res.json(attendance);
  } catch (err) {
    console.error('Error fetching attendance:', err);
    res.status(500).send('Internal Server Error');
  }
});

app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    version: '1.0.0-beta',
    semesterTimeline: '2025-2026 | Even Sem',
    serverTime: new Date()
  });
});

// Endpoint to download attendance data for multiple dates as CSV
app.get('/data/download', (req, res) => {
  const startDate = new Date(req.query.start);
  const endDate = new Date(req.query.end);

  AttendanceModel.find({ date: { $gte: startDate, $lte: endDate } })
    .populate('records.studentId')
    .populate('courseId')
    .then(attendanceRecords => {
      if (attendanceRecords.length === 0) {
        return res.status(404).send('Attendance data not found');
      }
      
      const uniqueDates = [...new Set(attendanceRecords.map(record => record.date.toISOString().split('T')[0]))];
      const studentData = [...new Set(attendanceRecords.flatMap(record => record.records.map(r => r.studentId)))];
      const filteredStudentData = studentData.filter(student => student !== null);

      const csvData = filteredStudentData.map(student => {
        const rowData = {
          Name: student.name,
          RollNumber: student.rollNumber,
          Department: student.department || '',
        };

        uniqueDates.forEach(date => {
          const recordsOnDate = attendanceRecords.filter(record => record.date.toISOString().split('T')[0] === date);
          
          let status = '';
          for (const record of recordsOnDate) {
            const studentRec = record.records.find(r => r.studentId && r.studentId.rollNumber === student.rollNumber);
            if (studentRec) {
              status = studentRec.status;
              break;
            }
          }
          rowData[date] = status;
        });

        return rowData;
      });

      const csvHeader = [
        { id: 'Name', title: 'Name' },
        { id: 'RollNumber', title: 'Roll Number' },
        { id: 'Department', title: 'Department' },
        ...uniqueDates.map(date => ({ id: date, title: date })),
      ];

      const csvWriter = createCsvWriter({
        path: 'attendance.csv',
        header: csvHeader
      });

      csvWriter
        .writeRecords(csvData)
        .then(() => {
          res.setHeader('Content-Type', 'text/csv');
          res.setHeader('Content-Disposition', 'attachment; filename=attendance.csv');
          fs.createReadStream('attendance.csv').pipe(res);
        })
        .catch(error => {
          console.error('Error writing CSV file:', error);
          res.status(500).send('Error generating attendance CSV');
        });
    })
    .catch(error => {
      console.error('Error downloading attendance data:', error);
      res.status(500).send('Error downloading attendance data');
    });
});

app.get('/read', async (req, res) => {
    try {
        const data = await StudentModel.find({});
        res.send(data);
    }
    catch (err) {
        console.log(err);
        res.status(500).send('Error reading students');
    }
});

// Course Routes
app.post('/courses', async (req, res) => {
    const { code, title } = req.body;
    try {
        const course = new CourseModel({ code, title });
        await course.save();
        res.status(201).json(course);
    } catch (err) {
        console.error('Error creating course:', err);
        res.status(500).send('Internal Server Error');
    }
});

app.get('/courses', async (req, res) => {
    try {
        const courses = await CourseModel.find({}).populate('students');
        res.json(courses);
    } catch (err) {
        console.error('Error fetching courses:', err);
        res.status(500).send('Internal Server Error');
    }
});

app.post('/courses/:courseId/students', async (req, res) => {
    const { courseId } = req.params;
    const { studentIds } = req.body;
    
    if (!studentIds || !Array.isArray(studentIds)) {
        return res.status(400).json({ message: 'studentIds must be an array of student ObjectIds' });
    }

    try {
        const course = await CourseModel.findById(courseId);
        if (!course) return res.status(404).json({ message: 'Course not found' });
        
        const newStudents = studentIds.filter(id => !course.students.includes(id));
        if (newStudents.length > 0) {
            course.students.push(...newStudents);
            await course.save();
        }
        res.json(course);
    } catch (err) {
        console.error('Error adding students to course:', err);
        res.status(500).send('Internal Server Error');
    }
});

// Roster Delivery Engine (populated, alphabetically sorted by name)
app.get('/courses/:courseId/roster', async (req, res) => {
    const { courseId } = req.params;
    try {
        const course = await CourseModel.findById(courseId).populate({
            path: 'students',
            select: 'name rollNumber department email'
        });
        if (!course) return res.status(404).json({ message: 'Course not found' });
        
        const sortedStudents = course.students.sort((a, b) => a.name.localeCompare(b.name));
        res.json(sortedStudents);
    } catch (err) {
        console.error('Error fetching roster:', err);
        res.status(500).json({ message: 'Internal Server Error' });
    }
});

// Course-Wide Metrics Engine (MongoDB Aggregation Pipeline)
app.get('/courses/:courseId/analytics', async (req, res) => {
    const { courseId } = req.params;
    try {
        const metrics = await AttendanceModel.aggregate([
            { $match: { courseId: new mongoose.Types.ObjectId(courseId) } },
            { $unwind: '$records' },
            {
                $group: {
                    _id: null,
                    totalPresent: {
                        $sum: { $cond: [{ $eq: ['$records.status', 'Present'] }, 1, 0] }
                    },
                    totalAbsent: {
                        $sum: { $cond: [{ $eq: ['$records.status', 'Absent'] }, 1, 0] }
                    },
                    totalLate: {
                        $sum: { $cond: [{ $eq: ['$records.status', 'Late'] }, 1, 0] }
                    }
                }
            },
            {
                $project: {
                    _id: 0,
                    totalPresent: 1,
                    totalAbsent: 1,
                    totalLate: 1
                }
            }
        ]);

        const result = metrics[0] || { totalPresent: 0, totalAbsent: 0, totalLate: 0 };
        res.json(result);
    } catch (err) {
        console.error('Error compiling analytics:', err);
        res.status(500).json({ message: 'Internal Server Error' });
    }
});

// Critical Threshold Tracker (< 75% attendance)
app.get('/courses/:courseId/threshold-alerts', async (req, res) => {
    const { courseId } = req.params;
    try {
        const totalSessions = await AttendanceModel.countDocuments({ courseId: new mongoose.Types.ObjectId(courseId) });
        if (totalSessions === 0) {
            return res.json([]);
        }

        const studentStats = await AttendanceModel.aggregate([
            { $match: { courseId: new mongoose.Types.ObjectId(courseId) } },
            { $unwind: '$records' },
            {
                $group: {
                    _id: '$records.studentId',
                    presentCount: {
                        $sum: { $cond: [{ $in: ['$records.status', ['Present', 'Late']] }, 1, 0] }
                    }
                }
            },
            {
                $project: {
                    studentId: '$_id',
                    presentCount: 1,
                    attendanceRate: { $multiply: [{ $divide: ['$presentCount', totalSessions] }, 100] }
                }
            },
            { $match: { attendanceRate: { $lt: 75 } } },
            {
                $lookup: {
                    from: 'students',
                    localField: 'studentId',
                    foreignField: '_id',
                    as: 'studentInfo'
                }
            },
            { $unwind: '$studentInfo' },
            {
                $project: {
                    _id: 0,
                    studentId: 1,
                    name: '$studentInfo.name',
                    rollNumber: '$studentInfo.rollNumber',
                    department: '$studentInfo.department',
                    attendanceRate: 1,
                    presentCount: 1,
                    totalSessions: { $literal: totalSessions }
                }
            }
        ]);

        res.json(studentStats);
    } catch (err) {
        console.error('Error tracking threshold alerts:', err);
        res.status(500).json({ message: 'Internal Server Error' });
    }
});

// ... (your other imports and setup)

// New route to download attendance for a specific date in Word document
// app.get('/attendance/download/:date', async (req, res) => {
//   try {
//     const dateParam = req.params.date;

//     // Ensure that the date parameter matches the expected format
//     // if (!isValidDateFormat(dateParam)) {
//     //   return res.status(400).send('Invalid date format. Use YYYY-MM-DD.');
//     // }

//     // Find attendance records for the specified date
//     const attendanceRecord = await AttendanceModel.findOne({ date: new Date(dateParam) });

//     if (!attendanceRecord) {
//       return res.status(404).send('Attendance data not found for the specified date.');
//     }

//     // Fetch student details for the attendance records
//     const studentDetails = await StudentModel.find({
//       _id: { $in: attendanceRecord.attendanceRecords.map(record => record.studentId) },
//     });

//     // Filter students based on present attendance
//     const presentStudents = studentDetails.filter(studentDetail =>
//       attendanceRecord.attendanceRecords.some(record =>
//         record.studentId.equals(studentDetail._id) && record.attendance === 'present'
//       )
//     );

//     // Log some information for debugging
//     console.log('Date:', dateParam);
//     console.log('Attendance Record:', attendanceRecord);
//     console.log('Student Details:', studentDetails);
//     console.log('Present Students:', presentStudents);

//     // Create a Word document
//     const templatePath = path.join(__dirname, 'attendanceTemplate.docx');
//     console.log('Template Path:', templatePath);
    
//     const templateContent = fs.readFileSync(templatePath, 'binary');
//     const doc = new Docxtemplater();
//     doc.loadZip(new JSZip(templateContent));

//     // Replace placeholders in the Word document template
//     doc.setData({
//       date: dateParam,
//       attendance: presentStudents.map(studentDetail => ({
//         Name: studentDetail.Name,
//         Register_number: studentDetail.Register_number,
//         Dept: studentDetail.Branch_of_studying,
//         Year: studentDetail.Year_of_studying,
//       })),
//     });

//     doc.render();

//     // Set response headers for file download
//     res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
//     res.setHeader('Content-Disposition', `attachment; filename=attendance_${dateParam}.docx`);

//     // Stream the generated Word document to the response
//     doc.getZip().generateNodeStream({ type: 'nodebuffer', streamFiles: true })
//       .pipe(res)
//       .on('finish', () => {
//         console.log('Attendance document sent successfully.');
//       })
//       .on('error', (error) => {
//         console.error('Error sending attendance document:', error);
//         res.status(500).send('Error generating attendance document');
//       });
//   } catch (error) {
//     console.error('Error generating and sending Word document:', error);
//     res.status(500).send('Internal Server Error');
//   }
// });
// app.get('/attendance/download/:date', async (req, res) => {
//   try {
//     const dateParam = req.params.date;

//     // Ensure that the date parameter matches the expected format
//     if (!isValidDateFormat(dateParam)) {
//       return res.status(400).send('Invalid date format. Use YYYY-MM-DD.');
//     }

//     // Find attendance records for the specified date
//     const attendanceRecord = await AttendanceModel.findOne({ date: new Date(dateParam) });

//     if (!attendanceRecord) {
//       return res.status(404).send('Attendance data not found for the specified date.');
//     }

//     // Fetch student details for the attendance records
//     const studentDetails = await StudentModel.find({
//       _id: { $in: attendanceRecord.attendanceRecords.map(record => record.studentId) },
//     });

//     // Filter students based on present attendance
//     const presentStudents = studentDetails.filter(studentDetail =>
//       attendanceRecord.attendanceRecords.some(record =>
//         record.studentId.equals(studentDetail._id) && record.attendance === 'present'
//       )
//     );

//     // Create a new Word document
//     const docx = officegen({
//       type: 'docx',
//       orientation: 'portrait',
//       pageSize: 'A4',
//     });
//     const table = docx.createTable({
//       rows: [
//         ['Name', 'Register Number', 'Dept', 'Year'],
//         ...presentStudents.map(studentDetail => [
//           studentDetail.Name,
//           studentDetail.Register_number,
//           studentDetail.Branch_of_studying,
//           studentDetail.Year_of_studying,
//         ]),
//       ],
//     });

//     docx.createP().addText(`Attendance for ${dateParam}`, { font_face: 'Arial', font_size: 14, bold: true });

//     // Set response headers for file download
//     res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
//     res.setHeader('Content-Disposition', `attachment; filename=attendance_${dateParam}.docx`);

//     // Stream the generated Word document to the response
//     docx.generate(res);
//   } catch (error) {
//     console.error('Error generating and sending Word document:', error);
//     res.status(500).send('Internal Server Error');
//   }
// });
// app.get('/attendance/download/:date', async (req, res) => {
//   try {
//     const dateParam = req.params.date;

//     // Ensure that the date parameter matches the expected format
//     if (!isValidDateFormat(dateParam)) {
//       return res.status(400).send('Invalid date format. Use YYYY-MM-DD.');
//     }

//     // Find attendance records for the specified date
//     const attendanceRecord = await AttendanceModel.findOne({ date: new Date(dateParam) });

//     if (!attendanceRecord) {
//       return res.status(404).send('Attendance data not found for the specified date.');
//     }

//     // Fetch student details for the attendance records
//     const studentDetails = await StudentModel.find({
//       _id: { $in: attendanceRecord.attendanceRecords.map(record => record.studentId) },
//     });

//     // Filter students based on present attendance
//     const presentStudents = studentDetails.filter(studentDetail =>
//       attendanceRecord.attendanceRecords.some(record =>
//         record.studentId.equals(studentDetail._id) && record.attendance === 'present'
//       )
//     );

//     // Create a new Word document
//     const docx = officegen('docx');
    
//     // Add a title
//     const title = docx.createP();
//     title.addText(`Attendance for ${dateParam}`, { font_face: 'Arial', font_size: 14, bold: true });

//     // Add a table with headers
//     const table = docx.createTable(presentStudents.length + 1, 4); // +1 for header row
//     const headerRow = table.getRow(1);
//     headerRow.getCell(1).addText('Name');
//     headerRow.getCell(2).addText('Register Number');
//     headerRow.getCell(3).addText('Dept');
//     headerRow.getCell(4).addText('Year');

//     // Add data to the table
//     presentStudents.forEach((studentDetail, index) => {
//       const row = table.getRow(index + 2); // +2 to skip the header row
//       row.getCell(1).addText(studentDetail.Name);
//       row.getCell(2).addText(studentDetail.Register_number);
//       row.getCell(3).addText(studentDetail.Branch_of_studying);
//       row.getCell(4).addText(studentDetail.Year_of_studying);
//     });

//     // Set response headers for file download
//     res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
//     res.setHeader('Content-Disposition', `attachment; filename=attendance_${dateParam}.docx`);

//     // Stream the generated Word document to the response
//     docx.generate(res);
//   } catch (error) {
//     console.error('Error generating and sending Word document:', error);
//     res.status(500).send('Internal Server Error');
//   }
// });
app.get('/attendanceToday/:date', async (req, res) => {
  try {
    const dateParam = req.params.date;

    // Ensure that the date parameter matches the expected format
    if (!isValidDateFormat(dateParam)) {
      return res.status(400).send('Invalid date format. Use YYYY-MM-DD.');
    }

    // Find attendance records for the specified date
    const attendanceRecords = await AttendanceModel.find({ date: new Date(dateParam) }).populate('records.studentId');

    if (attendanceRecords.length === 0) {
      return res.status(404).send('Attendance data not found for the specified date.');
    }

    const presentStudents = [];
    const seenRollNumbers = new Set();

    attendanceRecords.forEach(record => {
      record.records.forEach(r => {
        if (r.status === 'Present' && r.studentId) {
          const student = r.studentId;
          if (!seenRollNumbers.has(student.rollNumber)) {
            seenRollNumbers.add(student.rollNumber);
            presentStudents.push(student);
          }
        }
      });
    });

    const docx = officegen('docx');
    
    const title = docx.createP();
    title.addText(`Attendance for ${dateParam}`, { font_face: 'Times New Roman', font_size: 14, bold: true });

    const table = [
      [{
        val: "S.No",
        opts: {
          cellColWidth: 1000,
          b: true,
          sz: '20',
          spacingBefore: 120,
          spacingAfter: 120,
          spacingLine: 240,
          spacingLineRule: 'atLeast',
          shd: {
            fill: "7F7F7F",
            themeFill: "text1",
            "themeFillTint": "80"
          },
          fontFamily: "Avenir Book"
        }
      },{
        val: "Name",
        opts: {
          b: true,
          align: "center",
          cellColWidth: 4000,
          shd: {
            fill: "92CDDC",
            themeFill: "text1",
            "themeFillTint": "80"
          }
        }
      },{
        val: "Roll Number",
        opts: {
          align: "center",
          vAlign: "center",
          cellColWidth: 2000,
          b: true,
          sz: '20',
          shd: {
            fill: "92CDDC",
            themeFill: "text1",
            "themeFillTint": "80"
          }
        }
      },{
        val: "Dept",
        opts: {
          align: "center",
          vAlign: "center",
          cellColWidth: 1500,
          b: true,
          sz: '20',
          shd: {
            fill: "92CDDC",
            themeFill: "text1",
            "themeFillTint": "80"
          }
        }
      }]
    ];

    presentStudents.forEach((studentDetail, index) => {
      table.push([index + 1, studentDetail.name, studentDetail.rollNumber, studentDetail.department]);
    });

    docx.createTable(table, {
      tableColWidth: 100,
      tableSize: 24,
      tableColor: "ada",
      tableAlign: "left",
      tableFontFamily: "Times New Roman",
      spacingBefore: 120,
      spacingAfter: 120,
      spacingLine: 240,
      spacingLineRule: 'atLeast',
      indent: 10,
      fixedLayout: true,
      borders: true,
      borderSize: 2,
      columns: [{ width: 1 }, { width: 42 }, { width: 20 }, { width: 20 }],
    });

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    res.setHeader('Content-Disposition', `attachment; filename=attendance_${dateParam}.docx`);

    docx.generate(res);
  } catch (error) {
    console.error('Error generating and sending Word document:', error);
    res.status(500).send('Internal Server Error');
  }
});

// Function to check if the date is in the format YYYY-MM-DD
function isValidDateFormat(date) {
  const regex = /^\d{4}-\d{2}-\d{2}$/;
  return regex.test(date);
}

// Function to check if the date is in the format YYYY-MM-DD
function isValidDateFormat(date) {
  const regex = /^\d{4}-\d{2}-\d{2}$/;
  return regex.test(date);
}

function isValidDateFormat(date) {
  const regex = /^\d{4}-\d{2}-\d{2}$/;
  return regex.test(date);
}

// Auth Routes
app.post('/auth/register', async (req, res) => {
    try {
        const { name, email, password, role } = req.body;

        const existingUser = await UserModel.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ message: 'User already exists with this email' });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const newUser = new UserModel({
            name,
            email,
            password: hashedPassword,
            role: role || 'student'
        });

        await newUser.save();

        const token = jwt.sign({ id: newUser._id, role: newUser.role }, JWT_SECRET, { expiresIn: '24h' });

        res.status(201).json({
            token,
            user: {
                id: newUser._id,
                name: newUser.name,
                email: newUser.email,
                role: newUser.role
            }
        });
    } catch (err) {
        console.error('Error in registration:', err);
        res.status(500).json({ message: 'Server error during registration' });
    }
});

app.post('/auth/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        const user = await UserModel.findOne({ email });
        if (!user) {
            return res.status(400).json({ message: 'Invalid credentials' });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ message: 'Invalid credentials' });
        }

        const token = jwt.sign({ id: user._id, role: user.role }, JWT_SECRET, { expiresIn: '24h' });

        res.status(200).json({
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });
    } catch (err) {
        console.error('Error in login:', err);
        res.status(500).json({ message: 'Server error during login' });
    }
});

app.get('/auth/me', async (req, res) => {
    try {
        const token = req.headers.authorization?.split(' ')[1];
        if (!token) {
            return res.status(401).json({ message: 'No token, authorization denied' });
        }

        const decoded = jwt.verify(token, JWT_SECRET);
        const user = await UserModel.findById(decoded.id).select('-password');
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        res.status(200).json(user);
    } catch (err) {
        console.error('Error verifying token:', err);
        res.status(401).json({ message: 'Token is not valid' });
    }
});

app.listen(3031, () =>
{
    console.log('server runningg....');
})