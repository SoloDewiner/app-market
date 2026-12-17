import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { 
  FiArrowLeft, FiActivity, FiMessageSquare, FiUser, FiPackage, 
  FiCreditCard, FiSettings, FiShield, FiClock, FiTrendingUp,
  FiFilter, FiCalendar, FiMail, FiRefreshCw
} from 'react-icons/fi';
import { useAuth } from '../../../context/AuthContext';
import Avatar from '../../common/Avatar/Avatar';
import Pagination from '../../common/Pagination/Pagination';
import RefreshButton from '../../common/RefreshButton/RefreshButton';
import './AdminActivityView.css';

const AdminActivityView = ({ adminId, onBack }) => {
  const { token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [activityData, setActivityData] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(20);
  const [filter, setFilter] = useState({ action: '', targetType: '' });
  const [error, setError] = useState(null);

  const fetchActivity = useCallback(async () => {
    if (!adminId) return false;
    
    try {
      setLoading(true);
      setError(null);
      
      const params = new URLSearchParams({
        page: currentPage.toString(),
        limit: itemsPerPage.toString()
      });
      
      if (filter.action) params.append('action', filter.action);
      if (filter.targetType) params.append('targetType', filter.targetType);
      
      const response = await fetch(`/api/dashboard/admin-activity/${adminId}?${params}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setActivityData(data);
        return true;
      } else {
        const errorData = await response.json();
        setError(errorData.error || 'Failed to fetch activity');
        return false;
      }
    } catch (err) {
      setError('Failed to connect to server');
      console.error('Error fetching admin activity:', err);
      return false;
    } finally {
      setLoading(false);
    }
  }, [adminId, token, currentPage, itemsPerPage, filter]);

  useEffect(() => {
    if (adminId) {
      fetchActivity();
    }
  }, [adminId, fetchActivity]);

  // Reset page when filter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [filter]);

  const getActionIcon = (action) => {
    if (action?.includes('ticket')) return <FiMessageSquare />;
    if (action?.includes('user') || action?.includes('admin')) return <FiUser />;
    if (action?.includes('product') || action?.includes('subscription')) return <FiPackage />;
    if (action?.includes('payment')) return <FiCreditCard />;
    if (action?.includes('settings') || action?.includes('system')) return <FiSettings />;
    return <FiActivity />;
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'success': return 'var(--success)';
      case 'warning': return 'var(--warning)';
      case 'error': return 'var(--error)';
      default: return 'var(--accent-primary)';
    }
  };

  const formatActionName = (action) => {
    return action?.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()) || 'Unknown';
  };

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

  const actionOptions = [
    { value: '', label: 'All Actions' },
    { value: 'ticket_created', label: 'Ticket Created' },
    { value: 'ticket_closed', label: 'Ticket Closed' },
    { value: 'ticket_message_sent', label: 'Ticket Message' },
    { value: 'ticket_deleted', label: 'Ticket Deleted' },
    { value: 'user_status_changed', label: 'User Status Changed' },
    { value: 'user_role_changed', label: 'User Role Changed' },
    { value: 'admin_activated', label: 'Admin Activated' },
    { value: 'admin_deactivated', label: 'Admin Deactivated' },
    { value: 'admin_promoted', label: 'Admin Promoted' },
    { value: 'admin_demoted', label: 'Admin Demoted' },
    { value: 'subscription_created', label: 'Subscription Created' },
    { value: 'subscription_cancelled', label: 'Subscription Cancelled' },
    { value: 'payment_refunded', label: 'Payment Refunded' },
    { value: 'payment_adjusted', label: 'Payment Adjusted' }
  ];

  const targetTypeOptions = [
    { value: '', label: 'All Types' },
    { value: 'ticket', label: 'Tickets' },
    { value: 'user', label: 'Users' },
    { value: 'admin', label: 'Admins' },
    { value: 'subscription', label: 'Subscriptions' },
    { value: 'payment', label: 'Payments' },
    { value: 'product', label: 'Products' }
  ];

  const admin = activityData?.admin;

  return (
    <div className="admin-activity-view">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="activity-view-header"
      >
        <button className="back-button" onClick={onBack}>
          <FiArrowLeft size={20} />
          <span>Back to Admin List</span>
        </button>
        
        <div className="header-actions">
          <RefreshButton 
            onRefresh={fetchActivity}
            size={16}
            showLabel={true}
            title="Refresh activity"
          />
        </div>
      </motion.div>

      {/* Admin Info Card */}
      {admin && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="admin-info-card"
        >
          <div className="admin-info-main">
            <Avatar
              size="lg"
              selectedIconUrl={admin.selectedIconUrl}
              selectedIcon={admin.selectedIcon}
              profilePicture={admin.profilePicture}
              displayName={admin.displayName || admin.email?.split('@')[0]}
              email={admin.email}
            />
            <div className="admin-info-details">
              <h2>{admin.displayName || admin.email?.split('@')[0]}</h2>
              <div className="admin-info-meta">
                <span className="admin-email">
                  <FiMail size={14} />
                  {admin.email}
                </span>
                <span className={`role-badge ${admin.roles?.includes('owner') ? 'owner' : 'admin'}`}>
                  {admin.roles?.includes('owner') ? 'Owner' : 'Admin'}
                </span>
                <span className={`status-badge ${admin.adminActive ? 'active' : 'inactive'}`}>
                  {admin.adminActive ? 'Active' : 'Inactive'}
                </span>
              </div>
            </div>
          </div>

          {/* Stats */}
          {activityData?.stats && (
            <div className="admin-stats-grid">
              <div className="stat-card">
                <FiActivity className="stat-icon" />
                <div className="stat-content">
                  <span className="stat-value">{activityData.stats.totalActivities}</span>
                  <span className="stat-label">Total Actions</span>
                </div>
              </div>
              <div className="stat-card">
                <FiTrendingUp className="stat-icon" />
                <div className="stat-content">
                  <span className="stat-value">{activityData.stats.recentActivities}</span>
                  <span className="stat-label">Last 7 Days</span>
                </div>
              </div>
              <div className="stat-card">
                <FiMessageSquare className="stat-icon" />
                <div className="stat-content">
                  <span className="stat-value">
                    {(activityData.stats.ticketStats?.ticket_message_sent || 0) + 
                     (activityData.stats.ticketStats?.ticket_created || 0)}
                  </span>
                  <span className="stat-label">Ticket Responses</span>
                </div>
              </div>
              <div className="stat-card">
                <FiShield className="stat-icon" />
                <div className="stat-content">
                  <span className="stat-value">
                    {(activityData.stats.byTargetType?.user || 0) + 
                     (activityData.stats.byTargetType?.admin || 0)}
                  </span>
                  <span className="stat-label">User Actions</span>
                </div>
              </div>
            </div>
          )}
        </motion.div>
      )}

      {/* Filters */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="activity-filters-bar"
      >
        <FiFilter className="filter-icon" />
        <select 
          value={filter.action} 
          onChange={(e) => setFilter(prev => ({ ...prev, action: e.target.value }))}
          className="filter-select"
        >
          {actionOptions.map(opt => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
        <select 
          value={filter.targetType} 
          onChange={(e) => setFilter(prev => ({ ...prev, targetType: e.target.value }))}
          className="filter-select"
        >
          {targetTypeOptions.map(opt => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
        
        {(filter.action || filter.targetType) && (
          <button 
            className="clear-filters-btn"
            onClick={() => setFilter({ action: '', targetType: '' })}
          >
            Clear Filters
          </button>
        )}
      </motion.div>

      {/* Activity Table */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="activity-table-container"
      >
        {loading ? (
          <div className="activity-loading">
            <div className="loading-spinner"></div>
            <p>Loading activity...</p>
          </div>
        ) : error ? (
          <div className="activity-error">
            <p>{error}</p>
            <button onClick={fetchActivity}>Retry</button>
          </div>
        ) : activityData?.activities?.length === 0 ? (
          <div className="activity-empty">
            <FiActivity size={48} />
            <h3>No Activity Found</h3>
            <p>This admin has no recorded activity yet.</p>
          </div>
        ) : (
          <div className="activity-table-wrapper">
            <table className="activity-table">
              <thead>
                <tr>
                  <th>Action</th>
                  <th>Description</th>
                  <th>Target</th>
                  <th>Date & Time</th>
                </tr>
              </thead>
              <tbody>
                {activityData?.activities?.map((activity) => (
                  <motion.tr
                    key={activity.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="activity-row"
                  >
                    <td className="action-cell">
                      <div 
                        className="action-icon"
                        style={{ color: getStatusColor(activity.status) }}
                      >
                        {getActionIcon(activity.action)}
                      </div>
                      <span className="action-badge">
                        {formatActionName(activity.action)}
                      </span>
                    </td>
                    <td className="description-cell">
                      {activity.description}
                    </td>
                    <td className="target-cell">
                      {activity.targetName && (
                        <span className="target-name">
                          {activity.targetName}
                        </span>
                      )}
                      {activity.targetType && (
                        <span className="target-type">
                          {activity.targetType}
                        </span>
                      )}
                    </td>
                    <td className="time-cell">
                      <span className="time-relative">{activity.time}</span>
                      <span className="time-absolute">{formatDate(activity.createdAt)}</span>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </motion.div>

      {/* Pagination */}
      {activityData?.pagination && activityData.pagination.totalPages > 0 && (
        <Pagination
          currentPage={currentPage}
          totalPages={activityData.pagination.totalPages}
          totalItems={activityData.pagination.totalItems}
          itemsPerPage={itemsPerPage}
          onPageChange={setCurrentPage}
          onItemsPerPageChange={(newLimit) => {
            setItemsPerPage(newLimit);
            setCurrentPage(1);
          }}
          cookieKey="adminActivityItemsPerPage"
        />
      )}
    </div>
  );
};

export default AdminActivityView;
