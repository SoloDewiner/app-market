import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { FiMenu, FiX, FiSun, FiMoon, FiUser, FiLogOut, FiUser as FiUserProfile } from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';
import CountdownPanel from '../common/CountdownPanel';
import BalanceBadge from '../common/BalanceBadge/BalanceBadge';
import './Navigation.css';

const Navigation = ({ onOpenAuthModal }) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [theme, setTheme] = useState('system');
  const [isProfileDropdownOpen, setIsProfileDropdownOpen] = useState(false);
  const [showSignOutVerification, setShowSignOutVerification] = useState(false);
  const [showSignOutCountdown, setShowSignOutCountdown] = useState(false);
  
  const { user, logout } = useAuth();
  
  const profileDropdownRef = useRef(null);

  useEffect(() => {
    console.log('showSignOutVerification state changed:', showSignOutVerification);
  }, [showSignOutVerification]);

  useEffect(() => {
    console.log('isProfileDropdownOpen state changed:', isProfileDropdownOpen);
  }, [isProfileDropdownOpen]);
  
  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (profileDropdownRef.current && !profileDropdownRef.current.contains(event.target)) {
        // Reset sign-out verification when closing dropdown
        setShowSignOutVerification(false);
        setIsProfileDropdownOpen(false);
      }
    };
    
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Initialize theme from localStorage or system preference
  useEffect(() => {
    const savedTheme = localStorage.getItem('theme');
    const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    
    // Default to dark theme if no preference saved
    const initialTheme = savedTheme || (systemPrefersDark ? 'dark' : 'light');
    
    setTheme(initialTheme);
    document.querySelector('.landing-page')?.setAttribute('data-theme', initialTheme);
  }, []);

  // Toggle theme
  const toggleTheme = () => {
    const newTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(newTheme);
    localStorage.setItem('theme', newTheme);
    document.querySelector('.landing-page')?.setAttribute('data-theme', newTheme);
  };

  // Toggle mobile menu
  const toggleMenu = () => {
    console.log('Toggling mobile menu');
    console.log('Current isMenuOpen state:', isMenuOpen);
    setIsMenuOpen(!isMenuOpen);
  };

  // Handle sign out
  const handleSignOut = () => {
    console.log('handleSignOut called');
    setShowSignOutCountdown(true);
  };
  
  // Handle actual sign out after countdown
  const handleSignOutConfirmed = () => {
    console.log('handleSignOutConfirmed called');
    logout(true, true); // Skip session expiration modal and notification since we already showed countdown
    setIsProfileDropdownOpen(false);
    setShowSignOutVerification(false);
    setShowSignOutCountdown(false);
    
    // Force redirect to main page after logout
    setTimeout(() => {
      window.location.href = '/';
    }, 100);
  };
  
  // Handle sign out click (shows verification)
  const handleSignOutClick = () => {
    console.log('handleSignOutClick triggered');
    setShowSignOutVerification(true);
  };
  
  // Cancel sign out
  const cancelSignOut = () => {
    console.log('Cancel sign out clicked');
    setShowSignOutVerification(false);
  };
  
  // Toggle profile dropdown
  const toggleProfileDropdown = () => {
    console.log('toggleProfileDropdown triggered');
    // Reset sign-out verification when toggling dropdown
    if (isProfileDropdownOpen) {
      setShowSignOutVerification(false);
    }
    setIsProfileDropdownOpen(prev => !prev);
  };

  return (
    <motion.nav 
      className="navbar"
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <div className="nav-container">
        <Link to="/" style={{ textDecoration: 'none', color: 'inherit' }}>
          <motion.div 
            className="nav-logo"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <span>AppMarket</span>
          </motion.div>
        </Link>
        
        <ul className={`nav-menu ${isMenuOpen ? 'active' : ''}`}>
          <motion.li 
            className="nav-item"
            whileHover={{ y: -2 }}
            transition={{ type: "spring", stiffness: 400, damping: 10 }}
          >
            <Link to="/products" className="nav-link">Products</Link>
          </motion.li>
          <motion.li 
            className="nav-item"
            whileHover={{ y: -2 }}
            transition={{ type: "spring", stiffness: 400, damping: 10 }}
          >
            <a href="/#features" className="nav-link">Features</a>
          </motion.li>
          <motion.li 
            className="nav-item"
            whileHover={{ y: -2 }}
            transition={{ type: "spring", stiffness: 400, damping: 10 }}
          >
            <a href="/#testimonials" className="nav-link">Testimonials</a>
          </motion.li>
          <motion.li 
            className="nav-item"
            whileHover={{ y: -2 }}
            transition={{ type: "spring", stiffness: 400, damping: 10 }}
          >
            <a href="/#pricing" className="nav-link">Pricing</a>
          </motion.li>
          <motion.li 
            className="nav-item"
            whileHover={{ y: -2 }}
            transition={{ type: "spring", stiffness: 400, damping: 10 }}
          >
            <a href="/#contact" className="nav-link">Contact</a>
          </motion.li>
        </ul>
        
        <div className="nav-buttons">
          {user && (
            <div className="nav-balance">
              <BalanceBadge amount={user.balanceUSD} />
            </div>
          )}
          <motion.button 
            className="theme-toggle"
            onClick={toggleTheme}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: 'easeOut' }}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            aria-label="Toggle theme"
          >
            {theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches) ? 
              <FiSun /> : <FiMoon />}
          </motion.button>
          
          {user ? (
            <div className="profile-container" ref={profileDropdownRef}>
              <motion.button 
                className="profile-button"
                onClick={toggleProfileDropdown}
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, ease: 'easeOut' }}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                aria-label="User profile"
              >
                <div className="profile-avatar">
                  {user.email.charAt(0).toUpperCase()}
                </div>
              </motion.button>
              
              {isProfileDropdownOpen && (
                <motion.div 
                  className="profile-dropdown"
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.2 }}
                >
                  <div className="profile-dropdown-header">
                    <div className="profile-dropdown-avatar">
                      {user.email.charAt(0).toUpperCase()}
                    </div>
                    <div className="profile-dropdown-info">
                      <div className="profile-dropdown-email">{user.email}</div>
                      <div className="profile-dropdown-role">
                        {user.roles && user.roles.length > 0 ? user.roles.join(', ') : 'User'}
                      </div>
                    </div>
                  </div>
                  
                  <div className="profile-dropdown-divider"></div>
                  
                  <motion.button 
                    className="profile-dropdown-item"
                    onClick={() => {
                      window.location.href = '/dashboard';
                    }}
                    whileHover={{ backgroundColor: 'rgba(255, 255, 255, 0.1)' }}
                  >
                    <FiUserProfile />
                    <span>Dashboard</span>
                  </motion.button>
                  
                  <div className="profile-dropdown-item-wrapper">
                    {!showSignOutVerification ? (
                      <motion.button 
                        className="profile-dropdown-item"
                        onClick={handleSignOutClick}
                        whileHover={{ backgroundColor: 'rgba(255, 255, 255, 0.1)' }}
                      >
                        <FiLogOut />
                        <span>Sign Out</span>
                      </motion.button>
                    ) : (
                      <div className="sign-out-prompt">
                        <p className="sign-out-prompt-text">Are you sure you want to sign out?</p>
                      </div>
                    )}
                    
                    {showSignOutCountdown ? (
                      <div className="sign-out-countdown">
                        <CountdownPanel
                          title="Signing Out"
                          message="Redirecting in {countdown} seconds..."
                          initialCount={2}
                          onCountdownComplete={handleSignOutConfirmed}
                          variant="success"
                        />
                      </div>
                    ) : showSignOutVerification ? (
                      <div className="sign-out-verification">
                        <button 
                          className="sign-out-verify-btn"
                          onClick={handleSignOut}
                        >
                          Confirm
                        </button>
                        <button 
                          className="sign-out-cancel-btn"
                          onClick={cancelSignOut}
                        >
                          Cancel
                        </button>
                      </div>
                    ) : null}
                  </div>
                </motion.div>
              )}
            </div>
          ) : (
            <motion.button 
              className="auth-button"
              onClick={onOpenAuthModal}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <FiUser />
              <span>Sign In</span>
            </motion.button>
          )}
          
          {/* Hide mobile menu button but keep it in the DOM for other pages */}
          <motion.button 
            className="menu-toggle hidden"
            onClick={toggleMenu}
            whileTap={{ scale: 0.9 }}
            aria-label="Toggle menu"
          >
            {isMenuOpen ? <FiX /> : <FiMenu />}
          </motion.button>
        </div>
      </div>
    </motion.nav>
  );
};

export default Navigation;
