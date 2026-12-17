import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FiX, FiPackage, FiCreditCard, FiCalendar, 
  FiAlertCircle, FiCheck, FiClock, FiActivity,
  FiRepeat, FiSettings, FiInfo, FiHash,
  FiDollarSign, FiZap, FiShield, FiAward, FiUserX
} from 'react-icons/fi';
import './SubscriptionDetailsModal.css';

const SubscriptionDetailsModal = ({ 
  showModal, 
  handleClose, 
  subscription,
  onCancelSubscription,
  formatDate,
  formatBillingCycle,
  getStatusBadge,
  isOwner = false
}) => {
  if (!showModal || !subscription) return null;

  const isActiveOrTrial = ['active', 'trial'].includes(subscription.status);
  const product = subscription.productId || {};
  const plan = subscription.planId || {};

  // Icon mapping for features
  const getFeatureIcon = (feature) => {
    if (!feature || typeof feature !== 'string') return FiCheck;
    const lowerFeature = feature.toLowerCase();
    if (lowerFeature.includes('unlimited') || lowerFeature.includes('no limit')) return FiZap;
    if (lowerFeature.includes('support') || lowerFeature.includes('help')) return FiShield;
    if (lowerFeature.includes('premium') || lowerFeature.includes('pro')) return FiAward;
    if (lowerFeature.includes('api') || lowerFeature.includes('access')) return FiSettings;
    return FiCheck;
  };

  return (
    <AnimatePresence>
      <motion.div
        className="subscription-details-overlay"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={handleClose}
      >
        <motion.div
          className="subscription-details-modal"
          initial={{ scale: 0.95, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.95, opacity: 0, y: 20 }}
          transition={{ duration: 0.3 }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Modal Header */}
          <div className="details-header">
            <div className="details-title">
              <div className="details-icon">
                {product.icon ? (
                  <img src={product.icon} alt={product.name} />
                ) : (
                  <FiPackage />
                )}
              </div>
              <div>
                <h2>{product.name || 'Product'}</h2>
                <p>{plan.name || 'Plan'}</p>
              </div>
            </div>
            <button 
              className="details-close"
              onClick={handleClose}
            >
              <FiX size={20} />
            </button>
          </div>

          {/* Modal Body - Two Column Layout */}
          <div className="details-body">
            {/* Left Column - Basic Info */}
            <div className="details-column">
              <h3 className="details-section-title">
                <FiInfo />
                Subscription Details
              </h3>
              
              <div className="detail-grid">
                <div className="detail-item">
                  <span className="detail-label">
                    <FiHash />
                    Subscription ID
                  </span>
                  <span className="detail-value">{subscription._id?.slice(-8) || 'N/A'}</span>
                </div>
                
                <div className="detail-item">
                  <span className="detail-label">
                    <FiActivity />
                    Status
                  </span>
                  {getStatusBadge(subscription.status)}
                </div>
                
                <div className="detail-item">
                  <span className="detail-label">
                    <FiCalendar />
                    Billing Cycle
                  </span>
                  <span className="detail-value">{formatBillingCycle(plan.pricing?.billingCycle)}</span>
                </div>
                
                <div className="detail-item">
                  <span className="detail-label">
                    <FiDollarSign />
                    Amount
                  </span>
                  <span className="detail-value amount">
                    ${plan.pricing?.price?.toFixed(2) || '0.00'}
                    {plan.pricing?.setupFee > 0 && (
                      <small>+ ${plan.pricing.setupFee.toFixed(2)} setup</small>
                    )}
                  </span>
                </div>
                
                <div className="detail-item">
                  <span className="detail-label">
                    <FiCalendar />
                    Start Date
                  </span>
                  <span className="detail-value">{formatDate(subscription.startDate)}</span>
                </div>
                
                <div className="detail-item">
                  <span className="detail-label">
                    <FiCalendar />
                    End Date
                  </span>
                  <span className="detail-value">
                    {subscription.endDate ? formatDate(subscription.endDate) : 'No expiry'}
                  </span>
                </div>
                
                {isActiveOrTrial && subscription.nextBillingDate && (
                  <div className="detail-item">
                    <span className="detail-label">
                      <FiRepeat />
                      Next Billing
                    </span>
                    <span className="detail-value billing">{formatDate(subscription.nextBillingDate)}</span>
                  </div>
                )}

                {/* Cancellation Info - Show if subscription is cancelled */}
                {subscription.cancellation?.cancelledAt && (
                  <>
                    <div className="detail-item">
                      <span className="detail-label">
                        <FiCalendar />
                        Cancelled On
                      </span>
                      <span className="detail-value cancelled">{formatDate(subscription.cancellation.cancelledAt)}</span>
                    </div>
                    
                    {/* Show who cancelled - full info for owner, role only for others */}
                    {isOwner && subscription.cancellation.cancelledBy && (
                      <div className="detail-item">
                        <span className="detail-label">
                          <FiUserX />
                          Cancelled By
                        </span>
                        <span className="detail-value cancelled-by">
                          {subscription.cancellation.cancelledBy.displayName || subscription.cancellation.cancelledBy.email}
                          <small className="cancelled-by-role">
                            ({subscription.cancellation.cancelledBy.roles?.includes('owner') ? 'Owner' : 'Admin'})
                          </small>
                        </span>
                      </div>
                    )}
                    
                    {!isOwner && subscription.cancellation.cancelledByRole && (
                      <div className="detail-item">
                        <span className="detail-label">
                          <FiUserX />
                          Cancelled By
                        </span>
                        <span className="detail-value cancelled-by">{subscription.cancellation.cancelledByRole}</span>
                      </div>
                    )}
                    
                    {subscription.cancellation.reason && (
                      <div className="detail-item full-width">
                        <span className="detail-label">
                          <FiInfo />
                          Cancellation Reason
                        </span>
                        <span className="detail-value reason">{subscription.cancellation.reason}</span>
                      </div>
                    )}
                    
                    {subscription.cancellation.refundAmount > 0 && (
                      <div className="detail-item">
                        <span className="detail-label">
                          <FiDollarSign />
                          Refund Amount
                        </span>
                        <span className="detail-value refund">${subscription.cancellation.refundAmount.toFixed(2)}</span>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* Right Column - Features */}
            <div className="details-column">
              <h3 className="details-section-title">
                <FiAward />
                Included Features
              </h3>
              
              <div className="features-list">
                {plan.features && plan.features.length > 0 ? (
                  plan.features.map((feature, index) => {
                    // Handle both string and object features
                    const featureText = typeof feature === 'string' ? feature : (feature?.name || feature?.description || 'Feature');
                    const Icon = getFeatureIcon(featureText);
                    return (
                      <div key={index} className="feature-item">
                        <Icon className="feature-icon" />
                        <span className="feature-text">{featureText}</span>
                      </div>
                    );
                  })
                ) : (
                  <div className="no-features">
                    <FiInfo />
                    <span>No specific features listed for this plan</span>
                  </div>
                )}
              </div>

              {/* Plan Description */}
              {plan.description && (
                <div className="plan-description">
                  <h4>Plan Description</h4>
                  <p>{plan.description}</p>
                </div>
              )}
            </div>
          </div>

          {/* Modal Footer */}
          <div className="details-footer">
            <div className="footer-info">
              <p>
                {subscription.status === 'active' && 'Your subscription is currently active.'}
                {subscription.status === 'trial' && 'You are currently in a trial period.'}
                {subscription.status === 'cancelled' && 'This subscription has been cancelled.'}
                {subscription.status === 'expired' && 'This subscription has expired.'}
              </p>
            </div>
            
            <div className="footer-actions">
              <button 
                className="btn-secondary"
                onClick={handleClose}
              >
                Close
              </button>
              
              {isActiveOrTrial && (
                <button 
                  className="btn-cancel"
                  onClick={() => {
                    handleClose();
                    onCancelSubscription(subscription);
                  }}
                >
                  Cancel Subscription
                </button>
              )}
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default SubscriptionDetailsModal;
