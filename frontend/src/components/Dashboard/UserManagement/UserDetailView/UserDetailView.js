import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { useSearchParams } from 'react-router-dom';
import { 
  FiArrowLeft, FiActivity, FiUser, FiPackage, 
  FiCreditCard, FiMail, FiCalendar, FiClock,
  FiShield, FiDollarSign, FiFileText, FiFilter
} from 'react-icons/fi';
import { useAuth } from '../../../../context/AuthContext';
import Avatar from '../../../common/Avatar/Avatar';
import Pagination from '../../../common/Pagination/Pagination';
import RefreshButton from '../../../common/RefreshButton/RefreshButton';
import './UserDetailView.css';

const UserDetailView = ({ userId, onBack }) => {
  const { token } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [userData, setUserData] = useState(null);
  const [activeTab, setActiveTab] = useState(() => {
    return searchParams.get('tab') || 'overview';
  });
  const [error, setError] = useState(null);
  
  // Pagination state
  const [subscriptionPage, setSubscriptionPage] = useState(1);
  const [invoicePage, setInvoicePage] = useState(1);
  const [activityPage, setActivityPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [activityFilter, setActivityFilter] = useState({ action: '', targetType: '' });

  // Reset pagination when tab changes
  useEffect(() => {
    setSubscriptionPage(1);
    setInvoicePage(1);
    setActivityPage(1);
  }, [activeTab, itemsPerPage]);

  // Update URL when tab changes
  const handleTabChange = (tab) => {
    setActiveTab(tab);
    const newParams = new URLSearchParams(searchParams);
    newParams.set('tab', tab);
    setSearchParams(newParams, { replace: true });
  };

  const fetchUserDetails = useCallback(async () => {
    if (!userId) return false;
    
    try {
      setLoading(true);
      setError(null);
      
      const response = await fetch(`/api/auth/users/${userId}/details`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setUserData(data);
        return true;
      } else {
        const errorData = await response.json();
        setError(errorData.error || 'Failed to fetch user details');
        return false;
      }
    } catch (err) {
      setError('Failed to connect to server');
      console.error('Error fetching user details:', err);
      return false;
    } finally {
      setLoading(false);
    }
  }, [userId, token]);

  useEffect(() => {
    if (userId) {
      fetchUserDetails();
    }
  }, [userId, fetchUserDetails]);

  // Sync tab from URL on mount
  useEffect(() => {
    const tabFromUrl = searchParams.get('tab');
    if (tabFromUrl && ['overview', 'subscriptions', 'invoices', 'activity'].includes(tabFromUrl)) {
      setActiveTab(tabFromUrl);
    }
  }, [searchParams]);

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatCurrency = (amount, currency = 'USD') => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency
    }).format(amount || 0);
  };

  const getStatusColor = (status) => {
    const colors = {
      active: '#22c55e',
      inactive: '#ef4444',
      pending: '#fbbf24',
      paid: '#22c55e',
      completed: '#22c55e',
      overdue: '#ef4444',
      cancelled: '#6b7280',
      expired: '#ef4444',
      trial: '#3b82f6'
    };
    return colors[status?.toLowerCase()] || '#6b7280';
  };

  const getActionIcon = (action) => {
    if (action?.includes('ticket')) return <FiFileText />;
    if (action?.includes('user') || action?.includes('admin')) return <FiUser />;
    if (action?.includes('product') || action?.includes('subscription')) return <FiPackage />;
    if (action?.includes('payment') || action?.includes('invoice')) return <FiCreditCard />;
    return <FiActivity />;
  };

  const formatActionName = (action) => {
    return action?.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()) || 'Unknown';
  };

  const user = userData?.user || userData;

  // Memoized filtered activities for pagination
  const filteredActivities = React.useMemo(() => {
    if (!userData?.activities) return [];
    return userData.activities.filter(activity => 
      !activityFilter.action || activity.action?.includes(activityFilter.action)
    );
  }, [userData?.activities, activityFilter.action]);

  const actionOptions = [
    { value: '', label: 'All Actions' },
    { value: 'login', label: 'Login' },
    { value: 'logout', label: 'Logout' },
    { value: 'password_change', label: 'Password Change' },
    { value: 'profile_update', label: 'Profile Update' },
    { value: 'subscription_created', label: 'Subscription Created' },
    { value: 'subscription_cancelled', label: 'Subscription Cancelled' },
    { value: 'payment_made', label: 'Payment Made' },
    { value: 'invoice_created', label: 'Invoice Created' }
  ];

  return (
    <div className="user-detail-view">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="detail-view-header"
      >
        <button className="back-button" onClick={onBack}>
          <FiArrowLeft size={20} />
          <span>Back to User List</span>
        </button>
        
        <div className="header-actions">
          <RefreshButton 
            onRefresh={fetchUserDetails}
            size={16}
            showLabel={true}
            title="Refresh user data"
          />
        </div>
      </motion.div>

      {loading ? (
        <div className="detail-loading">
          <div className="loading-spinner"></div>
          <p>Loading user details...</p>
        </div>
      ) : error ? (
        <div className="detail-error">
          <p>{error}</p>
          <button onClick={fetchUserDetails}>Retry</button>
        </div>
      ) : (
        <>
          {/* User Info Card */}
          {user && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="user-info-card"
            >
              <div className="user-info-main">
                <Avatar
                  size="lg"
                  selectedIconUrl={user.selectedIconUrl}
                  selectedIcon={user.selectedIcon}
                  profilePicture={user.profilePicture}
                  displayName={user.displayName || user.email?.split('@')[0]}
                  email={user.email}
                />
                <div className="user-info-details">
                  <h2>{user.displayName || user.email?.split('@')[0]}</h2>
                  <div className="user-info-meta">
                    <span className="user-email">
                      <FiMail size={14} />
                      {user.email}
                    </span>
                    <span className={`role-badge ${user.roles?.includes('owner') ? 'owner' : user.roles?.includes('admin') ? 'admin' : 'user'}`}>
                      {user.roles?.includes('owner') ? 'Owner' : user.roles?.includes('admin') ? 'Admin' : 'User'}
                    </span>
                    <span className={`status-badge ${user.isActive ? 'active' : 'inactive'}`}>
                      {user.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Quick Stats */}
              <div className="user-stats-grid">
                <div className="stat-card">
                  <FiDollarSign className="stat-icon" />
                  <div className="stat-content">
                    <span className="stat-value">{formatCurrency(userData?.balance || 0)}</span>
                    <span className="stat-label">Balance</span>
                  </div>
                </div>
                <div className="stat-card">
                  <FiPackage className="stat-icon" />
                  <div className="stat-content">
                    <span className="stat-value">{userData?.stats?.activeSubscriptions ?? 0}</span>
                    <span className="stat-label">Active Subs</span>
                  </div>
                </div>
                <div className="stat-card">
                  <FiFileText className="stat-icon" />
                  <div className="stat-content">
                    <span className="stat-value">{userData?.stats?.totalInvoices ?? 0}</span>
                    <span className="stat-label">Invoices</span>
                  </div>
                </div>
                <div className="stat-card">
                  <FiCreditCard className="stat-icon" />
                  <div className="stat-content">
                    <span className="stat-value">{formatCurrency(userData?.stats?.totalSpent ?? 0)}</span>
                    <span className="stat-label">Total Spent</span>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* Tabs */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="detail-tabs"
          >
            <button 
              className={`tab-btn ${activeTab === 'overview' ? 'active' : ''}`}
              onClick={() => handleTabChange('overview')}
            >
              <FiUser size={16} />
              <span>Overview</span>
            </button>
            <button 
              className={`tab-btn ${activeTab === 'subscriptions' ? 'active' : ''}`}
              onClick={() => handleTabChange('subscriptions')}
            >
              <FiPackage size={16} />
              <span>Subscriptions</span>
            </button>
            <button 
              className={`tab-btn ${activeTab === 'invoices' ? 'active' : ''}`}
              onClick={() => handleTabChange('invoices')}
            >
              <FiFileText size={16} />
              <span>Invoices</span>
            </button>
            <button 
              className={`tab-btn ${activeTab === 'activity' ? 'active' : ''}`}
              onClick={() => handleTabChange('activity')}
            >
              <FiActivity size={16} />
              <span>Activity</span>
            </button>
          </motion.div>

          {/* Tab Content */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="detail-content"
          >
            {activeTab === 'overview' && (
              <div className="tab-panel overview-panel">
                <div className="info-section">
                  <h3>Account Information</h3>
                  <div className="info-grid">
                    <div className="info-item">
                      <label>Email</label>
                      <div className="info-value">
                        <FiMail size={16} />
                        <span>{user?.email}</span>
                      </div>
                    </div>
                    <div className="info-item">
                      <label>Display Name</label>
                      <div className="info-value">
                        <FiUser size={16} />
                        <span>{user?.displayName || 'Not set'}</span>
                      </div>
                    </div>
                    <div className="info-item">
                      <label>Role</label>
                      <div className="info-value">
                        <FiShield size={16} />
                        <span>{user?.roles?.includes('owner') ? 'Owner' : user?.roles?.includes('admin') ? 'Admin' : 'User'}</span>
                      </div>
                    </div>
                    <div className="info-item">
                      <label>Account Status</label>
                      <div className="info-value">
                        <span 
                          className="status-pill"
                          style={{ 
                            backgroundColor: `${getStatusColor(user?.isActive ? 'active' : 'inactive')}20`,
                            color: getStatusColor(user?.isActive ? 'active' : 'inactive')
                          }}
                        >
                          {user?.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </div>
                    </div>
                    <div className="info-item">
                      <label>Created</label>
                      <div className="info-value">
                        <FiCalendar size={16} />
                        <span>{formatDate(user?.createdAt)}</span>
                      </div>
                    </div>
                    <div className="info-item">
                      <label>Last Login</label>
                      <div className="info-value">
                        <FiClock size={16} />
                        <span>{formatDate(user?.lastLogin) || 'Never'}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="info-section">
                  <h3>Account Balance</h3>
                  <div className="balance-card">
                    <div className="balance-amount">{formatCurrency(userData?.balance || 0)}</div>
                    <div className="balance-label">Current Balance</div>
                  </div>
                </div>

                <div className="info-section">
                  <h3>Quick Stats</h3>
                  <div className="stats-overview-grid">
                    <div className="stat-overview-card">
                      <div className="stat-overview-value">{userData?.stats?.activeSubscriptions ?? 0}</div>
                      <div className="stat-overview-label">Active Subscriptions</div>
                    </div>
                    <div className="stat-overview-card">
                      <div className="stat-overview-value">{userData?.stats?.totalSubscriptions ?? 0}</div>
                      <div className="stat-overview-label">Total Subscriptions</div>
                    </div>
                    <div className="stat-overview-card">
                      <div className="stat-overview-value">{userData?.stats?.totalInvoices ?? 0}</div>
                      <div className="stat-overview-label">Total Invoices</div>
                    </div>
                    <div className="stat-overview-card">
                      <div className="stat-overview-value">{formatCurrency(userData?.stats?.totalSpent ?? 0)}</div>
                      <div className="stat-overview-label">Total Spent</div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'subscriptions' && (
              <div className="tab-panel subscriptions-panel">
                <h3>Subscriptions</h3>
                {userData?.subscriptions?.length > 0 ? (
                  <>
                    <div className="subscriptions-table-wrapper">
                      <table className="subscriptions-table">
                        <thead>
                          <tr>
                            <th>Product</th>
                            <th>Plan</th>
                            <th>Status</th>
                            <th>Price</th>
                            <th>Started</th>
                            <th>Next Billing</th>
                          </tr>
                        </thead>
                        <tbody>
                          {userData.subscriptions
                            .slice((subscriptionPage - 1) * itemsPerPage, subscriptionPage * itemsPerPage)
                            .map((sub, index) => (
                            <tr key={index}>
                              <td className="product-name">{sub.productName}</td>
                              <td>{sub.planName}</td>
                              <td>
                                <span 
                                  className="status-pill"
                                  style={{ 
                                    backgroundColor: `${getStatusColor(sub.status)}20`,
                                    color: getStatusColor(sub.status)
                                  }}
                                >
                                  {sub.status}
                                </span>
                              </td>
                              <td>{formatCurrency(sub.price, sub.currency)} / {sub.billingCycle}</td>
                              <td>{formatDate(sub.startDate)}</td>
                              <td>{formatDate(sub.nextBillingDate)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <Pagination
                      currentPage={subscriptionPage}
                      totalPages={Math.ceil(userData.subscriptions.length / itemsPerPage)}
                      onPageChange={setSubscriptionPage}
                      totalItems={userData.subscriptions.length}
                      itemsPerPage={itemsPerPage}
                      onItemsPerPageChange={setItemsPerPage}
                    />
                  </>
                ) : (
                  <div className="empty-state">
                    <FiPackage size={48} />
                    <p>No subscriptions found</p>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'invoices' && (
              <div className="tab-panel invoices-panel">
                <h3>Invoice History</h3>
                {userData?.invoices?.length > 0 ? (
                  <>
                    <div className="invoices-table-wrapper">
                      <table className="invoices-table">
                        <thead>
                          <tr>
                            <th>Invoice ID</th>
                            <th>Date</th>
                            <th>Amount</th>
                            <th>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {userData.invoices
                            .slice((invoicePage - 1) * itemsPerPage, invoicePage * itemsPerPage)
                            .map((invoice, index) => (
                            <tr key={index}>
                              <td className="invoice-id">#{invoice.invoiceId || invoice.orderNumber}</td>
                              <td>{formatDate(invoice.date || invoice.createdAt)}</td>
                              <td>{formatCurrency(invoice.amount || invoice.totalAmount, invoice.currency)}</td>
                              <td>
                                <span 
                                  className="status-pill"
                                  style={{ 
                                    backgroundColor: `${getStatusColor(invoice.status)}20`,
                                    color: getStatusColor(invoice.status)
                                  }}
                                >
                                  {invoice.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <Pagination
                      currentPage={invoicePage}
                      totalPages={Math.ceil(userData.invoices.length / itemsPerPage)}
                      onPageChange={setInvoicePage}
                      totalItems={userData.invoices.length}
                      itemsPerPage={itemsPerPage}
                      onItemsPerPageChange={setItemsPerPage}
                    />
                  </>
                ) : (
                  <div className="empty-state">
                    <FiFileText size={48} />
                    <p>No invoices found</p>
                  </div>
                )}

                {userData?.pendingInvoices?.length > 0 && (
                  <>
                    <h3 style={{ marginTop: '24px' }}>Pending Invoices</h3>
                    <div className="pending-invoices-list">
                      {userData.pendingInvoices.map((invoice, index) => (
                        <div key={index} className="pending-invoice-card">
                          <div className="invoice-info">
                            <h4>Invoice #{invoice.invoiceId || invoice.orderNumber}</h4>
                            <p>{invoice.description}</p>
                          </div>
                          <div className="invoice-amount-section">
                            <span className="amount">{formatCurrency(invoice.amount || invoice.totalAmount, invoice.currency)}</span>
                            <span className="due-date">Due: {formatDate(invoice.dueDate || invoice.expireAt)}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}

            {activeTab === 'activity' && (
              <div className="tab-panel activity-panel">
                <div className="activity-filters-bar">
                  <FiFilter className="filter-icon" />
                  <select 
                    value={activityFilter.action} 
                    onChange={(e) => setActivityFilter(prev => ({ ...prev, action: e.target.value }))}
                    className="filter-select"
                  >
                    {actionOptions.map(opt => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                  
                  {activityFilter.action && (
                    <button 
                      className="clear-filters-btn"
                      onClick={() => setActivityFilter({ action: '', targetType: '' })}
                    >
                      Clear Filters
                    </button>
                  )}
                </div>

                <h3>Recent Activity</h3>
                {filteredActivities.length > 0 ? (
                  <>
                    <div className="activity-table-wrapper">
                      <table className="activity-table">
                        <thead>
                          <tr>
                            <th>Action</th>
                            <th>Description</th>
                            <th>Date & Time</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredActivities
                            .slice((activityPage - 1) * itemsPerPage, activityPage * itemsPerPage)
                            .map((activity, index) => (
                            <tr key={index}>
                              <td className="action-cell">
                                <div className="action-icon">
                                  {getActionIcon(activity.action)}
                                </div>
                                <span className="action-badge">
                                  {formatActionName(activity.action)}
                                </span>
                              </td>
                              <td className="description-cell">
                                {activity.description || activity.action}
                              </td>
                              <td className="time-cell">
                                <span className="time-absolute">{formatDate(activity.timestamp || activity.createdAt)}</span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <Pagination
                      currentPage={activityPage}
                      totalPages={Math.ceil(filteredActivities.length / itemsPerPage)}
                      onPageChange={setActivityPage}
                      totalItems={filteredActivities.length}
                      itemsPerPage={itemsPerPage}
                      onItemsPerPageChange={setItemsPerPage}
                    />
                  </>
                ) : (
                  <div className="empty-state">
                    <FiActivity size={48} />
                    <p>No recent activity</p>
                  </div>
                )}
              </div>
            )}
          </motion.div>
        </>
      )}
    </div>
  );
};

export default UserDetailView;
