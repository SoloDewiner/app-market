import React, { createContext, useContext, useState, useCallback, useMemo } from 'react';

const NotificationContext = createContext();

export const useNotification = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotification must be used within a NotificationProvider');
  }
  return context;
};

export const NotificationProvider = ({ children }) => {
  const [notifications, setNotifications] = useState([]);

  const addNotification = useCallback((notification) => {
    const id = Date.now() + Math.random();
    const newNotification = {
      id,
      ...notification,
      timestamp: new Date().toISOString(),
    };
    
    console.log('Adding notification:', newNotification);
    setNotifications(prev => [...prev, newNotification]);
    
    // Auto remove notification after a specified duration, or default to 5 seconds
    const duration = notification.duration || 5000;
    if (notification.autoDismiss !== false) {
      setTimeout(() => {
        console.log('Removing notification:', id);
        setNotifications(prev => prev.filter(notification => notification.id !== id));
      }, duration);
    }
    
    return id;
  }, []);

  const removeNotification = useCallback((id) => {
    console.log('Removing notification with ID:', id);
    setNotifications(prev => prev.filter(notification => notification.id !== id));
  }, []);

  const clearNotifications = useCallback(() => {
    console.log('Clearing all notifications');
    setNotifications([]);
  }, []);

  const value = useMemo(() => ({
    notifications,
    addNotification,
    removeNotification,
    clearNotifications,
  }), [notifications, addNotification, removeNotification, clearNotifications]);

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
};
