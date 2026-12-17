import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import LoginForm from './LoginForm';
import RegisterForm from './RegisterForm';
import './AuthModal.css';

const AuthModal = ({ isOpen, onClose }) => {
  const [authMode, setAuthMode] = useState('login'); // 'login' or 'register'
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated } = useAuth();
  const previousPath = React.useRef(location.pathname);

  // Redirect authenticated users to dashboard
  useEffect(() => {
    if (isAuthenticated() && isOpen) {
      // Close the modal first
      if (onClose) onClose();
      // Then navigate to dashboard
      navigate('/dashboard');
    }
  }, [isAuthenticated, isOpen, navigate, onClose]);

  const switchToLogin = () => {
    setAuthMode('login');
    navigate('/signin');
  };
  
  const switchToRegister = () => {
    setAuthMode('register');
    navigate('/signup');
  };
  
  // Handle modal close
  const handleClose = () => {
    // Check if we're currently showing a success message with countdown
    const isLoginSuccess = location.state && location.state.loginSuccess;
    const isRegisterSuccess = location.state && location.state.registerSuccess;
    
    // Only navigate away if not in countdown state
    if (!isLoginSuccess && !isRegisterSuccess) {
      // Navigate back to the previous page
      if (location.pathname === '/signin' || location.pathname === '/signup') {
        navigate(previousPath.current);
      }
      if (onClose) onClose();
    } else if (onClose) {
      // Just call onClose if in countdown state
      onClose();
    }
  };

  // Detect auth mode from URL
  useEffect(() => {
    if (location.pathname === '/signup') {
      setAuthMode('register');
    } else if (location.pathname === '/signin') {
      setAuthMode('login');
    }
  }, [location.pathname]);

  // Update URL when auth mode changes
  useEffect(() => {
    if (isOpen) {
      // Store the previous path before changing
      previousPath.current = location.pathname;
      
      // Only navigate if we're not already on the auth pages
      // and not in a success state
      const isLoginSuccess = location.state && location.state.loginSuccess;
      const isRegisterSuccess = location.state && location.state.registerSuccess;
      
      if (location.pathname !== '/signin' && location.pathname !== '/signup' && 
          !isLoginSuccess && !isRegisterSuccess) {
        navigate(authMode === 'login' ? '/signin' : '/signup');
      }
    }
  }, [isOpen, authMode, navigate, location.pathname]);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div 
        className="auth-modal-overlay"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={handleClose}
      >
        <motion.div 
          className="auth-modal-content"
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.8, opacity: 0 }}
          onClick={(e) => e.stopPropagation()}
        >
          <button 
            className="auth-modal-close"
            onClick={handleClose}
            aria-label="Close modal"
          >
            ×
          </button>
          
          {authMode === 'login' ? (
            <LoginForm onSwitchToRegister={switchToRegister} onClose={handleClose} />
          ) : (
            <RegisterForm onSwitchToLogin={switchToLogin} onClose={handleClose} />
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default AuthModal;
