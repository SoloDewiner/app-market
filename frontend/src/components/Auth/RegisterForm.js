import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FiEye, FiEyeOff } from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';
import { useNavigate, useLocation } from 'react-router-dom';
import CountdownPanel from '../common/CountdownPanel';
import './AuthForms.css';

const RegisterForm = ({ onSwitchToLogin, onClose }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [authData, setAuthData] = useState(null); // Store auth data for countdown
  
  const { register, setAuthState } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  
  // Check if registration was successful from location state
  const registerSuccess = location.state && location.state.registerSuccess;

  useEffect(() => {
    if (registerSuccess) {
      // Auto-redirect after countdown completes
    }
  }, [registerSuccess]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    // Validate passwords match (only when confirm password field is visible)
    if (!showPassword && password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    
    // Validate password strength
    if (password.length < 6) {
      setError('Password must be at least 6 characters long');
      return;
    }
    
    setLoading(true);
    
    try {
      const result = await register(email, password);
      
      if (result.success) {
        // Store the authentication data to be used after countdown
        setAuthData({ token: result.token, user: result.user });
        // Navigate with state instead of setting local state
        navigate('/signup', { state: { registerSuccess: true } });
      } else {
        setError(result.error);
      }
    } catch (err) {
      setError('An unexpected error occurred. Please try again.');
      console.error('Registration error:', err);
    } finally {
      setLoading(false);
    }
  };

  if (registerSuccess) {
    return (
      <motion.div
        className="auth-form-container"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <CountdownPanel
          title="Account Created Successfully"
          message="Redirecting to dashboard in {countdown} seconds..."
          initialCount={3}
          onCountdownComplete={() => {
            // Set the authentication state
            if (authData) {
              setAuthState(authData.token, authData.user);
            }
            if (onClose) {
              onClose();
            }
            navigate('/dashboard');
          }}
          variant="success"
        />
      </motion.div>
    );
  }

  return (
    <motion.div 
      className="auth-form-container"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <div className="auth-form-header">
        <h2>Create Account</h2>
        <p>Sign up for a new account</p>
      </div>
      
      <AnimatePresence>
        {error && (
          <motion.div 
            className="auth-error"
            initial={{ opacity: 0, y: -10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.95 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
          >
            {error}
          </motion.div>
        )}
      </AnimatePresence>
      
      <form onSubmit={handleSubmit} className="auth-form">
        <div className="form-group">
          <label htmlFor="register-email">Email</label>
          <input
            type="email"
            id="register-email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            disabled={loading}
          />
        </div>
        
        <div className="form-group">
          <label htmlFor="register-password">Password</label>
          <div className="password-input-container">
            <input
              type={showPassword ? "text" : "password"}
              id="register-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              disabled={loading}
            />
            <button
              type="button"
              className="password-toggle-btn"
              onClick={() => setShowPassword(!showPassword)}
              disabled={loading}
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <FiEyeOff size={18} /> : <FiEye size={18} />}
            </button>
          </div>
          <small>Must be at least 6 characters</small>
        </div>
        
        {!showPassword && (
          <div className="form-group">
            <label htmlFor="confirm-password">Confirm Password</label>
            <input
              type="password"
              id="confirm-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              disabled={loading}
            />
          </div>
        )}
        
        <motion.button
          type="submit"
          className="auth-submit-btn"
          disabled={loading}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
        >
          {loading ? 'Creating Account...' : 'Sign Up'}
        </motion.button>
      </form>
      
      <div className="auth-switch">
        <p>Already have an account?{' '}
          <button 
            onClick={() => navigate('/signin')}
            className="auth-switch-link"
            disabled={loading}
          >
            Sign In
          </button>
        </p>
      </div>
    </motion.div>
  );
};

export default RegisterForm;
