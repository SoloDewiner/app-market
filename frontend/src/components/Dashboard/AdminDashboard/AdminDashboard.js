import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  FiTrendingUp,
  FiUsers,
  FiUserCheck,
  FiActivity,
  FiShoppingBag,
  FiDollarSign,
  FiArrowUpRight,
  FiArrowDownRight,
  FiShield
} from 'react-icons/fi';
import { useAuth } from '../../../context/AuthContext';
import { useNotification } from '../../../context/NotificationContext';
import TabHeader from '../../common/TabHeader/TabHeader';
import RefreshButton from '../../common/RefreshButton';
import './AdminDashboard.css';

const AdminDashboard = () => {
  const { token } = useAuth();
  const { addNotification } = useNotification();
  const navigate = useNavigate();
  
  const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState([
    {
      label: 'Active Users',
      value: '0',
      change: '+0%',
      trend: 'positive',
      icon: <FiUsers />
    },
    {
      label: 'Active Subscriptions',
      value: '0',
      change: '+0%',
      trend: 'positive',
      icon: <FiUserCheck />
    },
    {
      label: 'Monthly Revenue',
      value: '$0',
      change: '+0%',
      trend: 'positive',
      icon: <FiDollarSign />
    },
    {
      label: 'Total Products',
      value: '0',
      change: '+0%',
      trend: 'positive',
      icon: <FiShoppingBag />
    }
  ]);

  const [overviewData, setOverviewData] = useState(null);
  
  const fetchAdminStats = async () => {
    try {
      setLoading(true);
      
      // Fetch admin overview from dedicated endpoint
      const overviewResponse = await fetch('/api/dashboard/admin-overview', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (overviewResponse.ok) {
        const data = await overviewResponse.json();
        setOverviewData(data);
        
        // Extract stats and activity from response
        const stats = data.stats || {};
        const activity = data.platformActivity || {};
        
        // Update stats with real data
        setStats([
          {
            label: 'Active Users',
            value: String(stats.activeUsers || 0),
            change: activity.newSignups > 0 ? `+${activity.newSignups} new` : '+0',
            trend: 'positive',
            icon: <FiUsers />
          },
          {
            label: 'Active Subscriptions',
            value: String(stats.activeSubscriptions || 0),
            change: activity.newOrders > 0 ? `+${activity.newOrders} new` : '+0',
            trend: 'positive',
            icon: <FiUserCheck />
          },
          {
            label: 'Monthly Revenue',
            value: `$${(stats.monthlyRevenue || 0).toFixed(2)}`,
            change: stats.totalRevenue > 0 ? `$${stats.totalRevenue.toFixed(2)} total` : '+0%',
            trend: 'positive',
            icon: <FiDollarSign />
          },
          {
            label: 'Total Products',
            value: String(stats.totalProducts || 0),
            change: '+0%',
            trend: 'positive',
            icon: <FiShoppingBag />
          }
        ]);
      } else {
        // Fallback to individual endpoints if admin-overview fails
        await fetchIndividualStats();
      }
      
    } catch (error) {
      console.error('Error fetching admin stats:', error);
      addNotification({
        type: 'error',
        title: 'Error',
        message: 'Failed to load admin dashboard data',
        duration: 3000
      });
    } finally {
      setLoading(false);
    }
  };
  
  const fetchIndividualStats = async () => {
    // Fallback: Fetch from individual endpoints
    try {
      const usersResponse = await fetch('/api/auth/users?page=1&limit=1', {
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' }
      });
      if (usersResponse.ok) {
        const usersData = await usersResponse.json();
        setStats(prev => prev.map(stat => 
          stat.label === 'Active Users' ? { ...stat, value: String(usersData.totalActiveUsers || 0) } : stat
        ));
      }
      
      const subsResponse = await fetch('/api/subscriptions/list?page=1&limit=1', {
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' }
      });
      if (subsResponse.ok) {
        const subsData = await subsResponse.json();
        setStats(prev => prev.map(stat => 
          stat.label === 'Active Subscriptions' ? { ...stat, value: String(subsData.totalSubscriptions || 0) } : stat
        ));
      }
      
      const productsResponse = await fetch('/api/products?page=1&limit=1', {
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' }
      });
      if (productsResponse.ok) {
        const productsData = await productsResponse.json();
        setStats(prev => prev.map(stat => 
          stat.label === 'Total Products' ? { ...stat, value: String(productsData.totalProducts || 0) } : stat
        ));
      }
    } catch (err) {
      console.error('Fallback fetch failed:', err);
    }
  };

  useEffect(() => {
    fetchAdminStats();
  }, []);

  // Handle refresh - returns true/false for RefreshButton status
  const handleRefresh = useCallback(async () => {
    try {
      await fetchAdminStats();
      return true;
    } catch {
      return false;
    }
  }, []);

  // Get top products from overview data
  const topProducts = overviewData?.topProducts || [];
  
  // Get recent activity from overview data - limit to 10 items
  const recentActivity = (overviewData?.recentActivity || []).slice(0, 10);
  
  // Handle View All click - navigate to the admin's activity tab
  const handleViewAllActivity = () => {
    // Get the first activity item to determine which admin to show
    if (recentActivity.length > 0 && recentActivity[0].adminId) {
      navigate(`/dashboard/user-management?user=${recentActivity[0].adminId}&tab=activity`);
    } else {
      // Fallback to admin management if no specific admin
      navigate('/dashboard/admin-management');
    }
  };

  return (
    <div className="admin-dashboard">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="header-with-actions">
          <TabHeader
            icon={FiTrendingUp}
            title="Admin Overview"
            subtitle="High-level summary of platform performance and operational health"
          />
          <RefreshButton 
            onRefresh={handleRefresh}
            size={16}
            showLabel={true}
            title="Refresh admin dashboard"
          />
        </div>
      </motion.div>

      {loading ? (
        <div className="loading-state">
          <div className="loading-spinner"></div>
          <p>Loading admin dashboard...</p>
        </div>
      ) : (
        <>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
        className="admin-stats-grid"
      >
        {stats.map((stat) => (
          <div key={stat.label} className="admin-stat-card">
            <div className="stat-icon">{stat.icon}</div>
            <div className="stat-info">
              <span className="stat-label">{stat.label}</span>
              <div className="stat-value-row">
                <span className="stat-value">{stat.value}</span>
                <span className={`stat-change ${stat.trend}`}>
                  {stat.trend === 'positive' ? <FiArrowUpRight /> : <FiArrowDownRight />}
                  {stat.change}
                </span>
              </div>
            </div>
          </div>
        ))}
      </motion.div>

      <div className="admin-grid">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="admin-panel highlight"
        >
          <div className="panel-header">
            <div className="panel-title">
              <FiActivity />
              <h3>Platform Activity</h3>
            </div>
            <button className="panel-action" onClick={() => navigate('/dashboard/analytics')}>View Analytics</button>
          </div>

          <div className="activity-grid">
            <div className="activity-card">
              <div className="activity-icon primary">
                <FiUsers />
              </div>
              <div>
                <span className="activity-label">New Signups (30d)</span>
                <span className="activity-value">{overviewData?.platformActivity?.newSignups || 0}</span>
                <span className="activity-trend positive">+{overviewData?.platformActivity?.signupGrowth || 0}%</span>
              </div>
            </div>
            <div className="activity-card">
              <div className="activity-icon secondary">
                <FiShoppingBag />
              </div>
              <div>
                <span className="activity-label">New Subscriptions (30d)</span>
                <span className="activity-value">{overviewData?.platformActivity?.newOrders || 0}</span>
                <span className="activity-trend positive">+{overviewData?.platformActivity?.orderGrowth || 0}%</span>
              </div>
            </div>
            <div className="activity-card">
              <div className="activity-icon tertiary">
                <FiDollarSign />
              </div>
              <div>
                <span className="activity-label">Monthly Revenue</span>
                <span className="activity-value">${(overviewData?.stats?.monthlyRevenue || 0).toFixed(2)}</span>
                <span className="activity-trend positive">+{overviewData?.platformActivity?.mrrGrowth || 0}%</span>
              </div>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.25 }}
          className="admin-panel"
        >
          <div className="panel-header">
            <div className="panel-title">
              <FiUsers />
              <h3>Recent Admin Activity</h3>
            </div>
            <button className="panel-action" onClick={handleViewAllActivity}>View All</button>
          </div>

          <div className="activity-timeline activity-timeline-scrollable">
            {recentActivity.length > 0 ? recentActivity.map((event, index) => (
              <div 
                key={event.id || `activity-${index}`} 
                className={`timeline-item ${event.status} ${event.targetId || event.adminId ? 'clickable' : ''}`}
                onClick={() => {
                  if (event.targetType === 'ticket' && event.targetId) {
                    navigate(`/dashboard/support/${event.targetId}`);
                  } else if (event.targetType === 'user' && event.targetId) {
                    navigate(`/dashboard/user-management?user=${event.targetId}&tab=activity`);
                  } else if (event.adminId) {
                    // Navigate to the admin's activity tab
                    navigate(`/dashboard/user-management?user=${event.adminId}&tab=activity`);
                  }
                }}
              >
                <div className="timeline-dot" />
                <div className="timeline-content">
                  <span className="timeline-time">{event.time}</span>
                  <p>{event.action}</p>
                  <span className="timeline-actor">{event.actor}</span>
                </div>
              </div>
            )) : (
              <div className="no-activity">
                <FiActivity size={24} />
                <p>No recent admin activity</p>
              </div>
            )}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="admin-panel"
        >
          <div className="panel-header">
            <div className="panel-title">
              <FiShoppingBag />
              <h3>Top Performing Products</h3>
            </div>
            <button className="panel-action" onClick={() => navigate('/dashboard/product-management')}>Manage Products</button>
          </div>

          <div className="products-table">
            <table>
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Type</th>
                  <th>Subscribers</th>
                </tr>
              </thead>
              <tbody>
                {topProducts.length > 0 ? topProducts.map((product, index) => (
                  <tr key={product.name || index}>
                    <td>{product.name || 'Unknown'}</td>
                    <td>{product.type || 'N/A'}</td>
                    <td>{product.subscribers || 0}</td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan="3" style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>
                      No products with active subscriptions yet
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </motion.div>
      </div>
      </>
      )}
    </div>
  );
};

export default AdminDashboard;
