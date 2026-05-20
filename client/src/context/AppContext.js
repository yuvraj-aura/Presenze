import React, { createContext, useState, useContext, useEffect } from 'react';
import axios from 'axios';

// Configure Axios base URL to point to backend if necessary
// (Since we are in proxy/dev mode, relative paths work)
const token = localStorage.getItem('token');
if (token) {
  axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
}

const AppContext = createContext();

export const AppProvider = ({ children }) => {
  const [students, setStudents] = useState([]);
  const [courses, setCourses] = useState([]);
  const [attendanceRecords, setAttendanceRecords] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [systemOnline, setSystemOnline] = useState(true);
  const [semesterTimeline, setSemesterTimeline] = useState('2025-2026 | Even Sem');

  const fetchData = async () => {
    try {
      const [studentsRes, coursesRes, attendanceRes] = await Promise.all([
        axios.get('/read'),
        axios.get('/courses'),
        axios.get('/attendance')
      ]);
      setStudents(studentsRes.data);
      setCourses(coursesRes.data);
      setAttendanceRecords(attendanceRes.data);
    } catch (err) {
      console.error('Error fetching data from database:', err);
    }
  };

  const checkSystemHealth = async () => {
    try {
      const res = await axios.get('/health');
      setSystemOnline(true);
      if (res.data.semesterTimeline) {
        setSemesterTimeline(res.data.semesterTimeline);
      }
    } catch (err) {
      console.error('System health check failed:', err);
      setSystemOnline(false);
    }
  };

  useEffect(() => {
    const checkLoggedIn = async () => {
      const storedToken = localStorage.getItem('token');
      if (storedToken) {
        try {
          axios.defaults.headers.common['Authorization'] = `Bearer ${storedToken}`;
          const res = await axios.get('/auth/me');
          setCurrentUser(res.data);
        } catch (err) {
          console.error('Error verifying token:', err);
          localStorage.removeItem('token');
          delete axios.defaults.headers.common['Authorization'];
        }
      }
      setAuthLoading(false);
    };

    checkLoggedIn();
    fetchData();
    checkSystemHealth();

    // Check system health every 15 seconds
    const interval = setInterval(checkSystemHealth, 15000);
    return () => clearInterval(interval);
  }, []);

  const loginUser = async (email, password) => {
    try {
      const res = await axios.post('/auth/login', { email, password });
      localStorage.setItem('token', res.data.token);
      axios.defaults.headers.common['Authorization'] = `Bearer ${res.data.token}`;
      setCurrentUser(res.data.user);
      await fetchData();
      return { success: true };
    } catch (err) {
      return {
        success: false,
        message: err.response?.data?.message || 'Login failed.'
      };
    }
  };

  const registerUser = async (name, email, password, role) => {
    try {
      const res = await axios.post('/auth/register', { name, email, password, role });
      localStorage.setItem('token', res.data.token);
      axios.defaults.headers.common['Authorization'] = `Bearer ${res.data.token}`;
      setCurrentUser(res.data.user);
      await fetchData();
      return { success: true };
    } catch (err) {
      return {
        success: false,
        message: err.response?.data?.message || 'Registration failed.'
      };
    }
  };

  const logoutUser = () => {
    localStorage.removeItem('token');
    delete axios.defaults.headers.common['Authorization'];
    setCurrentUser(null);
    setStudents([]);
    setCourses([]);
    setAttendanceRecords([]);
  };

  // Add a new course to database
  const addCourse = async (course) => {
    try {
      await axios.post('/courses', { code: course.code, title: course.title });
      await fetchData();
    } catch (err) {
      console.error('Error adding course:', err);
    }
  };

  // Mark attendance for a session
  const submitAttendance = async (courseId, date, slot, records) => {
    try {
      await axios.post('/attendance', { courseId, date, slot, records });
      await fetchData();
    } catch (err) {
      console.error('Error submitting attendance:', err);
    }
  };

  // Student check-in process
  const studentSubmitAttendance = async (studentData) => {
    try {
      // 1. Check if course exists, otherwise create it
      let course = courses.find(c => c.code.toLowerCase() === studentData.courseCode.toLowerCase());
      if (!course) {
        const courseRes = await axios.post('/courses', {
          code: studentData.courseCode,
          title: studentData.courseTitle
        });
        course = courseRes.data;
      }

      // 2. Check if student exists, otherwise create it
      let student = students.find(s => s.rollNumber.toLowerCase() === studentData.rollNumber.toLowerCase());
      if (!student) {
        const studentRes = await axios.post('/students', {
          name: studentData.name,
          rollNumber: studentData.rollNumber,
          department: 'General',
          email: `${studentData.rollNumber.replace(/[^a-zA-Z0-9]/g, '') || Date.now()}@school.edu`
        });
        student = studentRes.data;
      }

      // 3. Allocate student to course roster
      await axios.post(`/courses/${course._id || course.id}/students`, { studentId: student._id || student.id });

      // 4. Retrieve existing attendance for this course session, or prepare new
      const dateStr = new Date(studentData.date).toISOString().split('T')[0];
      const targetCourseId = course._id || course.id;
      
      const existingRecord = attendanceRecords.find(
        r => {
          const recCourseId = r.courseId?._id || r.courseId;
          const rDateStr = r.date ? new Date(r.date).toISOString().split('T')[0] : '';
          return recCourseId?.toString() === targetCourseId?.toString() &&
                 rDateStr === dateStr &&
                 r.slot === studentData.slot;
        }
      );

      let updatedRecords = [];
      if (existingRecord) {
        updatedRecords = existingRecord.records.map(rec => ({
          studentId: rec.studentId?._id || rec.studentId,
          status: rec.status
        }));
      }

      const targetStudentId = student._id || student.id;
      if (!updatedRecords.some(rec => rec.studentId === targetStudentId)) {
        updatedRecords.push({ studentId: targetStudentId, status: 'Present' });
      } else {
        updatedRecords = updatedRecords.map(rec =>
          rec.studentId === targetStudentId ? { ...rec, status: 'Present' } : rec
        );
      }

      // 5. Commit attendance ledger
      await axios.post('/attendance', {
        courseId: targetCourseId,
        date: dateStr,
        slot: studentData.slot,
        records: updatedRecords
      });

      // 6. Refresh data in background
      await fetchData();
    } catch (err) {
      console.error('Error in student self-check-in:', err);
    }
  };

  // Add a new student directly (Faculty Intake)
  const addStudent = async (studentData) => {
    try {
      const res = await axios.post('/students', studentData);
      await fetchData();
      return { success: true, student: res.data };
    } catch (err) {
      console.error('Error adding student:', err);
      return { 
        success: false, 
        message: err.response?.data?.message || 'Error creating student profile'
      };
    }
  };

  // Helper stats builder
  const getStudentAttendanceStats = (studentId, courseId = null) => {
    let classesConducted = 0;
    let classesAttended = 0;

    attendanceRecords.forEach(record => {
      const recCourseId = record.courseId?._id || record.courseId;
      if (courseId && recCourseId?.toString() !== courseId.toString()) return;
      
      const studentRecord = record.records.find(r => {
        const rStudentId = r.studentId?._id || r.studentId;
        return rStudentId?.toString() === studentId.toString();
      });

      if (studentRecord) {
        classesConducted += 1;
        if (studentRecord.status === 'Present' || studentRecord.status === 'Late') {
          classesAttended += 1;
        }
      }
    });

    const percentage = classesConducted === 0 ? 100 : (classesAttended / classesConducted) * 100;
    
    return {
      classesConducted,
      classesAttended,
      percentage: parseFloat(percentage.toFixed(2))
    };
  };

  const value = {
    students,
    courses,
    attendanceRecords,
    currentUser,
    authLoading,
    systemOnline,
    semesterTimeline,
    addCourse,
    addStudent,
    submitAttendance,
    studentSubmitAttendance,
    getStudentAttendanceStats,
    loginUser,
    registerUser,
    logoutUser,
    refreshData: fetchData
  };

  return (
    <AppContext.Provider value={value}>
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = () => useContext(AppContext);

