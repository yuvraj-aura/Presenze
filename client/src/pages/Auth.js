import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import { User, Mail, Lock, Shield, Eye, EyeOff, ArrowRight, ShieldCheck, BarChart3 } from 'lucide-react';
import './Auth.css';

const Auth = () => {
  const { currentUser, loginUser, registerUser, authLoading } = useAppContext();
  const [isLogin, setIsLogin] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'student'
  });

  useEffect(() => {
    if (!authLoading && currentUser) {
      navigate('/');
    }
  }, [currentUser, authLoading, navigate]);

  const handleChange = (e) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isLogin) {
        const result = await loginUser(formData.email, formData.password);
        if (result.success) {
          navigate('/');
        } else {
          setError(result.message);
        }
      } else {
        const result = await registerUser(
          formData.name,
          formData.email,
          formData.password,
          formData.role
        );
        if (result.success) {
          navigate('/');
        } else {
          setError(result.message);
        }
      }
    } catch (err) {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const switchMode = () => {
    setIsLogin(!isLogin);
    setError('');
    setShowPassword(false);
  };

  if (authLoading) {
    return (
      <div className="auth-loading-screen">
        <div className="auth-loading-spinner"></div>
        <p>Verifying session...</p>
      </div>
    );
  }

  return (
    <div className="auth-page-wrapper">
      <div className="auth-split-container">
        {/* Left Panel: Branding & Atmospheric Visual */}
        <div className="auth-branding-panel">
          <div className="branding-content">
            <div className="branding-logo">
              <span className="logo-text">Presenze</span>
            </div>

            {isLogin ? (
              <>
                <h1 className="branding-headline">
                  Precision in every <br />
                  <span className="highlight">presence.</span>
                </h1>
                <p className="branding-desc">
                  Enterprise-grade attendance tracking designed for modern academic institutions.
                </p>
              </>
            ) : (
              <>
                <h1 className="branding-headline">
                  Join the Faculty <br />
                  <span className="highlight">Ecosystem</span>
                </h1>
                <p className="branding-desc">
                  Streamline your classroom management with Presenze. Authenticated registration for verified institutional members.
                </p>
              </>
            )}
          </div>

          {/* Feature cards (visible on Register mode) */}
          {!isLogin && (
            <div className="feature-cards-grid">
              <div className="feature-card">
                <ShieldCheck size={22} className="feature-icon" />
                <h4>Secure SSO</h4>
                <p>Identity verified via institutional protocols.</p>
              </div>
              <div className="feature-card">
                <BarChart3 size={22} className="feature-icon" />
                <h4>Live Analytics</h4>
                <p>Automated student participation tracking.</p>
              </div>
            </div>
          )}

          {/* Dot pattern overlay */}
          <div className="dot-pattern-overlay"></div>
        </div>

        {/* Right Panel: Auth Form */}
        <div className="auth-form-panel">
          {/* Mobile-only logo */}
          <div className="mobile-logo">
            <span className="logo-text">Presenze</span>
          </div>

          <div className="form-header">
            <h2>{isLogin ? 'Welcome back' : 'Faculty Registration'}</h2>
            <p>
              {isLogin
                ? 'Please enter your credentials to access Presenze.'
                : 'Please provide your official credentials.'}
            </p>
          </div>

          {error && (
            <div className="auth-error-alert">
              <span className="error-dot"></span>
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="auth-form">
            {/* Full Name (Register only) */}
            {!isLogin && (
              <div className="auth-field">
                <label htmlFor="auth-name">Full Name</label>
                <div className="field-input-wrapper">
                  <User size={18} className="field-icon" />
                  <input
                    id="auth-name"
                    type="text"
                    name="name"
                    required
                    placeholder="e.g. Dr. Helena Richards"
                    value={formData.name}
                    onChange={handleChange}
                  />
                </div>
              </div>
            )}

            {/* Email */}
            <div className="auth-field">
              <label htmlFor="auth-email">{isLogin ? 'Faculty Email' : 'Institutional Email'}</label>
              <div className="field-input-wrapper">
                <Mail size={18} className="field-icon" />
                <input
                  id="auth-email"
                  type="email"
                  name="email"
                  required
                  placeholder={isLogin ? 'name@university.edu' : 'h.richards@university.edu'}
                  value={formData.email}
                  onChange={handleChange}
                />
              </div>
            </div>

            {/* Password */}
            <div className="auth-field">
              <label htmlFor="auth-password">Password</label>
              <div className="field-input-wrapper">
                <Lock size={18} className="field-icon" />
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  required
                  placeholder="••••••••"
                  value={formData.password}
                  onChange={handleChange}
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {/* Role selector (Register only) */}
            {!isLogin && (
              <div className="auth-field">
                <label>Select Role</label>
                <div className="role-toggle-group">
                  <label className={`role-chip ${formData.role === 'student' ? 'active' : ''}`}>
                    <input
                      type="radio"
                      name="role"
                      value="student"
                      checked={formData.role === 'student'}
                      onChange={handleChange}
                    />
                    <User size={15} />
                    <span>Student</span>
                  </label>
                  <label className={`role-chip ${formData.role === 'faculty' ? 'active' : ''}`}>
                    <input
                      type="radio"
                      name="role"
                      value="faculty"
                      checked={formData.role === 'faculty'}
                      onChange={handleChange}
                    />
                    <Shield size={15} />
                    <span>Faculty</span>
                  </label>
                </div>
              </div>
            )}

            {/* Remember + Forgot (Login only) */}
            {isLogin && (
              <div className="auth-extras-row">
                <label className="remember-checkbox">
                  <input type="checkbox" />
                  <span>Remember Me</span>
                </label>
                <button type="button" className="forgot-link" onClick={() => alert('Password reset flow coming soon.')}>
                  Forgot Password?
                </button>
              </div>
            )}

            {/* Submit */}
            <button type="submit" className="auth-submit-btn" disabled={loading}>
              {loading ? (
                <span className="btn-loading">Processing...</span>
              ) : (
                <>
                  <span>{isLogin ? 'Sign In to Dashboard' : 'Register'}</span>
                  <ArrowRight size={18} />
                </>
              )}
            </button>
          </form>

          {/* Toggle mode footer */}
          <div className="auth-mode-toggle">
            <p>
              {isLogin ? 'New faculty member?' : 'Already have an account?'}
              <button type="button" className="toggle-link" onClick={switchMode}>
                {isLogin ? 'Request access' : 'Back to Login'}
              </button>
            </p>
          </div>
        </div>
      </div>

      {/* Minimal footer */}
      <footer className="auth-footer-bar">
        <span className="footer-status">System Operational</span>
        <div className="footer-links">
          <span>v1.0.0-Beta</span>
          <span>Privacy Policy</span>
        </div>
      </footer>
    </div>
  );
};

export default Auth;
