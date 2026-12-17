import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FiCheck, FiX, FiAlertTriangle, FiInfo } from 'react-icons/fi';
import { useNotification } from '../../context/NotificationContext';
import './Notification.css';

const Notification = ({ notification }) => {
  const { removeNotification } = useNotification();
  
  const { id, type = 'info', title, message, autoDismiss = true, duration = 5000 } = notification;
  const [progress, setProgress] = useState(100);
  
  useEffect(() => {
    if (autoDismiss) {
      const startTime = Date.now();
      const interval = setInterval(() => {
        const elapsed = Date.now() - startTime;
        const newProgress = Math.max(0, 100 - (elapsed / duration) * 100);
        setProgress(newProgress);
        
        if (elapsed >= duration) {
          clearInterval(interval);
          removeNotification(id);
        }
      }, 50);
      
      return () => clearInterval(interval);
    }
  }, [id, autoDismiss, removeNotification, duration]);
  
  const getIcon = () => {
    switch (type) {
      case 'success':
        return <FiCheck />;
      case 'error':
        return <FiX />;
      case 'warning':
        return <FiAlertTriangle />;
      default:
        return <FiInfo />;
    }
  };
  
  const getClassName = () => {
    return `notification notification--${type}`;
  };
  
  return (
    <AnimatePresence>
      <motion.div
        className={getClassName()}
        initial={{ opacity: 0, y: -20, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -20, scale: 0.95 }}
        transition={{ duration: 0.3 }}
      >
        <div className="notification__progress" style={{ width: `${progress}%` }} />
        <div className="notification__icon">
          {getIcon()}
        </div>
        <div className="notification__content">
          {title && <h4 className="notification__title">{title}</h4>}
          {message && <p className="notification__message">{message}</p>}
        </div>
        <button 
          className="notification__close"
          onClick={() => removeNotification(id)}
          aria-label="Close notification"
        >
          <FiX />
        </button>
      </motion.div>
    </AnimatePresence>
  );
};

export default Notification;
