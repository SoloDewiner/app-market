import React, { useState, useEffect } from 'react';
import { FiUsers, FiUserPlus, FiUserCheck, FiUserX, FiBarChart2, FiActivity, FiCalendar, FiDollarSign, FiCreditCard, FiTrendingUp, FiPieChart, FiDownload } from 'react-icons/fi';
import TabHeader from '../../common/TabHeader/TabHeader';
import RefreshButton from '../../common/RefreshButton/RefreshButton';
import './Analytics.css';

const Analytics = () => {
  const [analyticsData, setAnalyticsData] = useState({
    totalUsers: 0,
    activeUsers: 0,
    inactiveUsers: 0,
    totalAdmins: 0,
    activeAdmins: 0,
    newUsersThisWeek: 0,
    newUsersThisMonth: 0,
    newAdminsThisMonth: 0,
    userGrowthData: [],
    roleDistribution: [],
    loginActivity: [],
    loginStats: {
      lastHour: 0,
      last8Hours: 0,
      last24Hours: 0,
      last3Days: 0,
      lastWeek: 0
    },
    userActivityDistribution: {
      activeToday: 0,
      activeThisWeek: 0,
      activeThisMonth: 0,
      neverLoggedIn: 0
    },
    roleActivity: [
      { role: 'User', total: 0, active: 0 },
      { role: 'Admin', total: 0, active: 0 },
      { role: 'Owner', total: 0, active: 0 }
    ],
    totalSubscriptions: 0,
    activeSubscriptions: 0,
    cancelledSubscriptions: 0,
    expiredSubscriptions: 0,
    revenueStats: {
      last24Hours: 0,
      lastWeek: 0,
      lastMonth: 0,
      total: 0
    },
    planDistribution: [
      { plan: 'Basic', count: 0, revenue: 0 },
      { plan: 'Premium', count: 0, revenue: 0 },
      { plan: 'Enterprise', count: 0, revenue: 0 }
    ],
    paymentMethodDistribution: [
      { method: 'Credit Card', count: 0 },
      { method: 'PayPal', count: 0 },
      { method: 'Bank Transfer', count: 0 },
      { method: 'Crypto', count: 0 }
    ]
  });

  const [loading, setLoading] = useState(true);
  const hasFetchedRef = React.useRef(false);
    // Using fixed 7-day range for all charts

  const fetchAnalyticsData = React.useCallback(async (force = false) => {
    if (!force && hasFetchedRef.current) {
      return;
    }

    hasFetchedRef.current = true;

    try {
      const token = localStorage.getItem('authToken');
      if (!token) {
        console.error('No authentication token found');
        setLoading(false);
        return;
      }

      const response = await fetch('/api/system/system-analytics', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        setAnalyticsData(data);
      } else {
        console.error('Analytics request failed:', response.status, response.statusText);
      }
    } catch (error) {
      console.error('Error fetching analytics data:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAnalyticsData();
  }, [fetchAnalyticsData]);

  const handleRefresh = async () => {
    hasFetchedRef.current = false;
    await fetchAnalyticsData(true);
    return true;
  };

  const handleExport = () => {
    console.log('Exporting analytics report');
  };

  const StatCard = ({ title, value, icon, change, changeType }) => (
    <div className="stat-card">
      <div className="stat-header">
        <div className="stat-icon">
          {icon}
        </div>
        <h3>{title}</h3>
      </div>
      <div className="stat-content">
        <span className="stat-value">{value}</span>
        {change && (
          <span className={`stat-change ${changeType}`}>
            {changeType === 'positive' ? '+' : ''}{change}%
          </span>
        )}
      </div>
    </div>
  );

  const BarChart = ({ data, dataKey, labelKey, title }) => {
    const [hoveredBarIndex, setHoveredBarIndex] = useState(null);
    
    return (
      <div className="chart-container">
        <h3>{title}</h3>
        <div className="bar-chart">
          {data && data.length > 0 ? data.map((item, index) => {
            const maxValue = Math.max(...data.map(d => d[dataKey] || 0));
            const height = maxValue > 0 ? (item[dataKey] / maxValue) * 100 : 0;
            const isHovered = hoveredBarIndex === index;
            return (
              <div 
                key={index} 
                className={`bar-item ${isHovered ? 'bar-item--hovered' : ''}`}
                onMouseEnter={() => setHoveredBarIndex(index)}
                onMouseLeave={() => setHoveredBarIndex(null)}
              >
                <div 
                  className={`bar ${isHovered ? 'bar--hovered' : ''}`} 
                  style={{ height: `${height}%` }}
                >
                  {isHovered && (
                    <div className="bar-tooltip">
                      <span className="bar-tooltip-value">{item[dataKey] || 0}</span>
                      <span className="bar-tooltip-label">{item[labelKey]}</span>
                    </div>
                  )}
                </div>
                <span className={`bar-label ${isHovered ? 'bar-label--hovered' : ''}`}>{item[labelKey]}</span>
                <span className={`bar-value ${isHovered ? 'bar-value--hovered' : ''}`}>{item[dataKey] || 0}</span>
              </div>
            );
          }) : (
            <div className="no-data">
              <p>No data available</p>
            </div>
          )}
        </div>
      </div>
    );
  };

  const PieChart = ({ data, title }) => {
    // Handle undefined or empty data
    if (!data || !Array.isArray(data) || data.length === 0) {
      return (
        <div className="chart-container">
          <h3>{title}</h3>
          <div className="pie-chart-container">
            <div className="pie-chart">
              <div className="no-data">
                <p>No data available</p>
              </div>
            </div>
          </div>
        </div>
      );
    }

    const total = data.reduce((sum, item) => sum + (item.count || 0), 0);
    let cumulativePercentage = 0;
    let gradientString = '';

    data.forEach((item, index) => {
      const percentage = item.percentage || 0;
      const start = cumulativePercentage;
      const end = start + percentage;
      cumulativePercentage = end;

      if (index > 0) {
        gradientString += ', ';
      }
      gradientString += `var(--chart-color-${index + 1}) ${start}% ${end}%`;
    });

    if (cumulativePercentage < 100) {
      gradientString += `, transparent ${cumulativePercentage}% 100%`;
    }

    // State for hover effects
    const [hoveredIndex, setHoveredIndex] = useState(null);

    // Create individual segments for better hover control
    const createSegmentStyle = (start, end, color, index) => {
      return {
        background: `conic-gradient(from ${start}deg, ${color} 0deg ${end - start}deg, transparent ${end - start}deg 360deg)`,
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        borderRadius: '50%',
        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
        transition: 'transform 0.3s ease',
        cursor: 'pointer',
        transform: hoveredIndex === index ? 'scale(1.05)' : 'scale(1)',
        zIndex: hoveredIndex === index ? 10 : 1
      };
    };

    return (
      <div className="chart-container">
        <h3>{title}</h3>
        <div className="pie-chart-container">
          <div className="pie-chart">
            <div className="pie-chart-center">
              <span>Total</span>
              <span className="pie-total">{total}</span>
            </div>
            {/* Create individual segments for better hover control */}
            {data.map((item, index) => {
              const percentage = item.percentage || 0;
              const start = data.slice(0, index).reduce((sum, d) => sum + (d.percentage || 0), 0);
              const end = start + percentage;
              const color = `var(--chart-color-${index + 1})`;
              
              return (
                <div 
                  key={index}
                  className="pie-segment"
                  style={createSegmentStyle(start * 3.6, end * 3.6, color, index)}
                  onMouseEnter={() => setHoveredIndex(index)}
                  onMouseLeave={() => setHoveredIndex(null)}
                ></div>
              );
            })}
          </div>
          <div className="pie-legend-container">
            {data.map((item, index) => (
              <div 
                key={index} 
                className={`pie-legend ${hoveredIndex === index ? 'highlighted' : ''}`}
                onMouseEnter={() => setHoveredIndex(index)}
                onMouseLeave={() => setHoveredIndex(null)}
              >
                <span className="legend-color" style={{ backgroundColor: `var(--chart-color-${index + 1})` }}></span>
                <span className="legend-label">{item.role || 'Unknown'}</span>
                <span className="legend-value">{item.count || 0} ({item.percentage || 0}%)</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="analytics-page">
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Loading analytics data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="analytics-page">
      <TabHeader
        icon={FiBarChart2}
        title="Analytics Dashboard"
        subtitle="Comprehensive insights into user growth and revenue performance"
      >
        <div className="analytics-header-actions">
          <RefreshButton
            onRefresh={handleRefresh}
            size={16}
            showLabel={true}
            label="Refresh"
            title="Refresh analytics"
          />
          <button
            className="btn-export"
            onClick={handleExport}
          >
            <FiDownload size={16} />
            Export Report
          </button>
        </div>
      </TabHeader>
      
      {/* Stats Overview */}
      <div className="analytics-stats">
        <StatCard 
          title="Total Users" 
          value={analyticsData.totalUsers} 
          icon={<FiUsers />} 
        />
        <StatCard 
          title="Active Users" 
          value={analyticsData.activeUsers} 
          icon={<FiUserCheck />} 
          change={Math.round((analyticsData.activeUsers / Math.max(1, analyticsData.totalUsers)) * 100)}
          changeType="positive"
        />
        <StatCard 
          title="New Users (7d)" 
          value={analyticsData.newUsersThisWeek} 
          icon={<FiUserPlus />}
          change={Math.round((analyticsData.newUsersThisWeek / Math.max(1, analyticsData.totalUsers)) * 100)}
          changeType="positive"
        />
        <StatCard 
          title="Active Subscriptions" 
          value={analyticsData.activeSubscriptions} 
          icon={<FiCreditCard />}
          change={Math.round((analyticsData.activeSubscriptions / Math.max(1, analyticsData.totalSubscriptions)) * 100)}
          changeType={analyticsData.activeSubscriptions >= (analyticsData.totalSubscriptions / 2) ? "positive" : "negative"}
        />
      </div>

      {/* Main Charts Grid */}
      <div className="chart-grid">
        {/* User Growth Chart */}
        <div className="chart-container">
          <h3>User Growth (Last 7 Days)</h3>
          <div className="chart-content">
            <BarChart 
              data={analyticsData.userGrowthData} 
              dataKey="count" 
              labelKey="date" 
            />
          </div>
        </div>

        {/* Role Distribution */}
        <div className="chart-container">
          <h3>Role Distribution</h3>
          <div className="chart-content">
            <PieChart 
              data={analyticsData.roleDistribution} 
            />
          </div>
        </div>

        {/* Login Activity */}
        <div className="chart-container">
          <h3>Login Activity (Last 7 Days)</h3>
          <div className="chart-content">
            <BarChart 
              data={analyticsData.loginActivity} 
              dataKey="logins" 
              labelKey="day" 
            />
          </div>
        </div>

        {/* User Activity */}
        <div className="chart-container">
          <h3>User Activity</h3>
          <div className="chart-content">
            <PieChart 
              data={[
                { role: 'Active', count: analyticsData.activeUsers, percentage: analyticsData.totalUsers > 0 ? Math.round((analyticsData.activeUsers / analyticsData.totalUsers) * 100) : 0 },
                { role: 'Inactive', count: analyticsData.totalUsers - analyticsData.activeUsers, percentage: analyticsData.totalUsers > 0 ? Math.round(((analyticsData.totalUsers - analyticsData.activeUsers) / analyticsData.totalUsers) * 100) : 0 }
              ]} 
            />
          </div>
        </div>
      </div>

      {/* Subscription and Revenue Sections */}
      <div className="chart-grid">
        {/* Subscriptions */}
        <div className="subscription-section">
          <h3>Subscriptions</h3>
          <div className="analytics-stats">
            <StatCard 
              title="Total" 
              value={analyticsData.totalSubscriptions} 
              icon={<FiCreditCard />} 
            />
            <StatCard 
              title="Active" 
              value={analyticsData.activeSubscriptions} 
              icon={<FiUserCheck />}
              change={Math.round((analyticsData.activeSubscriptions / Math.max(1, analyticsData.totalSubscriptions)) * 100)}
              changeType="positive"
            />
            <StatCard 
              title="Cancelled" 
              value={analyticsData.cancelledSubscriptions} 
              icon={<FiUserX />}
              change={Math.round((analyticsData.cancelledSubscriptions / Math.max(1, analyticsData.totalSubscriptions)) * 100)}
              changeType="negative"
            />
          </div>
        </div>

        {/* Revenue */}
        <div className="revenue-section">
          <h3>Revenue</h3>
          <div className="analytics-stats">
            <StatCard 
              title="Total" 
              value={`$${analyticsData.revenueStats?.total?.toLocaleString() || '0'}`} 
              icon={<FiDollarSign />} 
            />
            <StatCard 
              title="Last 7d" 
              value={`$${analyticsData.revenueStats?.lastWeek?.toLocaleString() || '0'}`} 
              icon={<FiTrendingUp />}
              change={analyticsData.revenueStats?.lastWeek > 0 ? '12%' : '0%'}
              changeType="positive"
            />
            <StatCard 
              title="Last 30d" 
              value={`$${analyticsData.revenueStats?.lastMonth?.toLocaleString() || '0'}`} 
              icon={<FiPieChart />}
              change={analyticsData.revenueStats?.lastMonth > 0 ? '8%' : '0%'}
              changeType="positive"
            />
          </div>
        </div>
      </div>

      {/* Recent Activity Section */}
      <div className="chart-grid">
        <div className="activity-section">
          <h3><FiActivity /> Recent Activity</h3>
          <div className="activity-grid">
            <div className="activity-card">
              <div className="activity-icon"><FiUserPlus /></div>
              <div className="activity-content">
                <h4>New Users</h4>
                <p className="activity-value">{analyticsData.newUsersThisWeek}</p>
                <p className="activity-description">This week</p>
              </div>
            </div>
            <div className="activity-card">
              <div className="activity-icon"><FiUserCheck /></div>
              <div className="activity-content">
                <h4>Monthly Users</h4>
                <p className="activity-value">{analyticsData.newUsersThisMonth}</p>
                <p className="activity-description">This month</p>
              </div>
            </div>
            <div className="activity-card">
              <div className="activity-icon admin-added"><FiUserPlus /></div>
              <div className="activity-content">
                <h4>New Admins</h4>
                <p className="activity-value">{analyticsData.newAdminsThisMonth}</p>
                <p className="activity-description">This month</p>
              </div>
            </div>
            <div className="activity-card">
              <div className="activity-icon subscription-added"><FiCreditCard /></div>
              <div className="activity-content">
                <h4>Total Subscriptions</h4>
                <p className="activity-value">{analyticsData.totalSubscriptions}</p>
                <p className="activity-description">All time</p>
              </div>
            </div>
            <div className="activity-card">
              <div className="activity-icon revenue-generated"><FiDollarSign /></div>
              <div className="activity-content">
                <h4>Total Revenue</h4>
                <p className="activity-value">${analyticsData.revenueStats?.total?.toFixed(2) || '0.00'}</p>
                <p className="activity-description">All time</p>
              </div>
            </div>
            <div className="activity-card">
              <div className="activity-icon"><FiTrendingUp /></div>
              <div className="activity-content">
                <h4>Weekly Revenue</h4>
                <p className="activity-value">${analyticsData.revenueStats?.lastWeek?.toFixed(2) || '0.00'}</p>
                <p className="activity-description">Last 7 days</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Analytics;
