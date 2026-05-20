import React, { useState, useMemo } from 'react';
import { useAppContext } from '../context/AppContext';
import { Check, X, Clock, Send, Users, Calendar, BookOpen, AlertCircle, RefreshCw } from 'lucide-react';
import './AttendanceMarker.css';

const AttendanceMarker = () => {
  const { courses, students, submitAttendance, getStudentAttendanceStats } = useAppContext();
  
  const [selectedCourse, setSelectedCourse] = useState('');
  const [customCourseCode, setCustomCourseCode] = useState('');
  const [customCourseTitle, setCustomCourseTitle] = useState('');
  
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  
  // State for attendance marks: { studentId: 'Present' | 'Absent' | 'Late' }
  const [attendanceMarks, setAttendanceMarks] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  // Derive roster for the course
  const roster = useMemo(() => {
    if (!selectedCourse) return [];
    
    if (selectedCourse === 'custom') {
      return [...students].sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    }

    const course = courses.find(c => (c._id || c.id) === selectedCourse);
    if (!course) return [];
    
    return students
      .filter(s => {
        const studentId = s._id || s.id;
        return (course.enrolledIds || []).some(eId => eId?.toString() === studentId?.toString());
      })
      .sort((a, b) => (a.name || '').localeCompare(b.name || ''));
  }, [selectedCourse, courses, students]);

  // Handle status toggle
  const handleMarkStatus = (studentId, status) => {
    setAttendanceMarks(prev => ({
      ...prev,
      [studentId]: status
    }));
  };

  // Bulk actions
  const handleBulkMark = (status) => {
    const newMarks = {};
    roster.forEach(student => {
      const studentId = student._id || student.id;
      newMarks[studentId] = status;
    });
    setAttendanceMarks(newMarks);
  };

  // Summary tallies
  const tallies = useMemo(() => {
    const counts = { present: 0, absent: 0, late: 0, unmarked: 0 };
    roster.forEach(student => {
      const studentId = student._id || student.id;
      const status = attendanceMarks[studentId];
      if (status === 'Present') counts.present++;
      else if (status === 'Absent') counts.absent++;
      else if (status === 'Late') counts.late++;
      else counts.unmarked++;
    });
    return counts;
  }, [roster, attendanceMarks]);

  // Submit roster to database
  const handleSubmitLedger = async () => {
    if (tallies.unmarked > 0) {
      alert(`Warning: ${tallies.unmarked} students have not been marked. Please complete the roster.`);
      return;
    }

    setSubmitting(true);
    
    const recordsArray = Object.entries(attendanceMarks).map(([studentId, status]) => ({
      studentId,
      status
    }));

    const finalCourseId = selectedCourse === 'custom' ? `CUST_${customCourseCode.trim()}` : selectedCourse;
    const finalSlot = `${startTime} - ${endTime}`;

    try {
      await submitAttendance(finalCourseId, date, finalSlot, recordsArray);
      setSubmitting(false);
      setSubmitSuccess(true);
      
      // Clear fields on success
      setTimeout(() => {
        setSelectedCourse('');
        setCustomCourseCode('');
        setCustomCourseTitle('');
        setAttendanceMarks({});
        setSubmitSuccess(false);
      }, 3000);
    } catch (err) {
      console.error('Error submitting attendance roster:', err);
      setSubmitting(false);
      alert('Failed to submit attendance ledger. Please check database connection.');
    }
  };

  const isCustomValid = selectedCourse !== 'custom' || (customCourseCode.trim() !== '' && customCourseTitle.trim() !== '');

  return (
    <div className="marking-engine-container">
      <div className="marking-header">
        <h2>Attendance Marking Engine</h2>
        <p>Digitally capture real-time roll calls and feed MERN ledger endpoints.</p>
      </div>

      {/* Selection Control Panel */}
      <div className="selection-panel card-box">
        <div className="selection-fields-grid">
          {/* Select Subject */}
          <div className="input-block">
            <label><BookOpen size={14} /> Select Course</label>
            <select 
              value={selectedCourse} 
              onChange={(e) => {
                setSelectedCourse(e.target.value);
                setAttendanceMarks({});
              }}
              disabled={submitting || submitSuccess}
            >
              <option value="">-- Choose a Course --</option>
              {courses.map(course => (
                <option key={course._id || course.id} value={course._id || course.id}>
                  {course.code} - {course.title}
                </option>
              ))}
              <option value="custom">-- Enter Custom Course --</option>
            </select>
          </div>
          
          {/* Date Selector */}
          <div className="input-block">
            <label><Calendar size={14} /> Date</label>
            <input 
              type="date" 
              value={date} 
              onChange={(e) => setDate(e.target.value)} 
              disabled={submitting || submitSuccess}
            />
          </div>

          {/* Manual Time Frame Picker */}
          <div className="input-block">
            <label><Clock size={14} /> Time Frame</label>
            <div className="time-range-group">
              <input 
                type="time" 
                value={startTime} 
                onChange={(e) => setStartTime(e.target.value)} 
                disabled={submitting || submitSuccess}
              />
              <span className="time-divider">to</span>
              <input 
                type="time" 
                value={endTime} 
                onChange={(e) => setEndTime(e.target.value)} 
                disabled={submitting || submitSuccess}
              />
            </div>
          </div>
        </div>

        {/* Custom Course Allocation */}
        {selectedCourse === 'custom' && (
          <div className="custom-course-details-row">
             <div className="input-block">
                <label>Custom Course Code</label>
                <input 
                  type="text" 
                  placeholder="e.g. PHY-101"
                  value={customCourseCode}
                  onChange={(e) => setCustomCourseCode(e.target.value)}
                  disabled={submitting || submitSuccess}
                />
             </div>
             <div className="input-block flex-grow-2">
                <label>Custom Course Title</label>
                <input 
                  type="text" 
                  placeholder="e.g. Intro to Applied Physics"
                  value={customCourseTitle}
                  onChange={(e) => setCustomCourseTitle(e.target.value)}
                  disabled={submitting || submitSuccess}
                />
             </div>
          </div>
        )}
      </div>

      {/* Submit Banner Message */}
      {submitSuccess && (
        <div className="success-notification-card">
          <Check size={20} />
          <span>Attendance Ledger successfully submitted to Mongo database! Roster locked.</span>
        </div>
      )}

      {/* Roster Container */}
      {selectedCourse && !submitSuccess && roster.length > 0 && isCustomValid && (
        <div className="roster-card card-box">
          <div className="roster-header-actions">
            <div className="roster-title-stats">
              <Users size={18} />
              <h3>Course Enrollment ({roster.length} Students)</h3>
            </div>
            <div className="roster-bulk-buttons">
              <button className="btn-bulk btn-present" onClick={() => handleBulkMark('Present')}>
                <Check size={14} /> Mark All Present
              </button>
              <button className="btn-bulk btn-absent" onClick={() => handleBulkMark('Absent')}>
                <X size={14} /> Mark All Absent
              </button>
            </div>
          </div>

          <div className="marking-table-wrapper">
            <table className="marking-table">
              <thead>
                <tr>
                  <th>Roll Number</th>
                  <th>Student Name</th>
                  <th className="text-center">Status Selection</th>
                  <th className="text-right">Attendance %</th>
                </tr>
              </thead>
              <tbody>
                {roster.map(student => {
                  const studentId = student._id || student.id;
                  const status = attendanceMarks[studentId];
                  const stats = getStudentAttendanceStats(studentId);
                  
                  // Color codes for cumulative attendance percentage
                  let pctColor = 'text-primary';
                  if (stats.classesConducted > 0) {
                    if (stats.percentage < 75) pctColor = 'text-error';
                    else if (stats.percentage < 85) pctColor = 'text-warning';
                  }

                  return (
                    <tr key={studentId} className="marking-student-row">
                      <td className="font-mono font-medium">{student.rollNumber}</td>
                      <td>{student.name}</td>
                      <td>
                        <div className="action-buttons-group">
                          <button 
                            className={`mark-btn present ${status === 'Present' ? 'active' : ''}`}
                            onClick={() => handleMarkStatus(studentId, 'Present')}
                          >
                            <Check size={14} /> <span>P</span>
                          </button>
                          <button 
                            className={`mark-btn late ${status === 'Late' ? 'active' : ''}`}
                            onClick={() => handleMarkStatus(studentId, 'Late')}
                          >
                            <Clock size={14} /> <span>L</span>
                          </button>
                          <button 
                            className={`mark-btn absent ${status === 'Absent' ? 'active' : ''}`}
                            onClick={() => handleMarkStatus(studentId, 'Absent')}
                          >
                            <X size={14} /> <span>A</span>
                          </button>
                        </div>
                      </td>
                      <td className="text-right">
                        <span className={`stats-pct ${pctColor}`}>{stats.percentage}%</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Empty States */}
      {selectedCourse && roster.length === 0 && (
        <div className="empty-state-card card-box">
          <AlertCircle size={28} className="text-secondary" />
          <p>No students enrolled in this course roster. Use the directory to register students.</p>
        </div>
      )}
      
      {selectedCourse === 'custom' && !isCustomValid && (
        <div className="empty-state-card card-box">
          <AlertCircle size={28} className="text-secondary" />
          <p>Please specify custom Course Code and Course Title above to map roster entries.</p>
        </div>
      )}

      {/* Sticky Bottom Summary Banner */}
      {selectedCourse && roster.length > 0 && isCustomValid && !submitSuccess && (
        <div className="floating-summary-banner">
          <div className="tallies-layout">
            <div className="tally-group">
              <span className="label">Attendance Summary</span>
              <div className="tally-values">
                <span className="tally present">
                  <span className="count">{tallies.present}</span> Present
                </span>
                <span className="tally absent">
                  <span className="count">{tallies.absent}</span> Absent
                </span>
                <span className="tally late">
                  <span className="count">{tallies.late}</span> Late
                </span>
                {tallies.unmarked > 0 && (
                  <span className="tally unmarked">
                    <span className="count">{tallies.unmarked}</span> Unmarked
                  </span>
                )}
              </div>
            </div>

            <button 
              className="btn-submit-ledger"
              onClick={handleSubmitLedger}
              disabled={submitting || tallies.unmarked > 0}
            >
              {submitting ? (
                <>
                  <RefreshCw className="animate-spin" size={16} />
                  <span>Processing...</span>
                </>
              ) : (
                <>
                  <span>Submit Attendance Ledger</span>
                  <Send size={16} />
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default AttendanceMarker;
