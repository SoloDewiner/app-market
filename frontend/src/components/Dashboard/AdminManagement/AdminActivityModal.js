import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FiX, FiActivity, FiMessageSquare, FiUser, FiPackage, 
  FiCreditCard, FiSettings, FiShield, FiClock, FiTrendingUp,
  FiChevronLeft, FiChevronRight, FiFilter
} from 'react-icons/fi';
import { useAuth } from '../../../context/AuthContext';
import Avatar from '../../common/Avatar/Avatar';
import './AdminActivityModal.css';

const AdminActivityModal = ({ show, admin, onClose }) => {
  const { token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [activityData, setActivityData] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [filter, setFilter] = useState({ action: '', targetType: '' });
  const [error, setError] = useState(null);

  const fetchActivity = useCallback(async () => {
    if (!admin?._id) return;
    
    try {
      setLoading(true);
      setError(null);
      
      const params = new URLSearchParams({
        page: currentPage.toString(),
        limit: '15'
      });
      
      if (filter.action) params.append('action', filter.action);
      if (filter.targetType) params.append('targetType', filter.targetType);
      
      const response = await fetch(`/api/dashboard/admin-activity/${admin._id}?${params}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setActivityData(data);
      } else {
        const errorData = await response.json();
        setError(errorData.error || 'Failed to fetch activity');
      }
    } catch (err) {
      setError('Failed to connect to server');
      console.error('Error fetching admin activity:', err);
    } finally {
      setLoading(false);
    }
  }, [admin?._id, token, currentPage, filter]);

  useEffect(() => {
    if (show && admin?._id) {
      fetchActivity();
    }
  }, [show, admin?._id, fetchActivity]);

  // Reset page when filter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [filter]);

  if (!show) return null;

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

  const actionOptions = [
    { value: '', label: 'All Actions' },
    { value: 'ticket_created', label: 'Ticket Created' },
    { value: 'ticket_closed', label: 'Ticket Closed' },
    { value: 'ticket_message_sent', label: 'Ticket Message' },
    { value: 'user_status_changed', label: 'User Status Changed' },
    { value: 'admin_activated', label: 'Admin Activated' },
    { value: 'admin_deactivated', label: 'Admin Deactivated' },
    { value: 'subscription_cancelled', label: 'Subscription Cancelled' }
  ];

  const targetTypeOptions = [
    { value: '', label: 'All Types' },
    { value: 'ticket', label: 'Tickets' },
    { value: 'user', label: 'Users' },
    { value: 'admin', label: 'Admins' },
    { value: 'subscription', label: 'Subscriptions' },
    { value: 'payment', label: 'Payments' }
  ];

  return (
    <AnimatePresence>
      <motion.div
        className="admin-activity-overlay"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
      >
        <motion.div
          className="admin-activity-modal"
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          transition={{ duration: 0.2 }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="activity-modal-header">
            <div className="header-info">
              <Avatar
                size="md"
                selectedIconUrl={admin?.selectedIconUrl}
                selectedIcon={admin?.selectedIcon}
                profilePicture={admin?.profilePicture}
                displayName={admin?.displayName || admin?.email?.split('@')[0]}
                email={admin?.email}
              />
              <div className="header-text">
                <h2>{admin?.displayName || admin?.email?.split('@')[0]}</h2>
                <span className="header-subtitle">Admin Activity Log</span>
              </div>
            </div>
            <button className="btn-close-modal" onClick={onClose}>
              <FiX size={20} />
            </button>
          </div>

          {/* Stats Summary */}
          {activityData?.stats && (
            <div className="activity-stats">
              <div className="stat-item">
                <FiActivity className="stat-icon" />
                <div className="stat-content">
                  <span className="stat-value">{activityData.stats.totalActivities}</span>
                  <span className="stat-label">Total Actions</span>
                </div>
              </div>
              <div className="stat-item">
                <FiTrendingUp className="stat-icon" />
                <div className="stat-content">
                  <span className="stat-value">{activityData.stats.recentActivities}</span>
                  <span className="stat-label">Last 7 Days</span>
                </div>
              </div>
              <div className="stat-item">
                <FiMessageSquare className="stat-icon" />
                <div className="stat-content">
                  <span className="stat-value">
                    {(activityData.stats.ticketStats?.ticket_message_sent || 0) + 
                     (activityData.stats.ticketStats?.ticket_created || 0)}
                  </span>
                  <span className="stat-label">Ticket Responses</span>
                </div>
              </div>
              <div className="stat-item">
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

          {/* Filters */}
          <div className="activity-filters">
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
          </div>

          {/* Activity List */}
          <div className="activity-list-container">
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
                <p>No activity found</p>
              </div>
            ) : (
              <div className="activity-list">
                {activityData?.activities?.map((activity) => (
                  <div key={activity.id} className="activity-item">
                    <div 
                      className="activity-icon"
                      style={{ color: getStatusColor(activity.status) }}
                    >
                      {getActionIcon(activity.action)}
                    </div>
                    <div className="activity-content">
                      <div className="activity-description">{activity.description}</div>
                      <div className="activity-meta">
                        <span className="activity-action-badge">
                          {formatActionName(activity.action)}
                        </span>
                        {activity.targetName && (
                          <span className="activity-target">
                            → {activity.targetName}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="activity-time">
                      <FiClock size={12} />
                      <span>{activity.time}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Pagination */}
          {activityData?.pagination && activityData.pagination.totalPages > 1 && (
            <div className="activity-pagination">
              <button
                className="pagination-btn"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(prev => prev - 1)}
              >
                <FiChevronLeft size={16} />
              </button>
              <span className="pagination-info">
                Page {currentPage} of {activityData.pagination.totalPages}
              </span>
              <button
                className="pagination-btn"
                disabled={currentPage === activityData.pagination.totalPages}
                onClick={() => setCurrentPage(prev => prev + 1)}
              >
                <FiChevronRight size={16} />
              </button>
            </div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default AdminActivityModal;
