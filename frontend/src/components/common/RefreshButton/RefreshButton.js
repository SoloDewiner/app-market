import React, { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import PropTypes from 'prop-types';
import { FiRefreshCw, FiCheck, FiX } from 'react-icons/fi';
import './RefreshButton.css';

/**
 * Reusable refresh button with spinning and success/error animations
 */
const RefreshButton = ({ 
  onRefresh, 
  size = 18, 
  className = '', 
  title = 'Refresh',
  disabled = false,
  showStatusDuration = 2000,
  showLabel = false,
  label = 'Refresh'
}) => {
  const [refreshing, setRefreshing] = useState(false);
  const [refreshStatus, setRefreshStatus] = useState(null); // 'success' | 'error' | null

  const handleRefresh = useCallback(async () => {
    if (refreshing || refreshStatus !== null || disabled) return;
    
    setRefreshing(true);
    setRefreshStatus(null);
    
    try {
      const result = await onRefresh();
      // If onRefresh returns false, treat as error
      setRefreshStatus(result === false ? 'error' : 'success');
    } catch (error) {
      console.error('Refresh error:', error);
      setRefreshStatus('error');
    } finally {
      setRefreshing(false);
      // Clear status after duration
      setTimeout(() => setRefreshStatus(null), showStatusDuration);
    }
  }, [onRefresh, refreshing, refreshStatus, disabled, showStatusDuration]);

  return (
    <button
      className={`refresh-button ${refreshStatus ? `refresh-button--${refreshStatus}` : ''} ${showLabel ? 'refresh-button--with-label' : ''} ${className}`}
      onClick={handleRefresh}
      disabled={refreshing || refreshStatus !== null || disabled}
      title={title}
      aria-label={title}
    >
      <AnimatePresence mode="wait">
        {refreshing ? (
          <motion.span
            key="spinning"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{ duration: 0.15 }}
            className="refresh-button__icon"
          >
            <FiRefreshCw size={size} className="spinning" />
          </motion.span>
        ) : refreshStatus === 'success' ? (
          <motion.span
            key="success"
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.5 }}
            transition={{ duration: 0.2 }}
            className="refresh-button__icon refresh-button__icon--success"
          >
            <FiCheck size={size} />
          </motion.span>
        ) : refreshStatus === 'error' ? (
          <motion.span
            key="error"
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.5 }}
            transition={{ duration: 0.2 }}
            className="refresh-button__icon refresh-button__icon--error"
          >
            <FiX size={size} />
          </motion.span>
        ) : (
          <motion.span
            key="idle"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{ duration: 0.15 }}
            className="refresh-button__icon"
          >
            <FiRefreshCw size={size} />
          </motion.span>
        )}
      </AnimatePresence>
      {showLabel && (
        <span className="refresh-button__label">
          {refreshing ? 'Refreshing...' : refreshStatus === 'success' ? 'Done!' : refreshStatus === 'error' ? 'Failed' : label}
        </span>
      )}
    </button>
  );
};

RefreshButton.propTypes = {
  onRefresh: PropTypes.func.isRequired,
  size: PropTypes.number,
  className: PropTypes.string,
  title: PropTypes.string,
  disabled: PropTypes.bool,
  showStatusDuration: PropTypes.number,
  showLabel: PropTypes.bool,
  label: PropTypes.string
};

export default RefreshButton;
