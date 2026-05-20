import React from 'react';
import { useAppContext } from '../../context/AppContext';
import './Footer.css';

const Footer = () => {
  const { systemOnline } = useAppContext();

  return (
    <footer className="footer">
      <div className="footer-content">
        <div className="footer-left">
          <div className={`status-indicator ${systemOnline ? 'online' : 'offline'}`}>
            <span className={`status-dot ${systemOnline ? 'online' : 'offline'}`}></span>
            <span>{systemOnline ? 'System Operational' : 'System Offline (Reconnecting...)'}</span>
          </div>
          <span className="sync-time">Last Synced: {new Date().toLocaleTimeString()}</span>
        </div>
        
        <div className="footer-right">
          <a href="#" className="footer-link">Documentation</a>
          <a href="#" className="footer-link">Support</a>
          <span className="version-tag">v1.0.0-beta</span>
        </div>
      </div>
      <div className="footer-bottom">
        <p>&copy; {new Date().getFullYear()} Presenze Attendance System. All rights reserved.</p>
      </div>
    </footer>
  );
};

export default Footer;
