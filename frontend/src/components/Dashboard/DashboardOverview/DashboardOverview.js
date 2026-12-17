import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FiHome, FiShoppingCart, FiDollarSign, FiPackage, 
  FiUser, FiTrendingUp, FiCreditCard, FiAlertCircle, FiClock,
  FiCheckCircle, FiXCircle, FiCalendar, FiArrowRight, FiPlus,
  FiEye, FiActivity
} from 'react-icons/fi';
import { useAuth } from '../../../context/AuthContext';
import { useNotification } from '../../../context/NotificationContext';
import TabHeader from '../../common/TabHeader/TabHeader';
import Card from '../../common/Card/Card';
import RefreshButton from '../../common/RefreshButton';
import BalanceChart from './BalanceChart';
import './DashboardOverview.css';

const DashboardOverview = () => {
  const navigate = useNavigate();
  const { token, canPerformSubscriptionActions } = useAuth();
  const { addNotification } = useNotification();
  
  const canPerformActions = canPerformSubscriptionActions();
  
  const [loading, setLoading] = useState(true);
    const [dashboardData, setDashboardData] = useState({
    stats: {
      totalOrders: 0,
      totalSpent: 0,
      activeSubscriptions: 0,
      accountStatus: 'Active',
      balance: 0,
      pendingInvoices: 0
    },
    activeSubscriptions: [],
    recentPayments: [],
    upcomingRenewals: []
  });

  const hasFetchedRef = useRef(false);

  const fetchDashboardData = useCallback(async (force = false) => {
    if (!force && hasFetchedRef.current) {
      return;
    }

    try {
      // Only show loading state on initial load, not on refresh
      if (!hasFetchedRef.current) {
        setLoading(true);
      }
      
      // Fetch dashboard data and balance in parallel
      const [dashboardResponse, balanceResponse] = await Promise.all([
        fetch('/api/dashboard/overview', {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }),
        fetch('/api/payments/balance', {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        })
      ]);
      
      if (dashboardResponse.ok && balanceResponse.ok) {
        const dashboardData = await dashboardResponse.json();
        const balanceData = await balanceResponse.json();
        
        // Update stats with actual balance from balance endpoint
        dashboardData.stats.balance = balanceData.balance || 0;
        
        setDashboardData(dashboardData);
        hasFetchedRef.current = true;
      } else {
        throw new Error('Failed to fetch dashboard data');
      }
      
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      addNotification({
        type: 'error',
        title: 'Error',
        message: 'Failed to load dashboard data',
        duration: 3000
      });
    } finally {
      setLoading(false);
    }
  }, [token, addNotification]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  // Handle refresh - returns true/false for RefreshButton status
  const handleRefresh = useCallback(async () => {
    hasFetchedRef.current = false;
    try {
      await fetchDashboardData(true);
      return true;
    } catch (error) {
      return false;
    }
  }, [fetchDashboardData]);

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    // Check if date is valid and not epoch (Jan 1, 1970)
    if (isNaN(date.getTime()) || date.getFullYear() === 1970) return 'N/A';
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const getStatusColor = (status) => {
    const colors = {
      active: 'var(--success)',
      completed: 'var(--success)',
      pending: 'var(--warning)',
      pending_internal: 'var(--warning)',
      cancelled: 'var(--error)',
      expired: 'var(--text-secondary)',
      new: 'var(--accent-primary)'
    };
    return colors[status?.toLowerCase()] || 'var(--text-secondary)';
  };

  const getPaymentTypeLabel = (type) => {
    const labels = {
      payment: 'Deposit',
      refund: 'Refund',
      gift: 'Gift',
      subscription: 'Subscription'
    };
    return labels[type] || type;
  };

  if (loading) {
    return (
      <div className="dashboard-overview">
        <div className="loading-state">
          <div className="loading-spinner"></div>
          <p>Loading dashboard...</p>
        </div>
      </div>
    );
  }

  const { stats, activeSubscriptions, recentPayments, upcomingRenewals } = dashboardData;

  return (
    <div className="dashboard-overview">
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="header-with-actions">
          <TabHeader 
            icon={FiHome} 
            title="Dashboard Overview"
            subtitle="Welcome back! Here's what's happening with your account today."
          />
          <RefreshButton 
            onRefresh={handleRefresh}
            size={16}
            showLabel={true}
            title="Refresh dashboard"
          />
        </div>
      </motion.div>

      {/* Stats Grid */}
      <div className="stats-grid">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
        >
          <Card variant="default" hover className="stat-card-modern">
            <div className="stat-icon-wrapper" style={{ backgroundColor: 'rgba(59, 130, 246, 0.1)' }}>
              <FiDollarSign size={24} style={{ color: '#3b82f6' }} />
            </div>
            <div className="stat-content-modern">
              <h3>Account Balance</h3>
              <div className="stat-value-modern">{formatCurrency(stats.balance)}</div>
              <div className="stat-meta">
                <span className="stat-label-small">Total Spent: {formatCurrency(stats.totalSpent)}</span>
              </div>
            </div>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.15 }}
        >
          <Card variant="default" hover className="stat-card-modern">
            <div className="stat-icon-wrapper" style={{ backgroundColor: 'rgba(139, 92, 246, 0.1)' }}>
              <FiPackage size={24} style={{ color: '#8b5cf6' }} />
            </div>
            <div className="stat-content-modern">
              <h3>Active Subscriptions</h3>
              <div className="stat-value-modern">{stats.activeSubscriptions}</div>
              <div className="stat-meta">
                <span className="stat-label-small">Currently active</span>
              </div>
            </div>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          <Card variant="default" hover className="stat-card-modern">
            <div className="stat-icon-wrapper" style={{ backgroundColor: 'rgba(245, 158, 11, 0.1)' }}>
              <FiCreditCard size={24} style={{ color: '#f59e0b' }} />
            </div>
            <div className="stat-content-modern">
              <h3>Pending Invoices</h3>
              <div className="stat-value-modern">{stats.pendingInvoices}</div>
              <div className="stat-meta">
                <span className="stat-label-small">Awaiting payment</span>
              </div>
            </div>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.25 }}
        >
          <Card variant="default" hover className="stat-card-modern">
            <div className="stat-icon-wrapper" style={{ backgroundColor: 'rgba(16, 185, 129, 0.1)' }}>
              <FiUser size={24} style={{ color: '#10b981' }} />
            </div>
            <div className="stat-content-modern">
              <h3>Account Status</h3>
              <div className="stat-value-modern">{stats.accountStatus}</div>
              <div className="stat-meta">
                <FiCheckCircle size={14} style={{ color: '#10b981' }} />
                <span className="stat-label-small">All systems go</span>
              </div>
            </div>
          </Card>
        </motion.div>
      </div>

      {/* Balance History Chart */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.3 }}
      >
        <Card variant="default" className="balance-chart-card">
          <BalanceChart token={token} />
        </Card>
      </motion.div>

      {/* Alerts Section */}
      {upcomingRenewals.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
        >
          <Card variant="default" className="alerts-section">
            <div className="section-header-inline">
              <div className="section-title-group">
                <FiAlertCircle size={20} style={{ color: 'var(--warning)' }} />
                <h2>Upcoming Renewals</h2>
              </div>
            </div>
            <div className="alerts-list">
              {upcomingRenewals.map((renewal, index) => (
                <div key={index} className="alert-item">
                  <FiClock size={16} />
                  <div className="alert-content">
                    <span className="alert-title">{renewal.productName} - {renewal.planName}</span>
                    <span className="alert-subtitle">
                      Renews on {formatDate(renewal.nextPaymentDate)} • {formatCurrency(renewal.amount)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </motion.div>
      )}

      {/* Main Content Grid */}
      <div className="overview-content-grid">
        {/* Active Subscriptions */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.35 }}
        >
          <Card variant="default" className="content-section">
            <div className="section-header-inline">
              <div className="section-title-group">
                <FiPackage size={20} />
                <h2>Active Subscriptions</h2>
              </div>
              <button className="view-all-btn" onClick={() => {
                navigate('/dashboard/subscriptions');
                window.scrollTo(0, 0);
              }}>
                View All <FiArrowRight size={14} />
              </button>
            </div>
            
            <div className="subscriptions-list-modern">
              {activeSubscriptions.length > 0 ? (
                activeSubscriptions.map((subscription) => (
                  <div key={subscription._id} className="subscription-item-modern">
                    <div className="subscription-header-modern">
                      <div className="subscription-info">
                        <h3>{subscription.productName}</h3>
                        <span className="subscription-plan">{subscription.planName}</span>
                      </div>
                      <span 
                        className="status-badge-modern" 
                        style={{ 
                          backgroundColor: `${getStatusColor(subscription.status)}20`,
                          color: getStatusColor(subscription.status)
                        }}
                      >
                        {subscription.status}
                      </span>
                    </div>
                    <div className="subscription-details-modern">
                      <div className="detail-item">
                        <FiDollarSign size={14} />
                        <span>{formatCurrency(subscription.amount)}/{subscription.billingCycle}</span>
                      </div>
                      <div className="detail-item">
                        <FiCalendar size={14} />
                        <span>Next: {formatDate(subscription.nextPaymentDate)}</span>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="empty-state">
                  <FiPackage size={48} style={{ opacity: 0.3 }} />
                  <p>No active subscriptions</p>
                  <button className="btn-primary-small">
                    <FiPlus size={14} />
                    Browse Products
                  </button>
                </div>
              )}
            </div>
          </Card>
        </motion.div>

        {/* Recent Payments */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.4 }}
        >
          <Card variant="default" className="content-section">
            <div className="section-header-inline">
              <div className="section-title-group">
                <FiActivity size={20} />
                <h2>Recent Payments</h2>
              </div>
              <button className="view-all-btn" onClick={() => {
                navigate('/dashboard/payments');
                window.scrollTo(0, 0);
              }}>
                View All <FiArrowRight size={14} />
              </button>
            </div>
            
            <div className="payments-list-modern">
              {recentPayments.length > 0 ? (
                recentPayments.map((payment) => (
                  <div key={payment._id} className="payment-item-modern">
                    <div className="payment-icon-wrapper">
                      {payment.type === 'subscription' ? (
                        <FiShoppingCart size={16} />
                      ) : (
                        <FiDollarSign size={16} />
                      )}
                    </div>
                    <div className="payment-info">
                      <h4>{getPaymentTypeLabel(payment.type)}</h4>
                      <span className="payment-date">{formatDate(payment.createdAt)}</span>
                    </div>
                    <div className="payment-amount-status">
                      <span className="payment-amount">{formatCurrency(payment.amount)}</span>
                      <span 
                        className="status-badge-small" 
                        style={{ 
                          backgroundColor: `${getStatusColor(payment.status)}20`,
                          color: getStatusColor(payment.status)
                        }}
                      >
                        {payment.status}
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="empty-state">
                  <FiActivity size={48} style={{ opacity: 0.3 }} />
                  <p>No recent payments</p>
                </div>
              )}
            </div>
          </Card>
        </motion.div>
      </div>

      {/* Quick Actions */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.45 }}
      >
        <Card variant="default" className="quick-actions-section">
          <h2>Quick Actions</h2>
          <div className="quick-actions-grid">
            <button 
              className="quick-action-btn" 
              disabled={!canPerformActions}
              onClick={() => {
                navigate('/dashboard/subscriptions');
                window.scrollTo(0, 0);
              }}
            >
              <FiPlus size={20} />
              <span>Buy Subscription</span>
            </button>
            <button 
              className="quick-action-btn"
              onClick={() => {
                navigate('/dashboard/payments');
                window.scrollTo(0, 0);
              }}
            >
              <FiDollarSign size={20} />
              <span>Add Funds</span>
            </button>
            <button 
              className="quick-action-btn"
              onClick={() => {
                navigate('/dashboard/payments');
                window.scrollTo(0, 0);
              }}
            >
              <FiEye size={20} />
              <span>View Invoices</span>
            </button>
            <button 
              className="quick-action-btn"
              onClick={() => {
                navigate('/dashboard/payments');
                window.scrollTo(0, 0);
              }}
            >
              <FiCreditCard size={20} />
              <span>Payment History</span>
            </button>
          </div>
        </Card>
      </motion.div>
    </div>
  );
};

export default DashboardOverview;
