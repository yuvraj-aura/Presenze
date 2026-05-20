import React from 'react';
import './App.css';
import { Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Layout/Navbar';
import Footer from './components/Layout/Footer';

import Dashboard from './pages/Dashboard';
import CourseManager from './pages/CourseManager';
import AttendanceMarker from './pages/AttendanceMarker';
import StudentDirectory from './pages/StudentDirectory';
import StudentProfile from './pages/StudentProfile';
import StudentCheckIn from './pages/StudentCheckIn';
import Auth from './pages/Auth';
import { useAppContext } from './context/AppContext';

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { currentUser, authLoading } = useAppContext();

  if (authLoading) {
    return (
      <div className="auth-spinner" style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        Loading authentication...
      </div>
    );
  }

  if (!currentUser) {
    return <Navigate to="/auth" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(currentUser.role)) {
    return <Navigate to={currentUser.role === 'student' ? '/student-checkin' : '/'} replace />;
  }

  return children;
};

function App() {
  return (
    <div className="App">
      <Navbar />
      <main className="main-content">
        <Routes>
          <Route path="/auth" element={<Auth />} />
          
          {/* Faculty Routes */}
          <Route path="/" element={
            <ProtectedRoute allowedRoles={['faculty']}>
              <Dashboard />
            </ProtectedRoute>
          } />
          <Route path="/courses" element={
            <ProtectedRoute allowedRoles={['faculty']}>
              <CourseManager />
            </ProtectedRoute>
          } />
          <Route path="/mark" element={
            <ProtectedRoute allowedRoles={['faculty']}>
              <AttendanceMarker />
            </ProtectedRoute>
          } />
          <Route path="/directory" element={
            <ProtectedRoute allowedRoles={['faculty']}>
              <StudentDirectory />
            </ProtectedRoute>
          } />
          <Route path="/directory/:id" element={
            <ProtectedRoute allowedRoles={['faculty']}>
              <StudentProfile />
            </ProtectedRoute>
          } />

          {/* Student Check-In Route */}
          <Route path="/student-checkin" element={
            <ProtectedRoute allowedRoles={['student', 'faculty']}>
              <StudentCheckIn />
            </ProtectedRoute>
          } />
          
          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}

export default App;

