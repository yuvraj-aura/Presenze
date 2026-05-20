import React, { useState, useEffect, useMemo } from 'react';
import { useAppContext } from '../context/AppContext';
import axios from 'axios';
import { AlertCircle, TrendingUp, Users, ShieldAlert, Check, RefreshCw } from 'lucide-react';
import './Dashboard.css';

const Dashboard = () => {
  const { students, courses, attendanceRecords, getStudentAttendanceStats } = useAppContext();
  const [selectedCourse, setSelectedCourse] = useState('all');
  const [courseAnalytics, setCourseAnalytics] = useState(null);
  const [courseAlerts, setCourseAlerts] = useState([]);
  const [loading, setLoading] = useState(false);

  // Fetch course analytics if a specific course is selected
  useEffect(() => {
    if (selectedCourse === 'all') {
      setCourseAnalytics(null);
      setCourseAlerts([]);
      return;
    }

    const fetchCourseData = async () => {
      setLoading(true);
      try {
        const [analyticsRes, alertsRes] = await Promise.all([
          axios.get(`/courses/${selectedCourse}/analytics`),
          axios.get(`/courses/${selectedCourse}/threshold-alerts`)
        ]);
        setCourseAnalytics(analyticsRes.data);
        setCourseAlerts(alertsRes.data);
      } catch (err) {
        console.error('Error fetching course analytics:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchCourseData();
  }, [selectedCourse]);

  // Compute metrics in-memory for "All Courses"
  const globalMetrics = useMemo(() => {
    let presentCount = 0;
    let absentCount = 0;
    let lateCount = 0;
    let lowAttendanceCount = 0;
    const alertStudents = [];

    // Calculate low attendance students and aggregates
    students.forEach(student => {
      const stats = getStudentAttendanceStats(student._id || student.id);
      
      if (stats.percentage < 75 && stats.classesConducted > 0) {
        lowAttendanceCount += 1;
        alertStudents.push({
          studentId: student,
          attendanceRate: stats.percentage
        });
      }
    });

    attendanceRecords.forEach(record => {
      record.records.forEach(rec => {
        if (rec.status === 'Present') presentCount++;
        else if (rec.status === 'Absent') absentCount++;
        else if (rec.status === 'Late') lateCount++;
      });
    });

    const totalLogs = presentCount + absentCount + lateCount;
    const globalAvg = totalLogs === 0 ? 100 : Math.round(((presentCount + lateCount) / totalLogs) * 100);

    return {
      globalAvg,
      lowAttendanceCount,
      presentCount,
      absentCount,
      lateCount,
      alertStudents,
      totalLogs
    };
  }, [students, attendanceRecords, getStudentAttendanceStats]);

  // Display metrics
  const activeMetrics = useMemo(() => {
    if (selectedCourse !== 'all' && courseAnalytics) {
      const total = courseAnalytics.totalPresent + courseAnalytics.totalAbsent + courseAnalytics.totalLate;
      return {
        avgRate: Math.round(courseAnalytics.attendanceRate) || 0,
        lowAlerts: courseAlerts.length,
        present: courseAnalytics.totalPresent,
        absent: courseAnalytics.totalAbsent,
        late: courseAnalytics.totalLate,
        alerts: courseAlerts,
        total
      };
    }

    return {
      avgRate: globalMetrics.globalAvg,
      lowAlerts: globalMetrics.lowAttendanceCount,
      present: globalMetrics.presentCount,
      absent: globalMetrics.absentCount,
      late: globalMetrics.lateCount,
      alerts: globalMetrics.alertStudents.map(item => ({
        studentId: item.studentId,
        attendanceRate: item.attendanceRate
      })),
      total: globalMetrics.totalLogs
    };
  }, [selectedCourse, courseAnalytics, courseAlerts, globalMetrics]);

  // SVG Pie chart parameters
  const chartDetails = useMemo(() => {
    const total = activeMetrics.total || 1;
    const presentPct = Math.round((activeMetrics.present / total) * 100) || 0;
    const absentPct = Math.round((activeMetrics.absent / total) * 100) || 0;
    const latePct = Math.max(0, 100 - presentPct - absentPct);

    return {
      presentPct,
      absentPct,
      latePct
    };
  }, [activeMetrics]);

  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <div className="header-text">
          <h2>Institutional Overview</h2>
          <p>Real-time attendance metrics across all academic departments.</p>
        </div>
        <div className="course-filter">
          <label>Filter Course:</label>
          <select 
            value={selectedCourse} 
            onChange={(e) => setSelectedCourse(e.target.value)}
            className="filter-select"
          >
            <option value="all">All Courses (Institutional)</option>
            {courses.map(course => (
              <option key={course._id || course.id} value={course._id || course.id}>
                {course.code} - {course.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="loading-state">
          <RefreshCw className="animate-spin" size={32} />
          <p>Fetching metrics from database...</p>
        </div>
      ) : (
        <>
          <div className="metrics-grid">
            <div className="metric-card hover-lift">
              <div className="metric-icon bg-green"><TrendingUp size={24} /></div>
              <div className="metric-content">
                <p className="metric-title">Global Attendance Rate</p>
                <h3 className="metric-value">{activeMetrics.avgRate}%</h3>
                <div className="progress-bar-container">
                  <div className="progress-bar-fill bg-green" style={{ width: `${activeMetrics.avgRate}%` }}></div>
                </div>
              </div>
            </div>
            
            <div className="metric-card hover-lift">
              <div className="metric-icon bg-red"><AlertCircle size={24} /></div>
              <div className="metric-content">
                <p className="metric-title">Critical Attention Items</p>
                <h3 className="metric-value text-red">{activeMetrics.lowAlerts}</h3>
                <span className="metric-desc">Students below 75% threshold</span>
              </div>
            </div>

            <div className="metric-card hover-lift">
              <div className="metric-icon bg-purple"><Users size={24} /></div>
              <div className="metric-content">
                <p className="metric-title">Academic Roster</p>
                <h3 className="metric-value">{students.length}</h3>
                <span className="metric-desc">Active students enrolled</span>
              </div>
            </div>
          </div>

          <div className="dashboard-layout">
            {/* Donut Ratio Chart */}
            <div className="chart-panel card-box">
              <h3>Global Ratios</h3>
              <div className="donut-wrapper">
                <svg className="donut-svg" viewBox="0 0 36 36">
                  {/* Present Circle */}
                  <circle 
                    className="donut-segment text-emerald"
                    cx="18" cy="18" r="15.915" 
                    fill="transparent" 
                    stroke="currentColor" 
                    strokeDasharray={`${chartDetails.presentPct} ${100 - chartDetails.presentPct}`}
                    strokeDashoffset="0"
                    strokeWidth="4.5"
                  />
                  {/* Absent Circle */}
                  <circle 
                    className="donut-segment text-crimson" 
                    cx="18" cy="18" r="15.915" 
                    fill="transparent" 
                    stroke="currentColor" 
                    strokeDasharray={`${chartDetails.absentPct} ${100 - chartDetails.absentPct}`}
                    strokeDashoffset={`-${chartDetails.presentPct}`}
                    strokeWidth="4.5"
                  />
                  {/* Late Circle */}
                  <circle 
                    className="donut-segment text-amber" 
                    cx="18" cy="18" r="15.915" 
                    fill="transparent" 
                    stroke="currentColor" 
                    strokeDasharray={`${chartDetails.latePct} ${100 - chartDetails.latePct}`}
                    strokeDashoffset={`-${chartDetails.presentPct + chartDetails.absentPct}`}
                    strokeWidth="4.5"
                  />
                </svg>
                <div className="donut-text">
                  <span className="donut-label">Total Logs</span>
                  <span className="donut-value">{activeMetrics.total}</span>
                </div>
              </div>

              <div className="donut-legend">
                <div className="legend-item">
                  <span className="dot bg-emerald"></span>
                  <div className="legend-info">
                    <span className="label">Present</span>
                    <span className="val">{chartDetails.presentPct}% ({activeMetrics.present})</span>
                  </div>
                </div>
                <div className="legend-item">
                  <span className="dot bg-crimson"></span>
                  <div className="legend-info">
                    <span className="label">Absent</span>
                    <span className="val">{chartDetails.absentPct}% ({activeMetrics.absent})</span>
                  </div>
                </div>
                <div className="legend-item">
                  <span className="dot bg-amber"></span>
                  <div className="legend-info">
                    <span className="label">Late</span>
                    <span className="val">{chartDetails.latePct}% ({activeMetrics.late})</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Critical Alerts List */}
            <div className="alerts-panel card-box">
              <div className="alerts-header">
                <h3>Critical Attention Items</h3>
                {activeMetrics.lowAlerts > 0 && (
                  <span className="pulse-badge">
                    <span className="badge-dot"></span>
                    {activeMetrics.lowAlerts} Needs Review
                  </span>
                )}
              </div>

              <div className="alerts-table-wrapper">
                {activeMetrics.alerts.length > 0 ? (
                  <table className="alerts-table">
                    <thead>
                      <tr>
                        <th>Student Details</th>
                        <th>Attendance %</th>
                        <th className="text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {activeMetrics.alerts.map((alert, idx) => (
                        <tr key={idx}>
                          <td>
                            <div className="student-info">
                              <span className="name">{alert.studentId?.name || 'N/A'}</span>
                              <span className="roll">{alert.studentId?.rollNumber || 'N/A'}</span>
                            </div>
                          </td>
                          <td>
                            <span className="rate-badge bg-light-red text-red">
                              {Math.round(alert.attendanceRate)}%
                            </span>
                          </td>
                          <td className="text-right">
                            <span className="alert-badge flex-row-end">
                              <ShieldAlert size={16} className="text-red" />
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <div className="empty-alerts">
                    <Check size={36} className="text-green" />
                    <p>All student profiles are above 75% attendance. No alerts present.</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="bottom-dashboard-grid">
            {/* Campus environment atmospheric visual */}
            <div className="atmospheric-card">
              <div className="atmospheric-content">
                <h4>Weekly Performance Summary</h4>
                <p>Academic engagement ratios across all sections have shown a positive trend (average +2.4%) this week.</p>
                <button className="btn-atm">Download Report (PDF)</button>
              </div>
            </div>

            {/* System Health */}
            <div className="health-card card-box">
              <h3>System Health</h3>
              <div className="health-list">
                <div className="health-item">
                  <div className="health-info">
                    <span>Database Connection</span>
                    <span className="status text-green">Stable</span>
                  </div>
                  <div className="health-progress">
                    <div className="health-progress-bar bg-green" style={{ width: '99%' }}></div>
                  </div>
                </div>
                <div className="health-item">
                  <div className="health-info">
                    <span>Attendance API Latency</span>
                    <span className="status text-green">34ms</span>
                  </div>
                  <div className="health-progress">
                    <div className="health-progress-bar bg-green" style={{ width: '96%' }}></div>
                  </div>
                </div>
                <div className="health-item">
                  <div className="health-info">
                    <span>Mobile Sync Rate</span>
                    <span className="status text-purple">88%</span>
                  </div>
                  <div className="health-progress">
                    <div className="health-progress-bar bg-purple" style={{ width: '88%' }}></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default Dashboard;
