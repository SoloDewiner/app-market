import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FiSun, FiMoon, FiBell, FiMenu } from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';
import NotificationDropdown from './NotificationDropdown';
import { renderNotification } from '../../utils/notificationTemplates';
import './DashboardHeader.css';
import Avatar from '../common/Avatar/Avatar';
import BalanceBadge from '../common/BalanceBadge/BalanceBadge';

const DashboardHeader = ({ user, sidebarOpen, onToggleSidebar }) => {
  const [theme, setTheme] = useState('dark');
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [loadingNotifications, setLoadingNotifications] = useState(false);
  const { logout, validateCurrentToken, token } = useAuth();
  const notificationsRef = useRef(null);

  // Format time for display
  const formatNotificationTime = (timestamp) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
    return date.toLocaleDateString();
  };

  // Fetch notifications from backend
  const fetchNotifications = async () => {
    try {
      // Validate token first before fetching notifications
      const isValid = await validateCurrentToken(false);
      if (!isValid) {
        console.log('Token invalid during notification fetch');
        return;
      }

      setLoadingNotifications(true);
      const authToken = token || localStorage.getItem('authToken');
      
      if (!authToken) return;

      const response = await fetch('/api/notifications?limit=10', {
        headers: { 'Authorization': `Bearer ${authToken}` }
      });
      
      if (response.ok) {
        const data = await response.json();
        setNotifications(data.notifications.map(n => {
          // Render notification from code and data
          const rendered = renderNotification(n.code, n.data || {});
          return {
            id: n._id,
            type: rendered.type,
            title: rendered.title,
            message: rendered.message,
            time: formatNotificationTime(n.createdAt),
            read: n.read,
            link: n.link || null
          };
        }));
      }
    } catch (error) {
      console.error('Error fetching notifications:', error);
    } finally {
      setLoadingNotifications(false);
    }
  };

  // Initialize theme from localStorage or system preference
  useEffect(() => {
    const savedTheme = localStorage.getItem('theme');
    const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const initialTheme = savedTheme || (systemPrefersDark ? 'dark' : 'light');
    setTheme(initialTheme);
    document.querySelector('.landing-page')?.setAttribute('data-theme', initialTheme);

    const handleClickOutside = (event) => {
      if (notificationsRef.current && !notificationsRef.current.contains(event.target)) {
        setNotificationsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    
    // Fetch notifications on mount
    fetchNotifications();
    
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const toggleTheme = () => {
    const newTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(newTheme);
    localStorage.setItem('theme', newTheme);
    document.querySelector('.landing-page')?.setAttribute('data-theme', newTheme);
  };

  const handleMarkAllAsRead = async () => {
    try {
      const authToken = token || localStorage.getItem('authToken');
      await fetch('/api/notifications/mark-read', {
        method: 'POST',
        headers: { 
          'Authorization': `Bearer ${authToken}`,
          'Content-Type': 'application/json'
        }
      });
      setNotifications(notifications.map(n => ({ ...n, read: true })));
    } catch (error) {
      console.error('Error marking all as read:', error);
    }
  };

  const handleMarkOneAsRead = async (id) => {
    try {
      const authToken = token || localStorage.getItem('authToken');
      await fetch(`/api/notifications/${id}/read`, {
        method: 'PATCH',
        headers: { 'Authorization': `Bearer ${authToken}` }
      });
      setNotifications(notifications.map(n => n.id === id ? { ...n, read: true } : n));
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  const getDisplayName = () => user?.displayName || user?.email || 'User';

  return (
    <header className="dashboard-header">
      <div className="header-left">
        <motion.button
          className="mobile-menu-toggle"
          onClick={onToggleSidebar}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          aria-label="Toggle sidebar"
        >
          <FiMenu size={24} />
        </motion.button>
        <motion.div 
          className="nav-logo"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          <a href="/" style={{ textDecoration: 'none', color: 'inherit' }}>
            <span>AppMarket</span>
          </a>
        </motion.div>
      </div>
      
      <div className="header-right">
        <div className="header-balance">
          <BalanceBadge amount={user?.balanceUSD} />
        </div>
        <motion.button 
          className="theme-toggle"
          onClick={toggleTheme}
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: 'easeOut' }}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
        >
          {theme === 'dark' ? <FiSun size={20} /> : <FiMoon size={20} />}
        </motion.button>
        
        <div className="notifications-container" ref={notificationsRef}>
          <motion.button 
            className="notifications-toggle"
            onClick={() => setNotificationsOpen(!notificationsOpen)}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: 'easeOut' }}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            aria-label="Toggle notifications"
          >
            <FiBell size={20} />
            {unreadCount > 0 && (
              <span className="notification-badge">{unreadCount}</span>
            )}
          </motion.button>
          <AnimatePresence>
            {notificationsOpen && (
              <NotificationDropdown 
                notifications={notifications} 
                onMarkAllAsRead={handleMarkAllAsRead} 
                onMarkOneAsRead={handleMarkOneAsRead}
                onClose={() => setNotificationsOpen(false)}
                unreadCount={unreadCount}
              />
            )}
          </AnimatePresence>
        </div>
        
        <div className="user-profile">
          <motion.div 
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: 'easeOut' }}
            whileHover={{ scale: 1.05 }} 
            whileTap={{ scale: 0.95 }}
          >
            <Avatar 
              size="md"
              selectedIconUrl={user?.selectedIconUrl}
              selectedIcon={user?.selectedIcon}
              profilePicture={user?.profilePicture}
              displayName={user?.displayName}
              email={user?.email}
              title={getDisplayName()}
            />
          </motion.div>
          <div className="user-info">
            <span className="user-name">{getDisplayName()}</span>
            <span className="user-role">{user?.roles?.map(role => role.charAt(0).toUpperCase() + role.slice(1)).join(', ') || 'User'}</span>
          </div>
        </div>
      </div>
    </header>
  );
};

export default DashboardHeader;
