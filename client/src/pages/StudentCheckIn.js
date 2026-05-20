import React, { useState } from 'react';
import { useAppContext } from '../context/AppContext';
import { CheckCircle, Clock, BookOpen, User, Calendar as CalendarIcon, Save } from 'lucide-react';
import './StudentCheckIn.css';

const StudentCheckIn = () => {
  const { studentSubmitAttendance } = useAppContext();
  
  const [formData, setFormData] = useState({
    name: '',
    rollNumber: '',
    courseCode: '',
    courseTitle: '',
    date: new Date().toISOString().split('T')[0],
    startTime: '09:00',
    endTime: '11:00' // default 2 hrs per user request flexibility
  });

  const [isSubmitted, setIsSubmitted] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.name || !formData.courseCode || !formData.courseTitle) return;

    studentSubmitAttendance({
      name: formData.name,
      rollNumber: formData.rollNumber || `TMP_${Date.now()}`,
      courseCode: formData.courseCode,
      courseTitle: formData.courseTitle,
      date: formData.date,
      slot: `${formData.startTime} - ${formData.endTime}`
    });

    setIsSubmitted(true);
    setTimeout(() => {
      setFormData(prev => ({
        ...prev,
        name: '',
        rollNumber: '',
        courseCode: '',
        courseTitle: '',
      }));
      setIsSubmitted(false);
    }, 3000);
  };

  return (
    <div className="student-checkin-container">
      <div className="page-header">
        <div>
          <h2>Student Self-Service Check-In</h2>
          <p>Submit your attendance for a class session.</p>
        </div>
      </div>

      <div className="checkin-panel card-box">
        {isSubmitted ? (
          <div className="success-banner">
            <CheckCircle size={24} />
            <div>
              <h3>You're all set!</h3>
              <p>Your attendance has been successfully recorded.</p>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="checkin-form">
            <div className="form-section">
              <h3 className="section-title"><User size={18} className="inline-icon"/> Student Details</h3>
              <div className="form-row">
                <div className="form-group flex-1">
                  <label>Full Name *</label>
                  <input 
                    type="text" 
                    name="name"
                    required
                    placeholder="e.g. Jane Doe"
                    value={formData.name}
                    onChange={handleChange}
                  />
                </div>
                <div className="form-group flex-1">
                  <label>Roll Number (Optional)</label>
                  <input 
                    type="text" 
                    name="rollNumber"
                    placeholder="e.g. 2K24/CO/01"
                    value={formData.rollNumber}
                    onChange={handleChange}
                  />
                </div>
              </div>
            </div>

            <div className="form-section">
              <h3 className="section-title"><BookOpen size={18} className="inline-icon"/> Course Details</h3>
              <div className="form-row">
                <div className="form-group flex-1">
                  <label>Course Code *</label>
                  <input 
                    type="text" 
                    name="courseCode"
                    required
                    placeholder="e.g. COE-202"
                    value={formData.courseCode}
                    onChange={handleChange}
                  />
                </div>
                <div className="form-group flex-2" style={{ flex: 2 }}>
                  <label>Course Name *</label>
                  <input 
                    type="text" 
                    name="courseTitle"
                    required
                    placeholder="e.g. Data Structures & Algorithms"
                    value={formData.courseTitle}
                    onChange={handleChange}
                  />
                </div>
              </div>
            </div>

            <div className="form-section">
              <h3 className="section-title"><Clock size={18} className="inline-icon"/> Session Details</h3>
              <div className="form-row">
                <div className="form-group flex-1">
                  <label><CalendarIcon size={14} className="inline-icon"/> Date *</label>
                  <input 
                    type="date" 
                    name="date"
                    required
                    value={formData.date}
                    onChange={handleChange}
                  />
                </div>
                <div className="form-group flex-2" style={{ flex: 2 }}>
                  <label><Clock size={14} className="inline-icon"/> Duration *</label>
                  <div className="time-inputs">
                    <input 
                      type="time" 
                      name="startTime"
                      required
                      value={formData.startTime}
                      onChange={handleChange}
                    />
                    <span className="time-separator">to</span>
                    <input 
                      type="time" 
                      name="endTime"
                      required
                      value={formData.endTime}
                      onChange={handleChange}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="form-actions">
              <button type="submit" className="btn-primary btn-submit-checkin">
                <Save size={18} />
                Submit Attendance
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default StudentCheckIn;
