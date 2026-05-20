import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { User, CheckCircle, LogOut } from 'lucide-react';
import { useAppContext } from '../../context/AppContext';
import './Navbar.css';

const Navbar = () => {
  const location = useLocation();
  const { currentUser, logoutUser, semesterTimeline } = useAppContext();
  const isStudentMode = location.pathname === '/student-checkin';

  const today = new Date();
  const formattedDate = today.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

  const calendarIndicator = (
    <div className="calendar-indicator" title="Current Date">
      <span className="calendar-date">{formattedDate}</span>
    </div>
  );

  // If not logged in, show minimal Navbar
  if (!currentUser) {
    return (
      <nav className="navbar">
        <div className="navbar-left">
          <Link to="/auth" className="brand">Presenze</Link>
          <span className="session-badge">{semesterTimeline}</span>
          {calendarIndicator}
        </div>
      </nav>
    );
  }

  const isFaculty = currentUser.role === 'faculty';

  return (
    <nav className="navbar">
      <div className="navbar-left">
        <Link to={isFaculty ? "/" : "/student-checkin"} className="brand">Presenze</Link>
        <span className="session-badge">{semesterTimeline}</span>
        {calendarIndicator}
      </div>
      
      <div className="navbar-right">
        {isFaculty && (
          <>
            {!isStudentMode ? (
              <Link to="/mark" className="btn-primary" title="Quick Attendance Marker">
                <CheckCircle size={18} />
                <span>Take Attendance</span>
              </Link>
            ) : (
              <Link to="/" className="btn-primary" style={{ background: 'var(--text-secondary)' }}>
                <span>Back to Dashboard</span>
              </Link>
            )}
            
            <Link to={isStudentMode ? "/" : "/student-checkin"} className="user-profile" style={{ textDecoration: 'none', color: 'inherit' }}>
              <User size={20} />
              <span>{isStudentMode ? "Student Mode" : "Faculty Mode"}</span>
            </Link>
          </>
        )}

        {!isFaculty && (
          <div className="user-profile">
            <User size={20} />
            <span>{currentUser.name} (Student)</span>
          </div>
        )}

        <button onClick={logoutUser} className="btn-logout" title="Logout">
          <LogOut size={20} />
        </button>
      </div>
    </nav>
  );
};

export default Navbar;
