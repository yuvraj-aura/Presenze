import React, { useState } from 'react';
import { useAppContext } from '../context/AppContext';
import { Plus, Users } from 'lucide-react';
import './CourseManager.css';

const CourseManager = () => {
  const { courses, addCourse } = useAppContext();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newCourse, setNewCourse] = useState({ code: '', title: '', department: '' });

  const handleAddCourse = (e) => {
    e.preventDefault();
    if (newCourse.code && newCourse.title && newCourse.department) {
      addCourse(newCourse);
      setNewCourse({ code: '', title: '', department: '' });
      setIsModalOpen(false);
    }
  };

  return (
    <div className="course-manager-container">
      <div className="page-header">
        <div>
          <h2>Course Management</h2>
          <p>Manage active courses and student rosters.</p>
        </div>
        <button className="btn-primary" onClick={() => setIsModalOpen(true)}>
          <Plus size={18} />
          <span>New Course</span>
        </button>
      </div>

      <div className="course-grid">
        {courses.map(course => (
          <div className="course-card card-box" key={course.id}>
            <div className="course-card-header">
              <span className="course-code">{course.code}</span>
              <span className="course-dept">{course.department}</span>
            </div>
            <h3 className="course-title">{course.title}</h3>
            
            <div className="course-footer">
              <div className="roster-stat">
                <Users size={16} />
                <span>{course.enrolledIds.length} Enrolled</span>
              </div>
              <button className="btn-secondary">View Roster</button>
            </div>
          </div>
        ))}
      </div>

      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content card-box">
            <div className="modal-header">
              <h3>Create New Course</h3>
              <button className="btn-close" onClick={() => setIsModalOpen(false)}>&times;</button>
            </div>
            <form onSubmit={handleAddCourse}>
              <div className="form-group">
                <label>Course Code</label>
                <input 
                  type="text" 
                  placeholder="e.g., CS-101" 
                  value={newCourse.code} 
                  onChange={(e) => setNewCourse({...newCourse, code: e.target.value})}
                  required
                />
              </div>
              <div className="form-group">
                <label>Course Title</label>
                <input 
                  type="text" 
                  placeholder="e.g., Data Structures" 
                  value={newCourse.title} 
                  onChange={(e) => setNewCourse({...newCourse, title: e.target.value})}
                  required
                />
              </div>
              <div className="form-group">
                <label>Department</label>
                <input 
                  type="text" 
                  placeholder="e.g., Computer Science" 
                  value={newCourse.department} 
                  onChange={(e) => setNewCourse({...newCourse, department: e.target.value})}
                  required
                />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn-secondary" onClick={() => setIsModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn-primary">Create Course</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default CourseManager;
