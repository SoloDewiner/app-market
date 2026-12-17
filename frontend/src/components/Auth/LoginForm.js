import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FiEye, FiEyeOff } from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';
import { useNavigate, useLocation } from 'react-router-dom';
import CountdownPanel from '../common/CountdownPanel';
import './AuthForms.css';

const LoginForm = ({ onSwitchToRegister, onClose }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const twoFactorCodeRef = React.useRef(twoFactorCode);
  twoFactorCodeRef.current = twoFactorCode;
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [twoFactorRequired, setTwoFactorRequired] = useState(false);
  const [is2FAPrompt, setIs2FAPrompt] = useState(false);
  const [authData, setAuthData] = useState(null); // Store auth data for countdown
  
  const { login, loginCountdown, setAuthState } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const loginSuccess = location.state && location.state.loginSuccess;

  const handleSubmit = (e) => {
    e.preventDefault();
    performLogin();
  };

  const performLogin = async () => {
    setError('');
    setIs2FAPrompt(false); // Reset prompt state on each new submission
    setLoading(true);

    try {
      const code = twoFactorRequired ? twoFactorCodeRef.current : null;
      const result = await login(email, password, code);

      if (result.success) {
        // Store the authentication data to be used after countdown
        setAuthData({ token: result.token, user: result.user });
        // Navigate with state instead of setting local state
        navigate('/signin', { state: { loginSuccess: true } });
      } else {
        if (result.twoFactorRequired) {
          setTwoFactorRequired(true);
          setIs2FAPrompt(true); // This is the initial prompt for the 2FA code
          // Auto-focus the 2FA input after it appears
          setTimeout(() => {
            const twoFactorInput = document.getElementById('twoFactorCode');
            if (twoFactorInput) twoFactorInput.focus();
          }, 100);
        }
        setError(result.error);
      }
    } catch (err) {
      setError('An unexpected error occurred. Please try again.');
      console.error('Login error:', err); 
    } finally {
      setLoading(false);
    }
  };


  // Handle 2FA code input change with validation and auto-submit
  const handle2FACodeChange = (e) => {
    const value = e.target.value.replace(/\D/g, '').slice(0, 6); // Only allow digits, max 6
    setTwoFactorCode(value);
    
    // Auto-submit when 6 digits are entered
    if (value.length === 6) {
      setTimeout(performLogin, 0);
    }
  };

  // Handle 2FA code key press
  const handle2FACodeKeyPress = (e) => {
    if (e.key === 'Enter' && twoFactorCode.length === 6) {
      e.preventDefault(); // Prevent default form submission on Enter
      performLogin();
    }
  };

  if (loginSuccess) {
    return (
      <motion.div
        className="auth-form-container"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <CountdownPanel
          title="Success"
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
        <h2>Welcome Back</h2>
        <p>Sign in to your account</p>
      </div>
      
      <AnimatePresence>
        {error && (
          <motion.div 
            className={`auth-error ${is2FAPrompt ? 'twofa-required' : ''}`}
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
          <label htmlFor="email">Email</label>
          <input
            type="email"
            id="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            disabled={loading || twoFactorRequired}
          />
        </div>
        
        <div className="form-group">
          <label htmlFor="password">Password</label>
          <div className="password-input-container">
            <input
              type={showPassword ? "text" : "password"}
              id="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              disabled={loading || twoFactorRequired}
            />
            <button
              type="button"
              className="password-toggle-btn"
              onClick={() => setShowPassword(!showPassword)}
              disabled={loading || twoFactorRequired}
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <FiEyeOff size={18} /> : <FiEye size={18} />}
            </button>
          </div>
        </div>
        
        {twoFactorRequired && (
          <div className="form-group">
            <label htmlFor="twoFactorCode">2FA Code</label>
            <input
              type="text"
              id="twoFactorCode"
              value={twoFactorCode}
              onChange={handle2FACodeChange}
              onKeyPress={handle2FACodeKeyPress}
              required
              disabled={loading}
              placeholder="Enter 6-digit code"
              maxLength="6"
              style={{ textAlign: 'center', fontFamily: 'monospace', fontSize: '1.2rem', letterSpacing: '0.2em' }}
            />
            <p className="form-help">Enter the code from your authenticator app</p>
          </div>
        )}
        
        <motion.button
          type="submit"
          className="auth-submit-btn"
          disabled={loading}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
        >
          {loading ? (twoFactorRequired ? 'Verifying...' : 'Signing In...') : (twoFactorRequired ? 'Verify 2FA' : 'Sign In')}
        </motion.button>
      </form>
      
      <div className="auth-switch">
        <p>Don't have an account?{' '}
          <button 
            onClick={onSwitchToRegister}
            className="auth-switch-link"
            disabled={loading}
          >
            Sign Up
          </button>
        </p>
      </div>
    </motion.div>
  );
};

export default LoginForm;
