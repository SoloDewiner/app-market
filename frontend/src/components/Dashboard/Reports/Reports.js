import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { useNotification } from '../../../context/NotificationContext';
import { motion } from 'framer-motion';
import {
  FiFileText,
  FiDownload,
  FiCalendar,
  FiTrendingUp,
  FiUsers,
  FiShoppingCart,
  FiDollarSign,
  FiBarChart2
} from 'react-icons/fi';
import TabHeader from '../../common/TabHeader/TabHeader';
import RefreshButton from '../../common/RefreshButton';
import './Reports.css';

const Reports = () => {
  const { token } = useAuth();
  const { addNotification } = useNotification();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [liveStats, setLiveStats] = useState(null);

  // Fetch reports and live stats from backend
  useEffect(() => {
    fetchReports();
    fetchLiveStats();
  }, []);

  const fetchLiveStats = async () => {
    try {
      const response = await fetch('/api/dashboard/admin-overview', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        setLiveStats(data);
      }
    } catch (error) {
      console.error('Error fetching live stats:', error);
    }
  };

  const fetchReports = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/reports?limit=20', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        setReports(data.reports || []);
        return true;
      }
      return false;
    } catch (error) {
      console.error('Error fetching reports:', error);
      addNotification({
        type: 'error',
        title: 'Error',
        message: 'Failed to load reports'
      });
      return false;
    } finally {
      setLoading(false);
    }
  }, [token, addNotification]);

  // Handle refresh - returns true/false for RefreshButton status
  const handleRefresh = useCallback(async () => {
    try {
      const [reportsResult] = await Promise.all([fetchReports(), fetchLiveStats()]);
      return reportsResult;
    } catch (error) {
      return false;
    }
  }, [fetchReports]);

  const handleGenerateReport = async (type) => {
    try {
      setGenerating(true);
      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - 30);

      const response = await fetch(`/api/reports/generate/${type}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          startDate: startDate.toISOString(),
          endDate: endDate.toISOString(),
          periodLabel: 'Last 30 days'
        })
      });

      if (response.ok) {
        addNotification({
          type: 'success',
          title: 'Success',
          message: 'Report generation started. It will appear shortly.'
        });
        setTimeout(fetchReports, 2000);
      } else {
        throw new Error('Failed to generate report');
      }
    } catch (error) {
      console.error('Error generating report:', error);
      addNotification({
        type: 'error',
        title: 'Error',
        message: 'Failed to generate report'
      });
    } finally {
      setGenerating(false);
    }
  };

  const handleDownload = async (reportId) => {
    try {
      const response = await fetch(`/api/reports/${reportId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const report = await response.json();
        const dataStr = JSON.stringify(report.data, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(dataBlob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${report.name.replace(/\s+/g, '_')}_${report.reportId}.json`;
        link.click();
        URL.revokeObjectURL(url);
      }
    } catch (error) {
      console.error('Error downloading report:', error);
      addNotification({
        type: 'error',
        title: 'Error',
        message: 'Failed to download report'
      });
    }
  };

  const formatFileSize = (bytes) => {
    if (!bytes) return 'N/A';
    const kb = bytes / 1024;
    if (kb < 1024) return `${kb.toFixed(1)} KB`;
    return `${(kb / 1024).toFixed(1)} MB`;
  };

  const reportTypes = useMemo(() => ([
    {
      name: 'Monthly Revenue Summary',
      description: 'Detailed breakdown of monthly revenue, subscriptions, and growth metrics.',
      period: 'January 2025',
      generated: 'Mar 01, 2025 09:30 AM',
      size: '1.2 MB'
    },
    {
      name: 'User Growth & Retention',
      description: 'Insights into user acquisition, activation funnels, and retention cohorts.',
      period: 'Q1 2025',
      generated: 'Feb 28, 2025 04:12 PM',
      size: '986 KB'
    },
    {
      name: 'Product Performance Report',
      description: 'Performance metrics across products including activation, engagement, and churn rates.',
      period: 'Last 30 days',
      generated: 'Mar 02, 2025 11:48 AM',
      size: '2.4 MB'
    }
  ]), []);

  // Calculate quick stats from live data or reports
  const quickStats = useMemo(() => {
    // Use live stats if available, otherwise fall back to report data
    if (liveStats) {
      const { stats, platformActivity } = liveStats;
      return [
        {
          icon: <FiTrendingUp />,
          label: 'Revenue Growth',
          value: stats?.totalRevenue 
            ? `$${stats.totalRevenue.toFixed(2)}`
            : '$0.00',
          change: platformActivity?.mrrGrowth > 0 ? `+${platformActivity.mrrGrowth}%` : null,
          theme: 'primary'
        },
        {
          icon: <FiUsers />,
          label: 'User Activation',
          value: stats?.activeUsers 
            ? `${stats.activeUsers} active`
            : '0 active',
          change: platformActivity?.signupGrowth > 0 ? `+${platformActivity.signupGrowth}%` : null,
          theme: 'secondary'
        },
        {
          icon: <FiShoppingCart />,
          label: 'Conversion Rate',
          value: stats?.activeSubscriptions 
            ? `${stats.activeSubscriptions} subs`
            : '0 subs',
          change: platformActivity?.orderGrowth > 0 ? `+${platformActivity.orderGrowth}%` : null,
          theme: 'tertiary'
        },
        {
          icon: <FiDollarSign />,
          label: 'Subscription MRR',
          value: stats?.monthlyRevenue 
            ? `$${stats.monthlyRevenue.toFixed(2)}`
            : '$0.00',
          change: reports.filter(r => r.status === 'completed').length + ' reports',
          theme: 'quaternary'
        }
      ];
    }
    
    // Fallback to report-based stats
    const revenueReports = reports.filter(r => r.type === 'revenue' && r.status === 'completed');
    const latestRevenue = revenueReports[0];
    
    return [
      {
        icon: <FiTrendingUp />,
        label: 'Revenue Growth',
        value: latestRevenue?.data?.summary?.totalRevenue 
          ? `$${latestRevenue.data.summary.totalRevenue.toFixed(2)}`
          : 'Loading...',
        theme: 'primary'
      },
      {
        icon: <FiUsers />,
        label: 'User Activation',
        value: latestRevenue?.data?.summary?.activeSubscriptions 
          ? `${latestRevenue.data.summary.activeSubscriptions} active`
          : 'Loading...',
        theme: 'secondary'
      },
      {
        icon: <FiShoppingCart />,
        label: 'Conversion Rate',
        value: reports.filter(r => r.status === 'completed').length + ' reports',
        theme: 'tertiary'
      },
      {
        icon: <FiDollarSign />,
        label: 'Subscription MRR',
        value: latestRevenue?.data?.summary?.subscriptionRevenue 
          ? `$${latestRevenue.data.summary.subscriptionRevenue.toFixed(2)}`
          : 'Loading...',
        theme: 'quaternary'
      }
    ];
  }, [reports, liveStats]);

  return (
    <div className="reports">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <TabHeader
          icon={FiFileText}
          title="Reports Library"
          subtitle="Generate, download, and review operational and financial reports"
        >
          <div className="reports-actions">
            <select 
              className="report-type-select"
              onChange={(e) => e.target.value && handleGenerateReport(e.target.value)}
              disabled={generating}
              value=""
            >
              <option value="">Generate New Report...</option>
              <option value="revenue">Revenue Summary</option>
              <option value="users">User Growth</option>
              <option value="products">Product Performance</option>
            </select>
            <RefreshButton
              onRefresh={handleRefresh}
              size={16}
              showLabel={true}
              label="Refresh"
              title="Refresh reports"
              disabled={loading}
            />
          </div>
        </TabHeader>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
        className="reports-summary"
      >
        {quickStats.map((stat) => (
          <div key={stat.label} className={`summary-card ${stat.theme}`}>
            <div className="summary-icon">{stat.icon}</div>
            <div className="summary-content">
              <span className="summary-label">{stat.label}</span>
              <span className="summary-value">{stat.value}</span>
            </div>
          </div>
        ))}
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
        className="reports-table"
      >
        <table>
          <thead>
            <tr>
              <th>Report</th>
              <th>Description</th>
              <th>Period</th>
              <th>Generated</th>
              <th>Size</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="6" style={{ textAlign: 'center', padding: '40px' }}>
                  <div className="loading-spinner"></div>
                  <p>Loading reports...</p>
                </td>
              </tr>
            ) : reports.length === 0 ? (
              <tr>
                <td colSpan="6" style={{ textAlign: 'center', padding: '40px' }}>
                  <p>No reports generated yet. Use the dropdown above to generate your first report.</p>
                </td>
              </tr>
            ) : (
              reports.map((report) => (
                <tr key={report.reportId}>
                  <td className="report-name">{report.name}</td>
                  <td className="report-desc">{report.description}</td>
                  <td>{report.period?.label || 'N/A'}</td>
                  <td>{new Date(report.generatedAt).toLocaleString()}</td>
                  <td>{formatFileSize(report.file?.size)}</td>
                  <td>
                    <div className="report-actions">
                      {report.status === 'completed' ? (
                        <button 
                          className="btn-download"
                          onClick={() => handleDownload(report.reportId)}
                        >
                          <FiDownload size={16} />
                          Download
                        </button>
                      ) : report.status === 'generating' ? (
                        <span className="status-badge generating">Generating...</span>
                      ) : report.status === 'failed' ? (
                        <span className="status-badge failed">Failed</span>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </motion.div>
    </div>
  );
};

export default Reports;
