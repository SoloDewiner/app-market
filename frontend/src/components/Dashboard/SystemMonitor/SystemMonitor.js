import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import { 
  FiServer, 
  FiDatabase, 
  FiGlobe, 
  FiCpu, 
  FiHardDrive, 
  FiActivity,
  FiAlertCircle,
  FiCheckCircle,
  FiXCircle,
  FiPause,
  FiTerminal,
  FiSettings,
  FiPlay,
  FiPauseCircle,
  FiUser,
  FiUserCheck,
  FiBarChart2,
  FiClock,
  FiTrendingUp,
  FiBarChart,
  FiPlus,
  FiCreditCard,
  FiDollarSign,
  FiPieChart,
  FiMonitor
} from 'react-icons/fi';
import TabHeader from '../../common/TabHeader/TabHeader';
import NumberInput from '../../common/NumberInput/NumberInput';
import RefreshButton from '../../common/RefreshButton/RefreshButton';
import './SystemMonitor.css';

const SystemMonitor = () => {
    const [lastUpdated, setLastUpdated] = useState(new Date());
  const [autoRefreshEnabled, setAutoRefreshEnabled] = useState(() => {
    const saved = localStorage.getItem('systemMonitor_autoRefresh');
    return saved !== null ? JSON.parse(saved) : true;
  });
  const [refreshInterval, setRefreshInterval] = useState(() => {
    const saved = localStorage.getItem('systemMonitor_refreshInterval');
    return saved !== null ? parseInt(saved) : 5;
  });
  const [refreshInputValue, setRefreshInputValue] = useState(() => {
    const saved = localStorage.getItem('systemMonitor_refreshInterval');
    return saved !== null ? parseInt(saved) : 5;
  });
  const [isTabVisible, setIsTabVisible] = useState(true);
  const intervalRef = useRef(null);
  
  const [containerStats, setContainerStats] = useState({
    backend: { status: 'running', cpu: 15.2, memory: 256, uptime: '2d 14h' },
    frontend: { status: 'running', cpu: 8.1, memory: 128, uptime: '2d 14h' },
    database: { status: 'running', cpu: 12.5, memory: 512, uptime: '2d 14h' },
    nginx: { status: 'running', cpu: 2.3, memory: 64, uptime: '2d 14h' }
  });
  
  const [systemMetrics, setSystemMetrics] = useState({
    totalCpu: 38.1,
    totalMemory: 960,
    totalMemoryUsed: 720,
    diskUsage: 65.2,
    networkDownload: 1.2,
    networkUpload: 0.8
  });

  const [databaseSize, setDatabaseSize] = useState(null);
  const [systemAnalytics, setSystemAnalytics] = useState({
    loginStats: {
      lastHour: 0,
      last8Hours: 0,
      last24Hours: 0,
      last3Days: 0,
      lastWeek: 0
    }
  });

  const [logs, setLogs] = useState({
    backend: [
      { timestamp: '2025-09-07 18:20:15', level: 'INFO', message: 'Server started on port 5000' },
      { timestamp: '2025-09-07 18:19:45', level: 'INFO', message: 'Database connection established' },
      { timestamp: '2025-09-07 18:19:30', level: 'INFO', message: 'JWT middleware initialized' },
      { timestamp: '2025-09-07 18:19:20', level: 'INFO', message: 'Routes loaded successfully' },
      { timestamp: '2025-09-07 18:19:10', level: 'INFO', message: 'Environment variables loaded' }
    ],
    frontend: [
      { timestamp: '2025-09-07 18:20:30', level: 'INFO', message: 'React development server started' },
      { timestamp: '2025-09-07 18:20:25', level: 'INFO', message: 'Webpack compilation completed' },
      { timestamp: '2025-09-07 18:20:20', level: 'INFO', message: 'Hot reload enabled' },
      { timestamp: '2025-09-07 18:20:15', level: 'INFO', message: 'Service worker registered' },
      { timestamp: '2025-09-07 18:20:10', level: 'INFO', message: 'App component mounted' }
    ],
    database: [
      { timestamp: '2025-09-07 18:20:40', level: 'INFO', message: 'MongoDB server started on port 27017' },
      { timestamp: '2025-09-07 18:20:35', level: 'INFO', message: 'Database indexes created' },
      { timestamp: '2025-09-07 18:20:30', level: 'INFO', message: 'Replica set initialized' },
      { timestamp: '2025-09-07 18:20:25', level: 'INFO', message: 'Authentication enabled' },
      { timestamp: '2025-09-07 18:20:20', level: 'INFO', message: 'Storage engine: WiredTiger' }
    ],
    nginx: [
      { timestamp: '2025-09-07 18:20:50', level: 'INFO', message: 'Nginx started successfully' },
      { timestamp: '2025-09-07 18:20:45', level: 'INFO', message: 'SSL certificates loaded' },
      { timestamp: '2025-09-07 18:20:40', level: 'INFO', message: 'Proxy configuration loaded' },
      { timestamp: '2025-09-07 18:20:35', level: 'INFO', message: 'Rate limiting enabled' },
      { timestamp: '2025-09-07 18:20:30', level: 'INFO', message: 'GZIP compression enabled' }
    ]
  });

  // Fetch real live data from backend APIs
  const fetchLiveData = useCallback(async () => {
    try {
      const token = localStorage.getItem('authToken');
      if (!token) {
        console.error('No authentication token found');
        return;
      }

      // Fetch system metrics
      const systemResponse = await fetch('/api/system/metrics', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (systemResponse.ok) {
        const systemData = await systemResponse.json();
        setSystemMetrics({
          totalCpu: systemData.cpu || 0,
          totalMemory: systemData.memory?.total || 1024,
          totalMemoryUsed: systemData.memory?.used || 0,
          diskUsage: systemData.disk?.usage || 0,
          networkDownload: systemData.network?.download || 0,
          networkUpload: systemData.network?.upload || 0
        });
      } else {
        console.error('System metrics request failed:', systemResponse.status, systemResponse.statusText);
        const errorData = await systemResponse.json().catch(() => ({}));
        console.error('Error details:', errorData);
      }

      // Fetch container stats
      const containerResponse = await fetch('/api/system/containers', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (containerResponse.ok) {
        const containerData = await containerResponse.json();
        // Convert array to object keyed by container name
        if (Array.isArray(containerData)) {
          const statsObject = {};
          containerData.forEach(container => {
            // Map container names to our IDs
            const name = container.name.toLowerCase();
            if (name.includes('backend')) {
              statsObject.backend = { status: 'running', cpu: container.cpu || 0, memory: container.memory || 'N/A', uptime: 'N/A' };
            } else if (name.includes('frontend')) {
              statsObject.frontend = { status: 'running', cpu: container.cpu || 0, memory: container.memory || 'N/A', uptime: 'N/A' };
            } else if (name.includes('db') || name.includes('mongo')) {
              statsObject.database = { status: 'running', cpu: container.cpu || 0, memory: container.memory || 'N/A', uptime: 'N/A' };
            } else if (name.includes('nginx') || name.includes('proxy')) {
              statsObject.nginx = { status: 'running', cpu: container.cpu || 0, memory: container.memory || 'N/A', uptime: 'N/A' };
            }
          });
          setContainerStats(prevStats => ({ ...prevStats, ...statsObject }));
        } else {
          setContainerStats(containerData);
        }
      } else {
        console.error('Container stats request failed:', containerResponse.status, containerResponse.statusText);
      }

      // Fetch logs
      const logsResponse = await fetch('/api/system/logs', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (logsResponse.ok) {
        const logsData = await logsResponse.json();
        setLogs(logsData);
      } else {
        console.error('Logs request failed:', logsResponse.status, logsResponse.statusText);
      }

      // Fetch database size
      const dbSizeResponse = await fetch('/api/system/db-size', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (dbSizeResponse.ok) {
        const dbSizeData = await dbSizeResponse.json();
        setDatabaseSize(dbSizeData.size);
      } else {
        console.error('Database size request failed:', dbSizeResponse.status, dbSizeResponse.statusText);
        setDatabaseSize(null); // Set to null on error
      }

      // Fetch system analytics data
      const systemAnalyticsResponse = await fetch('/api/system/system-analytics', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (systemAnalyticsResponse.ok) {
        const systemAnalyticsData = await systemAnalyticsResponse.json();
        setSystemAnalytics(systemAnalyticsData);
      } else {
        console.error('System analytics request failed:', systemAnalyticsResponse.status, systemAnalyticsResponse.statusText);
      }

      setLastUpdated(new Date());
    } catch (error) {
      console.error('Failed to fetch system data:', error);
      // Keep existing data on error
    }
  }, []);

  const handleRefresh = async () => {
    await fetchLiveData();
    return true;
  };

  // Tab visibility detection
  useEffect(() => {
    const handleVisibilityChange = () => {
      setIsTabVisible(!document.hidden);
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  // Auto-refresh functionality - only when tab is visible
  useEffect(() => {
    if (autoRefreshEnabled && refreshInterval > 0 && isTabVisible) {
      intervalRef.current = setInterval(() => {
        fetchLiveData();
      }, refreshInterval * 1000);
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [autoRefreshEnabled, refreshInterval, fetchLiveData, isTabVisible]);

  // Initial data fetch
  useEffect(() => {
    fetchLiveData();
  }, [fetchLiveData]);

  const toggleAutoRefresh = () => {
    const newValue = !autoRefreshEnabled;
    setAutoRefreshEnabled(newValue);
    localStorage.setItem('systemMonitor_autoRefresh', JSON.stringify(newValue));
  };

  const handleIntervalChange = (value) => {
    setRefreshInterval(value);
    setRefreshInputValue(value);
    localStorage.setItem('systemMonitor_refreshInterval', value.toString());
  };

  const handleInputChange = (e) => {
    const value = parseInt(e.target.value) || 1;
    setRefreshInputValue(value);
    handleIntervalChange(value);
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'running':
        return <FiCheckCircle className="status-icon running" />;
      case 'stopped':
        return <FiXCircle className="status-icon stopped" />;
      case 'paused':
        return <FiPause className="status-icon paused" />;
      case 'error':
        return <FiAlertCircle className="status-icon error" />;
      default:
        return <FiAlertCircle className="status-icon unknown" />;
    }
  };

  const getStatusClass = (status) => {
    return `container-status ${status}`;
  };

  const getLogLevelClass = (level) => {
    return `log-level ${level.toLowerCase()}`;
  };

  const containers = [
    { id: 'backend', name: 'Backend API', icon: FiServer, color: '#00f0ff' },
    { id: 'frontend', name: 'Frontend App', icon: FiGlobe, color: '#00ff88' },
    { id: 'database', name: 'MongoDB', icon: FiDatabase, color: '#ff6b6b' },
    { id: 'nginx', name: 'Nginx Proxy', icon: FiServer, color: '#ffd93d' }
  ];

  return (
    <div className="system-monitor">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <TabHeader 
          icon={FiMonitor} 
          title="System Monitor"
          subtitle="Real-time monitoring of system resources and container status"
        >
          <div className="refresh-controls-modern">
            <div className="auto-refresh-toggle">
              <button 
                className={`btn-auto-refresh-modern ${autoRefreshEnabled ? 'enabled' : 'disabled'}`}
                onClick={toggleAutoRefresh}
                title={autoRefreshEnabled ? 'Disable auto-refresh' : 'Enable auto-refresh'}
              >
                {autoRefreshEnabled ? <FiPauseCircle size={18} /> : <FiPlay size={18} />}
                <span>Auto-refresh {autoRefreshEnabled ? 'ON' : 'OFF'}</span>
              </button>
            </div>
            
            <div className="interval-controls">
              <label className="interval-label">Refresh Rate:</label>
              <NumberInput
                value={refreshInputValue}
                onChange={(value) => {
                  setRefreshInputValue(value);
                  setRefreshInterval(value);
                  localStorage.setItem('systemMonitor_refreshInterval', value.toString());
                }}
                min={1}
                max={300}
                label="seconds"
                labelPosition="right"
              />
            </div>
          </div>
          
          <div className="status-info">
            <div className="last-updated-modern">
              <span className="update-time">Last updated: {lastUpdated.toLocaleTimeString()}</span>
              {autoRefreshEnabled && isTabVisible && (
                <span className="next-refresh-modern">
                  Next update in {refreshInterval}s
                </span>
              )}
              {!isTabVisible && (
                <span className="paused-indicator">
                  Updates paused (tab not visible)
                </span>
              )}
            </div>
            
            <RefreshButton
              onRefresh={handleRefresh}
              size={18}
              showLabel={true}
              label="Refresh Now"
              title="Refresh system data"
            />
          </div>
        </TabHeader>
      </motion.div>

      {/* System Overview */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
        className="system-overview"
      >
        <h2>System Resources</h2>
        <div className="metrics-grid">
          <div className="metric-card">
            <div className="metric-header">
              <FiCpu className="metric-icon" />
              <span>CPU Usage</span>
            </div>
            <div className="metric-value">{systemMetrics.totalCpu}%</div>
            <div className="metric-bar">
              <div 
                className="metric-fill cpu" 
                style={{ width: `${systemMetrics.totalCpu}%` }}
              ></div>
            </div>
          </div>

          <div className="metric-card">
            <div className="metric-header">
              <FiActivity className="metric-icon" />
              <span>Memory</span>
            </div>
            <div className="metric-value">
              {systemMetrics.totalMemoryUsed}MB / {systemMetrics.totalMemory}MB
            </div>
            <div className="metric-bar">
              <div 
                className="metric-fill memory" 
                style={{ width: `${(systemMetrics.totalMemoryUsed / systemMetrics.totalMemory) * 100}%` }}
              ></div>
            </div>
          </div>

          <div className="metric-card">
            <div className="metric-header">
              <FiHardDrive className="metric-icon" />
              <span>Disk Usage</span>
            </div>
            <div className="metric-value">{systemMetrics.diskUsage}%</div>
            <div className="metric-bar">
              <div 
                className="metric-fill disk" 
                style={{ width: `${systemMetrics.diskUsage}%` }}
              ></div>
            </div>
          </div>

          <div className="metric-card network-card">
            <div className="metric-header">
              <FiActivity className="metric-icon" />
              <span>Network I/O</span>
            </div>
            <div className="network-metrics">
              <div className="network-section">
                <div className="network-item">
                  <span className="network-label">Download:</span>
                  <span className="network-value">{systemMetrics.networkDownload.toFixed(1)} MB/s</span>
                </div>
                <div className="network-item">
                  <span className="network-label">Upload:</span>
                  <span className="network-value">{systemMetrics.networkUpload.toFixed(1)} MB/s</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Database Size */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.15 }}
        className="database-analytics"
      >
        <h2>Database Information</h2>
        
        <div className="analytics-grid">
          <div className="metric-card">
            <div className="metric-header">
              <FiDatabase className="metric-icon" />
              <span>Database Size</span>
            </div>
            <div className="metric-value">{databaseSize !== null ? `${databaseSize} MB` : 'N/A'}</div>
            <div className="metric-description">
              Total size of all collections in the database
            </div>
          </div>
        </div>
      </motion.div>

      {/* Container Status */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
        className="container-status-section"
      >
        <h2>Container Status</h2>
        <div className="containers-grid">
          {containers.map((container, index) => {
            const stats = containerStats[container.id];
            const Icon = container.icon;
            
            // Safety check: ensure stats exists
            if (!stats) {
              return null;
            }
            
            return (
              <motion.div
                key={container.id}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.3, delay: index * 0.1 }}
                className="container-card"
              >
                <div className="container-header">
                  <div className="container-info">
                    <Icon 
                      className="container-icon" 
                      style={{ color: container.color }}
                    />
                    <div>
                      <h3>{container.name}</h3>
                      <div className={getStatusClass(stats.status)}>
                        {getStatusIcon(stats.status)}
                        <span>{stats.status.charAt(0).toUpperCase() + stats.status.slice(1)}</span>
                      </div>
                    </div>
                  </div>
                  <div className="container-uptime">
                    Uptime: {stats.uptime}
                  </div>
                </div>
                
                <div className="container-metrics">
                  <div className="container-metric">
                    <span className="metric-label">CPU</span>
                    <span className="metric-value">{stats.cpu}%</span>
                    <div className="mini-bar">
                      <div 
                        className="mini-fill" 
                        style={{ 
                          width: `${stats.cpu}%`,
                          backgroundColor: container.color 
                        }}
                      ></div>
                    </div>
                  </div>
                  
                  <div className="container-metric">
                    <span className="metric-label">Memory</span>
                    <span className="metric-value">{stats.memory}MB</span>
                    <div className="mini-bar">
                      <div 
                        className="mini-fill" 
                        style={{ 
                          width: `${(stats.memory / 1024) * 100}%`,
                          backgroundColor: container.color 
                        }}
                      ></div>
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </motion.div>

      {/* Container Logs */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.3 }}
        className="logs-section"
      >
        <h2>Recent Logs</h2>
        <div className="logs-grid">
          {containers.map((container, index) => (
            <motion.div
              key={container.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3, delay: index * 0.1 }}
              className="log-container"
            >
              <div className="log-header">
                <div className="log-title">
                  <FiTerminal className="log-icon" />
                  <span>{container.name} Logs</span>
                </div>
                <div className="log-count">
                  {logs[container.id]?.length || 0} entries
                </div>
              </div>
              
              <div className="log-content">
                {logs[container.id]?.map((log, logIndex) => (
                  <div className="log-entry" key={logIndex}>
                    <div className="log-info">
                      <div className="log-meta">
                        <span className="log-timestamp">{log.timestamp}</span>
                        <span className={`log-level ${log.level.toLowerCase()}`}>{log.level}</span>
                      </div>
                      <div className="log-message">{log.message}</div>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          ))}
        </div>
      </motion.div>
    </div>
  );
};

export default SystemMonitor;
