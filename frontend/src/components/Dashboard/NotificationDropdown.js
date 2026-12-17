import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiCheckCircle, FiAlertCircle, FiInfo, FiCreditCard, FiPackage, FiShield, FiSettings } from 'react-icons/fi';
import './NotificationDropdown.css';

const NotificationDropdown = ({ notifications, onMarkAllAsRead, onMarkOneAsRead, onClose, unreadCount }) => {
  const navigate = useNavigate();

  const getIcon = (type) => {
    switch (type) {
      case 'success':
        return <FiCheckCircle className="notification-icon success" />;
      case 'error':
        return <FiAlertCircle className="notification-icon error" />;
      case 'payment':
        return <FiCreditCard className="notification-icon payment" />;
      case 'subscription':
        return <FiPackage className="notification-icon subscription" />;
      case 'security':
        return <FiShield className="notification-icon security" />;
      case 'system':
        return <FiSettings className="notification-icon system" />;
      case 'warning':
        return <FiAlertCircle className="notification-icon warning" />;
      default:
        return <FiInfo className="notification-icon info" />;
    }
  };

  const handleNotificationClick = (notification) => {
    // Mark as read if not already
    if (!notification.read) {
      onMarkOneAsRead(notification.id);
    }
    // Navigate to the link if available
    if (notification.link) {
      onClose();
      navigate(notification.link);
    }
  };

  return (
    <motion.div 
      className="notification-dropdown"
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.2 }}
      onClick={(e) => e.stopPropagation()} // Prevent closing when clicking inside
    >
      <div className="notification-dropdown-header">
        <h3>Notifications</h3>
        <button onClick={onMarkAllAsRead} className="mark-all-read-btn" disabled={unreadCount === 0}>
          Mark all as read
        </button>
      </div>
      <div className="notification-list">
        {notifications.length > 0 ? (
          notifications.map(notification => (
            <div 
              key={notification.id} 
              className={`notification-item ${notification.read ? 'read' : ''} ${notification.link ? 'clickable' : ''}`}
              onClick={() => handleNotificationClick(notification)}
              role={notification.link ? 'button' : undefined}
              tabIndex={notification.link ? 0 : undefined}
            >
              {getIcon(notification.type)}
              <div className="notification-content">
                <h4>{notification.title}</h4>
                <p>{notification.message}</p>
                <span className="notification-time">{notification.time}</span>
              </div>
              {!notification.read && (
                <button 
                  className="mark-one-read-btn"
                  onClick={(e) => {
                    e.stopPropagation(); // Prevent navigation when clicking the mark-read button
                    onMarkOneAsRead(notification.id);
                  }}
                  aria-label={`Mark notification as read`}
                >
                  <span className="dot"></span>
                </button>
              )}
            </div>
          ))
        ) : (
          <div className="no-notifications">
            <p>No new notifications</p>
          </div>
        )}
      </div>
    </motion.div>
  );
};

export default NotificationDropdown;
