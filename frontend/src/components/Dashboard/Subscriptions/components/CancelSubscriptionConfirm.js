import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FiAlertTriangle, FiCheck, FiX, FiCalendar, FiShield } from 'react-icons/fi';
import './CancelSubscriptionConfirm.css';

const CancelSubscriptionConfirm = ({ 
  show = false,
  subscription, 
  onConfirm, 
  onCancel, 
  cancelling,
  isOtherUser = false,
  otherUserName = ''
}) => {
  const [cancelImmediately, setCancelImmediately] = useState(true);
  const [doubleConfirmed, setDoubleConfirmed] = useState(false);
  
  if (!show) return null;
  
  // Get the actual amount paid for the subscription
  const planPrice = subscription.billing?.amount 
    || subscription.planId?.pricing?.amount 
    || subscription.planId?.pricing?.price 
    || 0;
  const immediateRefundPercentage = 90; // 10% fee for immediate cancellation
  const immediateRefundAmount = planPrice * (immediateRefundPercentage / 100);
  const endPeriodRefundAmount = 0; // No refund for end-of-period cancellation
  
  const handleSubmit = () => {
    onConfirm({
      cancelImmediately,
      refundAmount: cancelImmediately ? immediateRefundAmount : endPeriodRefundAmount
    });
  };

  return (
    <AnimatePresence>
      <motion.div
        className="cancel-confirm-overlay"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      >
        <motion.div
          className="cancel-confirm-modal"
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <div className="cancel-confirm-header">
            <FiAlertTriangle className="warning-icon" />
            <h3>Cancel Subscription?</h3>
          </div>
          
          {/* Warning banner for cancelling other user's subscription */}
          {isOtherUser && (
            <div className="other-user-warning">
              <FiShield className="warning-shield-icon" />
              <div className="warning-content">
                <strong>Admin Action</strong>
                <p>You are about to cancel a subscription for <strong>{otherUserName}</strong>. This action will affect their account.</p>
              </div>
            </div>
          )}
          
          <div className="cancel-confirm-body">
            <p>Choose how you want to cancel {isOtherUser ? 'this' : 'your'} subscription:</p>
            
            <div className="cancel-options">
              <label className="cancel-option">
                <input
                  type="radio"
                  name="cancelType"
                  checked={cancelImmediately}
                  onChange={() => setCancelImmediately(true)}
                />
                <div className="option-content">
                  <div className="option-title">
                    <FiX className="option-icon immediate" />
                    Cancel Immediately
                  </div>
                  <div className="option-description">
                    Cancel now and receive a partial refund (10% fee applies)
                  </div>
                  <div className="refund-info">
                    <span className="refund-label">Refund:</span>
                    <span className="refund-amount">${immediateRefundAmount.toFixed(2)}</span>
                  </div>
                </div>
              </label>
              
              <label className="cancel-option">
                <input
                  type="radio"
                  name="cancelType"
                  checked={!cancelImmediately}
                  onChange={() => setCancelImmediately(false)}
                />
                <div className="option-content">
                  <div className="option-title">
                    <FiCalendar className="option-icon end-period" />
                    Cancel at End of Period
                  </div>
                  <div className="option-description">
                    Continue using until {new Date(subscription.endDate).toLocaleDateString()}
                  </div>
                  <div className="refund-info">
                    <span className="refund-label">Refund:</span>
                    <span className="refund-amount">No refund</span>
                  </div>
                </div>
              </label>
            </div>
            
            {cancelImmediately && (
              <p className="refund-note">
                The refund will be added to {isOtherUser ? 'their' : 'your'} balance immediately.
              </p>
            )}
            
            {/* Double confirmation for other user's subscription */}
            {isOtherUser && (
              <label className="double-confirm-checkbox">
                <input
                  type="checkbox"
                  checked={doubleConfirmed}
                  onChange={(e) => setDoubleConfirmed(e.target.checked)}
                />
                <span>I confirm that I want to cancel this subscription for <strong>{otherUserName}</strong></span>
              </label>
            )}
          </div>

          <div className="cancel-confirm-actions">
            <button
              className="btn-cancel-confirm"
              onClick={onCancel}
              disabled={cancelling}
            >
              <FiX size={16} />
              Keep Subscription
            </button>
            <button
              className="btn-confirm-cancel"
              onClick={handleSubmit}
              disabled={cancelling || (isOtherUser && !doubleConfirmed)}
            >
              {cancelling ? (
                <>
                  <div className="spinner-small"></div>
                  Processing...
                </>
              ) : (
                <>
                  <FiCheck size={16} />
                  {cancelImmediately ? 'Cancel & Refund' : 'Cancel Subscription'}
                </>
              )}
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default CancelSubscriptionConfirm;
