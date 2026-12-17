import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FiHome, FiUser, FiShoppingBag, FiCreditCard, FiPackage, FiSettings, FiLogOut, FiMenu, FiX, FiUsers, FiShield, FiMonitor, FiBarChart2, FiBox, FiMessageSquare } from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';
import AccessRestricted from '../common/AccessRestricted';
import './Sidebar.css';

const Sidebar = ({ isOpen, activeTab, onTabChange, onToggle, onClose }) => {
  const { logout, user, canAccessSubscriptionsTab, token } = useAuth();
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [wasOpenedForLogout, setWasOpenedForLogout] = useState(false);
  const [supportUnreadCount, setSupportUnreadCount] = useState(0);

  useEffect(() => {
    // Hide logout confirmation when sidebar is closed
    if (!isOpen) {
      setShowLogoutConfirm(false);
    }
  }, [isOpen]);

  // Fetch support unread count
  const fetchSupportUnreadCount = useCallback(async () => {
    try {
      const response = await fetch('/api/support/unread-count', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      if (response.ok) {
        const data = await response.json();
        setSupportUnreadCount(data.unreadCount || 0);
      }
    } catch (err) {
      console.error('Error fetching support unread count:', err);
    }
  }, [token]);

  // Fetch unread count on mount and when tab changes
  useEffect(() => {
    if (user) {
      fetchSupportUnreadCount();
    }
  }, [user, activeTab, fetchSupportUnreadCount]);

  // Listen for support messages read event
  useEffect(() => {
    const handleMessagesRead = () => {
      fetchSupportUnreadCount();
    };
    window.addEventListener('support-messages-read', handleMessagesRead);
    return () => {
      window.removeEventListener('support-messages-read', handleMessagesRead);
    };
  }, [fetchSupportUnreadCount]);

  const canAccessSubs = canAccessSubscriptionsTab();
  
  const menuItems = [
    { id: 'overview', label: 'Overview', icon: FiHome },
    { id: 'account', label: 'Account', icon: FiUser },
    { id: 'subscriptions', label: 'Subscriptions', icon: FiShoppingBag, disabled: !canAccessSubs },
    { id: 'payments', label: 'Payments', icon: FiCreditCard },
    { id: 'support', label: 'Support', icon: FiMessageSquare, badge: supportUnreadCount },
  ];

  const ownerMenuItems = [
    { id: 'product-management', label: 'Product Management', icon: FiBox },
    { id: 'admin-management', label: 'Admin Management', icon: FiUsers },
    { id: 'system-monitor', label: 'System Monitor', icon: FiMonitor },
    { id: 'system-settings', label: 'System Settings', icon: FiSettings },
  ];

  const isOwner = user && user.roles && user.roles.includes('owner');
  // Admin panel access requires being active (owners are always considered active)
  const isAdmin = user && user.roles && user.isActive !== false && (user.roles.includes('owner') || user.roles.includes('admin'));

  const adminPanelItems = [
    { id: 'admin-dashboard', label: 'Admin Dashboard', icon: FiShield },
    { id: 'user-management', label: 'User Management', icon: FiUsers },
    { id: 'analytics', label: 'Analytics', icon: FiBarChart2 },
    { id: 'reports', label: 'Reports', icon: FiPackage },
  ];

  const handleLogoutClick = () => {
    if (!isOpen) {
      setWasOpenedForLogout(true); // Track that we opened the sidebar for this
      onToggle();
      // Wait for sidebar animation to complete before showing logout confirmation
      setTimeout(() => {
        setShowLogoutConfirm(true);
      }, 350); // Slightly longer than the 0.3s animation duration
    } else {
      setWasOpenedForLogout(false); // It was already open
      setShowLogoutConfirm(true);
    }
  };

  const confirmLogout = () => {
    logout();
    setShowLogoutConfirm(false);
    setWasOpenedForLogout(false); // Reset state
  };

  const cancelLogout = () => {
    setShowLogoutConfirm(false);
    if (wasOpenedForLogout) {
      onToggle(); // Close the sidebar if we opened it for logout
    }
    setWasOpenedForLogout(false); // Reset state
  };

  return (
    <>
      <motion.div 
        className={`sidebar ${isOpen ? 'open' : 'closed'}`}
        initial={false}
        animate={{ width: isOpen ? 250 : 70 }}
        transition={{ duration: 0.3 }}
      >
        <div className="sidebar-header">
          <AnimatePresence>
            {isOpen && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="sidebar-logo"
              >
                <h2>Dashboard</h2>
              </motion.div>
            )}
          </AnimatePresence>
          <button 
            className="sidebar-toggle"
            onClick={onToggle}
          >
            {isOpen ? <FiX size={20} /> : <FiMenu size={20} />}
          </button>
        </div>

        <nav className="sidebar-nav">
          <ul>
            {menuItems.map((item) => {
              const Icon = item.icon;
              return (
                <motion.li 
                  key={item.id}
                  className={`sidebar-item ${activeTab === item.id ? 'active' : ''} ${item.disabled ? 'disabled' : ''}`}
                  whileHover={{ x: item.disabled ? 0 : 5 }}
                  onClick={() => !item.disabled && onTabChange(item.id)}
                >
                  <div className="sidebar-icon-wrapper">
                    <Icon size={20} className={`sidebar-icon ${item.disabled ? 'disabled' : ''}`} />
                    {item.badge > 0 && !isOpen && (
                      <span className="sidebar-badge-mini">{item.badge > 9 ? '9+' : item.badge}</span>
                    )}
                  </div>
                  <AnimatePresence>
                    {isOpen && (
                      <motion.span
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -10 }}
                        className={`sidebar-label ${item.disabled ? 'disabled' : ''}`}
                      >
                        {item.label}
                        {item.disabled && (
                          <span className="restricted-indicator"> (Restricted)</span>
                        )}
                        {item.badge > 0 && (
                          <span className="sidebar-badge">{item.badge > 99 ? '99+' : item.badge}</span>
                        )}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </motion.li>
              );
            })}
            
            {/* Admin panel section - visible to both owners and admins */}
            {isAdmin && (
              <>
                <motion.div 
                  className="sidebar-separator"
                  initial={{ opacity: 0, scaleX: 0 }}
                  animate={{ opacity: 1, scaleX: 1 }}
                  exit={{ opacity: 0, scaleX: 0 }}
                >
                  <div className="separator-line"></div>
                  <AnimatePresence>
                    {isOpen && (
                      <motion.span
                        className="separator-label"
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -10 }}
                      >
                        Admin Panel
                      </motion.span>
                    )}
                  </AnimatePresence>
                </motion.div>
                
                {adminPanelItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <motion.li 
                      key={item.id}
                      className={`sidebar-item admin-item ${activeTab === item.id ? 'active' : ''}`}
                      whileHover={{ x: 5 }}
                      onClick={() => onTabChange(item.id)}
                    >
                      <Icon size={20} className="sidebar-icon" />
                      <AnimatePresence>
                        {isOpen && (
                          <motion.span
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -10 }}
                            className="sidebar-label"
                          >
                            {item.label}
                          </motion.span>
                        )}
                      </AnimatePresence>
                    </motion.li>
                  );
                })}
              </>
            )}
            
            {/* Owner-only section */}
            {isOwner && (
              <>
                <motion.div 
                  className="sidebar-separator"
                  initial={{ opacity: 0, scaleX: 0 }}
                  animate={{ opacity: 1, scaleX: 1 }}
                  exit={{ opacity: 0, scaleX: 0 }}
                >
                  <div className="separator-line"></div>
                  <AnimatePresence>
                    {isOpen && (
                      <motion.span
                        className="separator-label"
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -10 }}
                      >
                        Owner Panel
                      </motion.span>
                    )}
                  </AnimatePresence>
                </motion.div>
                
                {ownerMenuItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <motion.li 
                      key={item.id}
                      className={`sidebar-item owner-item ${activeTab === item.id ? 'active' : ''}`}
                      whileHover={{ x: 5 }}
                      onClick={() => onTabChange(item.id)}
                    >
                      <Icon size={20} className="sidebar-icon" />
                      <AnimatePresence>
                        {isOpen && (
                          <motion.span
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -10 }}
                            className="sidebar-label"
                          >
                            {item.label}
                          </motion.span>
                        )}
                      </AnimatePresence>
                    </motion.li>
                  );
                })}
              </>
            )}
          </ul>
        </nav>

        <div className="sidebar-footer">
          <motion.li 
            className="sidebar-item logout-item"
            whileHover={{ x: 5 }}
            onClick={handleLogoutClick}
          >
            <FiLogOut size={20} className="sidebar-icon" />
            <AnimatePresence>
              {isOpen && (
                <motion.span
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  className="sidebar-label"
                >
                  Logout
                </motion.span>
              )}
            </AnimatePresence>
          </motion.li>
          
          <AnimatePresence>
            {showLogoutConfirm && isOpen && (
              <motion.div 
                className="logout-confirmation"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
              >
                <p>Are you sure you want to logout?</p>
                <div className="logout-buttons">
                  <button className="btn-confirm" onClick={confirmLogout}>Yes</button>
                  <button className="btn-cancel" onClick={cancelLogout}>No</button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
      
      {/* Overlay for mobile */}
      <AnimatePresence>
        {isOpen && (
          <motion.div 
            className="sidebar-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
        )}
      </AnimatePresence>
    </>
  );
};

export default Sidebar;
