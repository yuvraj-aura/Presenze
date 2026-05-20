import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import { Search, ChevronRight, UserPlus, Info, ChevronLeft, AlertTriangle } from 'lucide-react';
import './StudentDirectory.css';

const StudentDirectory = () => {
  const { students, addStudent, getStudentAttendanceStats } = useAppContext();
  const navigate = useNavigate();

  // Search & Filter state
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  // Form State
  const [name, setName] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [department, setDepartment] = useState('Computer Science');
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formMsg, setFormMsg] = useState({ type: '', text: '' });

  // Handle student registration
  const handleRegister = async (e) => {
    e.preventDefault();
    if (!name || !rollNumber || !email) {
      setFormMsg({ type: 'error', text: 'All required fields must be completed.' });
      return;
    }

    setSubmitting(true);
    setFormMsg({ type: '', text: '' });

    const result = await addStudent({ name, rollNumber, department, email });

    setSubmitting(false);
    if (result.success) {
      setFormMsg({ type: 'success', text: `Registered ${name} successfully!` });
      // Reset form
      setName('');
      setRollNumber('');
      setEmail('');
      // Reset msg after 3s
      setTimeout(() => setFormMsg({ type: '', text: '' }), 3000);
    } else {
      setFormMsg({ type: 'error', text: result.message });
    }
  };

  // Filter students based on search
  const filteredStudents = useMemo(() => {
    return students.filter(student =>
      (student.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (student.rollNumber || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (student.department || '').toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [students, searchTerm]);

  // Pagination calculations
  const totalPages = Math.ceil(filteredStudents.length / itemsPerPage) || 1;
  const paginatedStudents = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredStudents.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredStudents, currentPage]);

  const handlePageChange = (page) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  // Helper functions for avatars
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

  return (
    <div className="directory-container">
      <div className="directory-header-row">
        <div>
          <h2>Master Directory</h2>
          <p>Register new profiles and track institutional attendance logs.</p>
        </div>
      </div>

      <div className="directory-layout">
        {/* Registration Form Panel */}
        <div className="registration-panel card-box">
          <div className="panel-header">
            <h3>Student Registration</h3>
            <p>Add a new student to the master roster.</p>
          </div>

          <form onSubmit={handleRegister} className="registration-form">
            <div className="form-group">
              <label>Full Name</label>
              <input 
                type="text" 
                placeholder="e.g. Elena Rodriguez" 
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label>Roll Number</label>
              <input 
                type="text" 
                placeholder="e.g. CS2025-042" 
                value={rollNumber}
                onChange={(e) => setRollNumber(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label>Department</label>
              <select 
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
              >
                <option value="Computer Science">Computer Science</option>
                <option value="Mechanical Engineering">Mechanical Engineering</option>
                <option value="Business Administration">Business Administration</option>
                <option value="Biotechnology">Biotechnology</option>
              </select>
            </div>

            <div className="form-group">
              <label>Email Address</label>
              <input 
                type="email" 
                placeholder="elena.r@university.edu" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            {formMsg.text && (
              <div className={`form-message ${formMsg.type}`}>
                <Info size={16} />
                <span>{formMsg.text}</span>
              </div>
            )}

            <button type="submit" className="btn-register" disabled={submitting}>
              {submitting ? (
                <span>Processing...</span>
              ) : (
                <>
                  <UserPlus size={18} />
                  <span>Register Student</span>
                </>
              )}
            </button>
          </form>

          <div className="registration-info-box">
            <Info size={16} className="text-secondary" />
            <p>Once registered, the student will be immediately visible in the directory and eligible for marking attendance.</p>
          </div>
        </div>

        {/* Directory Listing Panel */}
        <div className="list-panel card-box">
          <div className="table-toolbar">
            <div className="search-box">
              <Search size={18} className="search-icon" />
              <input 
                type="text" 
                placeholder="Search directory..." 
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1); // Reset page on search
                }}
              />
            </div>
            <div className="toolbar-stats">
              <span>{filteredStudents.length} Students Total</span>
            </div>
          </div>

          <div className="table-scroll-container">
            <table className="directory-table">
              <thead>
                <tr>
                  <th>Student Name</th>
                  <th>Roll No.</th>
                  <th>Department</th>
                  <th>Attendance</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {paginatedStudents.map(student => {
                  const stats = getStudentAttendanceStats(student._id || student.id);
                  
                  // Status Logic
                  let statusText = 'Good';
                  let statusClass = 'status-good';
                  if (stats.classesConducted > 0) {
                    if (stats.percentage < 75) {
                      statusText = 'Critical';
                      statusClass = 'status-critical';
                    } else if (stats.percentage < 85) {
                      statusText = 'Warning';
                      statusClass = 'status-warning';
                    }
                  } else {
                    statusText = 'No Records';
                    statusClass = 'status-neutral';
                  }

                  const avatarBg = getAvatarColor(student.name);

                  return (
                    <tr 
                      key={student._id || student.id}
                      onClick={() => navigate(`/directory/${student._id || student.id}`)}
                      className="student-row"
                    >
                      <td>
                        <div className="student-profile-cell">
                          <div className="student-avatar" style={{ backgroundColor: avatarBg }}>
                            {getInitials(student.name)}
                          </div>
                          <span className="student-name-text">{student.name}</span>
                        </div>
                      </td>
                      <td className="font-mono text-secondary">{student.rollNumber}</td>
                      <td className="text-secondary">{student.department}</td>
                      <td>
                        <div className="attendance-metric-cell">
                          <span className={`rate-value ${statusClass}`}>
                            {stats.percentage}%
                          </span>
                          <div className="mini-progress-bar">
                            <div className={`mini-progress-fill ${statusClass}`} style={{ width: `${stats.percentage}%` }}></div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className={`status-pill-badge ${statusClass}`}>
                          {statusText === 'Critical' && <AlertTriangle size={12} />}
                          {statusText}
                        </span>
                      </td>
                    </tr>
                  );
                })}

                {filteredStudents.length === 0 && (
                  <tr>
                    <td colSpan="5" className="empty-results">
                      No student records match your search criteria.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="pagination-bar">
              <span className="page-indicator">
                Showing {Math.min(filteredStudents.length, (currentPage - 1) * itemsPerPage + 1)} - {Math.min(filteredStudents.length, currentPage * itemsPerPage)} of {filteredStudents.length} Students
              </span>
              <div className="pagination-buttons">
                <button 
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage === 1}
                  className="btn-page"
                >
                  <ChevronLeft size={16} />
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
                  <button
                    key={p}
                    onClick={() => handlePageChange(p)}
                    className={`btn-page ${currentPage === p ? 'active' : ''}`}
                  >
                    {p}
                  </button>
                ))}
                <button 
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage === totalPages}
                  className="btn-page"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default StudentDirectory;
