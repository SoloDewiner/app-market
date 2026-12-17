import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import CountdownPanel from '../common/CountdownPanel';
import authStateManager from '../../utils/authStateManager';
import './SessionExpiration.css';

const SessionExpiration = ({ onRedirect, isLogout = false }) => {
  const [countdown, setCountdown] = useState(isLogout ? 2 : 3);

  useEffect(() => {
    console.log('SessionExpiration component mounted');
    
    // Update auth state to indicate session is expired
    authStateManager.setState('expired');
    
    const countdownInterval = setInterval(() => {
      setCountdown(prev => {
        console.log('Countdown:', prev);
        if (prev <= 1) {
          clearInterval(countdownInterval);
          console.log('Countdown finished, calling onRedirect');
          if (onRedirect) {
            onRedirect();
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      console.log('SessionExpiration component unmounting');
      clearInterval(countdownInterval);
    };
  }, [onRedirect]);

  // Prevent background scrolling and apply theme
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    
    // Apply theme to session expiration overlay
    const savedTheme = localStorage.getItem('theme');
    const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const currentTheme = savedTheme || (systemPrefersDark ? 'dark' : 'light');
    
    const overlay = document.querySelector('.session-expiration-overlay');
    if (overlay) {
      overlay.setAttribute('data-theme', currentTheme);
    }
    
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, []);

  return (
    <div className="session-expiration-overlay">
      <motion.div 
        className="session-expiration-modal"
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.3 }}
      >
        <div className="session-expiration-content">
          <CountdownPanel
            title={isLogout ? "Logging Out" : "Session Expired"}
            message={isLogout ? 
              "Redirecting to main page in {countdown} seconds..." : 
              "Redirecting to main page in {countdown} seconds..."}
            initialCount={isLogout ? 2 : 3}
            onCountdownComplete={onRedirect}
            variant="error"
            showIcon={true}
          />
        </div>
      </motion.div>
    </div>
  );
};

export default SessionExpiration;
