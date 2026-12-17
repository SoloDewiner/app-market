import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import PropTypes from 'prop-types';
import { FiRefreshCw, FiCheck, FiX } from 'react-icons/fi';
import BalancePrivacyToggle from '../BalancePrivacyToggle/BalancePrivacyToggle';
import { useBalancePrivacy } from '../../../hooks/useBalancePrivacy';
import { useAuth } from '../../../context/AuthContext';
import './BalanceBadge.css';

const formatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
});

const BalanceBadge = ({ amount = 0, showToggle = true, showRefresh = true, className = '', onBalanceUpdate }) => {
  const { isBalanceHidden, toggleBalancePrivacy } = useBalancePrivacy();
  const { token, user, setUser } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const [refreshStatus, setRefreshStatus] = useState(null); // 'success' | 'error' | null

  const handleRefresh = async () => {
    setRefreshing(true);
    setRefreshStatus(null);
    try {
      // Use the same endpoint that's used on page load
      const response = await fetch('/api/payments/balance', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        // Update the user balance in AuthContext
        if (user && setUser) {
          setUser({ ...user, balanceUSD: data.balance });
          // Also update localStorage
          const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
          localStorage.setItem('user', JSON.stringify({ ...storedUser, balanceUSD: data.balance }));
        }
        // Call the callback if provided
        if (onBalanceUpdate) {
          onBalanceUpdate(data.balance);
        }
        setRefreshStatus('success');
      } else {
        setRefreshStatus('error');
      }
    } catch (error) {
      console.error('Error refreshing balance:', error);
      setRefreshStatus('error');
    } finally {
      setRefreshing(false);
      // Clear status after 2 seconds
      setTimeout(() => setRefreshStatus(null), 2000);
    }
  };

  const displayValue = formatter.format(typeof amount === 'number' ? amount : 0);

  // For complete privacy, show a fixed-length obscured string when hidden
  const hiddenDisplayValue = '••••••';

  return (
    <motion.div
      className={`balance-badge ${className}`}
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
      aria-label={`Account balance ${isBalanceHidden ? 'hidden' : displayValue}`}
    >
      <div className="balance-badge__header">
        <span className="balance-badge__label">Balance</span>
      </div>
      <div className="balance-badge__value-row">
        <motion.span
          className={`balance-badge__value ${isBalanceHidden ? 'balance-badge__value--hidden' : ''}`}
          key={isBalanceHidden ? 'hidden' : 'visible'}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
          aria-live="polite"
        >
          {isBalanceHidden ? hiddenDisplayValue : displayValue}
        </motion.span>
        <div className="balance-badge__actions">
          {showRefresh && (
            <button
              className={`balance-badge__refresh ${refreshStatus ? `balance-badge__refresh--${refreshStatus}` : ''}`}
              onClick={handleRefresh}
              disabled={refreshing || refreshStatus !== null}
              title="Refresh balance"
              aria-label="Refresh balance"
            >
              <AnimatePresence mode="wait">
                {refreshing ? (
                  <motion.span
                    key="spinning"
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    transition={{ duration: 0.15 }}
                  >
                    <FiRefreshCw size={18} className="spinning" />
                  </motion.span>
                ) : refreshStatus === 'success' ? (
                  <motion.span
                    key="success"
                    initial={{ opacity: 0, scale: 0.5 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.5 }}
                    transition={{ duration: 0.2 }}
                    className="refresh-status-icon success"
                  >
                    <FiCheck size={18} />
                  </motion.span>
                ) : refreshStatus === 'error' ? (
                  <motion.span
                    key="error"
                    initial={{ opacity: 0, scale: 0.5 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.5 }}
                    transition={{ duration: 0.2 }}
                    className="refresh-status-icon error"
                  >
                    <FiX size={18} />
                  </motion.span>
                ) : (
                  <motion.span
                    key="idle"
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    transition={{ duration: 0.15 }}
                  >
                    <FiRefreshCw size={18} />
                  </motion.span>
                )}
              </AnimatePresence>
            </button>
          )}
          {showToggle && (
            <BalancePrivacyToggle
              isHidden={isBalanceHidden}
              onToggle={toggleBalancePrivacy}
              className="balance-badge__toggle"
              variant="glass"
              size={18}
            />
          )}
        </div>
      </div>
    </motion.div>
  );
};

BalanceBadge.propTypes = {
  amount: PropTypes.number,
  showToggle: PropTypes.bool,
  showRefresh: PropTypes.bool,
  className: PropTypes.string,
  onBalanceUpdate: PropTypes.func
};

export default BalanceBadge;
