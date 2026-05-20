import React, { useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import { ArrowLeft, ShieldAlert, BadgeCheck, ShieldCheck } from 'lucide-react';
import './StudentDirectory.css';

const StudentProfile = () => {
  const { id } = useParams();
  const { students, courses, attendanceRecords, getStudentAttendanceStats } = useAppContext();

  // Find student by checking both _id and id
  const student = useMemo(() => {
    return students.find(s => (s._id || s.id) === id);
  }, [students, id]);

  // Compute logs and stats if student is found
  const { studentLogs, globalStats, isDanger, tallies } = useMemo(() => {
    if (!student) {
      return { 
        studentLogs: [], 
        globalStats: { classesAttended: 0, classesConducted: 0, percentage: 100 }, 
        isDanger: false,
        tallies: { present: 0, absent: 0, late: 0 }
      };
    }

    const currentStudentId = student._id || student.id;
    const globalStats = getStudentAttendanceStats(currentStudentId);
    const isDanger = globalStats.classesConducted > 0 && globalStats.percentage < 75;

    // Extract all logs for this student
    const logs = [];
    const tallies = { present: 0, absent: 0, late: 0 };

    attendanceRecords.forEach(record => {
      const sRecord = record.records.find(r => {
        const recordStudentId = r.studentId?._id || r.studentId;
        return recordStudentId?.toString() === currentStudentId?.toString();
      });

      if (sRecord) {
        const course = courses.find(c => {
          const recordCourseId = record.courseId?._id || record.courseId;
          const targetCourseId = c._id || c.id;
          return recordCourseId?.toString() === targetCourseId?.toString();
        });

        if (sRecord.status === 'Present') tallies.present++;
        else if (sRecord.status === 'Absent') tallies.absent++;
        else if (sRecord.status === 'Late') tallies.late++;

        logs.push({
          date: record.date,
          slot: record.slot,
          courseCode: course ? course.code : 'Unknown',
          courseTitle: course ? course.title : 'Unknown',
          status: sRecord.status
        });
      }
    });

    // Sort logs by date descending
    logs.sort((a, b) => new Date(b.date) - new Date(a.date));

    return {
      studentLogs: logs,
      globalStats,
      isDanger,
      tallies
    };
  }, [student, courses, attendanceRecords, getStudentAttendanceStats]);

  const academicStanding = useMemo(() => {
    if (!student) return null;
    if (globalStats.percentage >= 85) {
      return {
        badge: 'Elite Category',
        desc: `${student.name} is in the top 15% of their cohort for attendance consistency.`,
        class: 'elite',
        icon: <BadgeCheck size={48} className="standing-icon text-emerald" />
      };
    } else if (globalStats.percentage >= 75) {
      return {
        badge: 'Satisfactory',
        desc: `${student.name} meets the minimum academic requirements for attendance.`,
        class: 'satisfactory',
        icon: <ShieldCheck size={48} className="standing-icon text-indigo" />
      };
    } else {
      return {
        badge: 'Needs Improvement',
        desc: `${student.name} is currently below the mandatory 75% threshold. Roster recovery required.`,
        class: 'critical',
        icon: <ShieldAlert size={48} className="standing-icon text-crimson" />
      };
    }
  }, [globalStats, student]);

  if (!student) {
    return (
      <div className="directory-container">
        <div className="card-box text-center py-xl" style={{ textAlign: 'center', padding: '60px' }}>
          <h2>Student Profile Not Found</h2>
          <p className="text-secondary mb-lg">The student record you are looking for does not exist in the database.</p>
          <Link to="/directory" className="back-link">
            <ArrowLeft size={16} /> Back to Student Directory
          </Link>
        </div>
      </div>
    );
  }

  // Initial calculations
  const getInitials = (name) => {
    if (!name) return 'ST';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  const getAvatarColor = (name) => {
    const colors = ['#6366f1', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#3b82f6'];
    let hash = 0;
    for (let i = 0; i < (name || '').length; i++) {
      hash = (name || '').charCodeAt(i) + ((hash << 5) - hash);
    }
    return colors[Math.abs(hash) % colors.length];
  };

  // Helper mocks for display
  const getInstructor = (courseCode) => {
    const instructors = {
      'CS401': 'Dr. Sarah Jenkins',
      'CS405': 'Prof. James Miller',
      'MA202': 'Dr. Emily Chen',
      'CS410': 'Dr. Alan Turing Jr.',
      'EE201': 'Prof. Gordon Moore'
    };
    return instructors[courseCode] || 'Faculty In-Charge';
  };

  return (
    <div className="profile-container">
      <Link to="/directory" className="back-link">
        <ArrowLeft size={16} /> Back to Student Directory
      </Link>

      {/* Profile Info Header */}
      <div className="profile-header-card card-box">
        <div className="profile-identity-group">
          <div className="profile-large-avatar" style={{ backgroundColor: getAvatarColor(student.name) }}>
            {getInitials(student.name)}
          </div>
          <div className="profile-details-info">
            <h2>{student.name}</h2>
            <div className="profile-meta-grid">
              <span className="meta-badge"><span className="lbl">Roll:</span> <span className="val font-mono">{student.rollNumber}</span></span>
              <span className="meta-badge"><span className="lbl">Dept:</span> <span className="val">{student.department || 'Computer Science'}</span></span>
              <span className="meta-badge"><span className="lbl">Email:</span> <span className="val">{student.email || 'N/A'}</span></span>
              <span className="meta-badge status"><span className="lbl">Status:</span> <span className="val text-emerald">Active</span></span>
            </div>
          </div>
        </div>
      </div>

      {/* Progress Cards */}
      <div className="profile-overview-layout">
        {/* Attendance Progress Card */}
        <div className="attendance-progress-card card-box">
          <div className="card-header-flex">
            <div>
              <h3>Attendance Overview</h3>
              <p className="text-secondary">Cumulative attendance score across all enrolled modules</p>
            </div>
            <div className="right-score">
              <span className={`large-pct ${isDanger ? 'text-crimson' : 'text-emerald'}`}>
                {globalStats.percentage}%
              </span>
              <span className="score-lbl">Aggregate Score</span>
            </div>
          </div>

          <div className="threshold-progress-wrapper">
            <div className="threshold-bar-container">
              <div className="threshold-marker" style={{ left: '75%' }}>
                <span className="marker-tooltip">MIN REQUIREMENT (75%)</span>
              </div>
              <div 
                className={`threshold-bar-fill ${isDanger ? 'bg-crimson' : (globalStats.percentage < 85 ? 'bg-amber' : 'bg-emerald')}`} 
                style={{ width: `${globalStats.percentage}%` }}
              ></div>
            </div>
            <div className="bar-labels">
              <span>0%</span>
              <span>100%</span>
            </div>
          </div>

          {/* Breakdown grids */}
          <div className="breakdown-grid-three">
            <div className="breakdown-item bg-emerald-light">
              <span className="num text-emerald">{tallies.present}</span>
              <span className="lbl">Present</span>
            </div>
            <div className="breakdown-item bg-amber-light">
              <span className="num text-amber">{tallies.late}</span>
              <span className="lbl">Late</span>
            </div>
            <div className="breakdown-item bg-crimson-light">
              <span className="num text-crimson">{tallies.absent}</span>
              <span className="lbl">Absent</span>
            </div>
          </div>
        </div>

        {/* Academic Standing Card */}
        <div className={`academic-standing-card card-box ${academicStanding.class}`}>
          {academicStanding.icon}
          <h4>Academic Standing</h4>
          <p>{academicStanding.desc}</p>
          <div className="category-tag">{academicStanding.badge}</div>
        </div>
      </div>

      {/* Historic Lecture Ledger */}
      <div className="ledger-card card-box">
        <div className="ledger-header">
          <h3>Historic Lecture Ledger</h3>
          <p className="text-secondary">Chronological register of class sessions and check-in statuses</p>
        </div>

        <div className="ledger-table-container">
          <table className="ledger-table">
            <thead>
              <tr>
                <th>Date & Time</th>
                <th>Module / Course</th>
                <th>Instructor</th>
                <th className="text-center">Status</th>
                <th className="text-right">Duration</th>
              </tr>
            </thead>
            <tbody>
              {studentLogs.map((log, idx) => (
                <tr key={idx} className="ledger-row">
                  <td>
                    <p className="date-bold">{new Date(log.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</p>
                    <p className="time-sub font-mono">{log.slot}</p>
                  </td>
                  <td>
                    <p className="course-code font-mono font-medium">{log.courseCode}</p>
                    <p className="course-title text-secondary">{log.courseTitle}</p>
                  </td>
                  <td className="text-secondary">{getInstructor(log.courseCode)}</td>
                  <td className="text-center">
                    <span className={`ledger-status-badge ${log.status}`}>
                      {log.status}
                    </span>
                  </td>
                  <td className="text-right text-secondary font-mono">90 min</td>
                </tr>
              ))}

              {studentLogs.length === 0 && (
                <tr>
                  <td colSpan="5" className="empty-ledger">
                    No attendance ledger records registered for this student profile.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default StudentProfile;
