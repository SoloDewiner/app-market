import React, { useState, useEffect, useRef } from 'react';
import { Routes, Route, useLocation, useNavigate, Navigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../../context/AuthContext';
import ProtectedRoute from '../ProtectedRoute';
import { useAutoRefresh } from '../../hooks/useAutoRefresh';
import AdminRoute from './AdminRoute';
import Sidebar from './Sidebar';
import DashboardHeader from './DashboardHeader';
import AccountManagement from './AccountManagement/AccountManagement';
import DashboardOverview from './DashboardOverview/DashboardOverview';
import AdminManagement from './AdminManagement/AdminManagement';
import UserManagement from './UserManagement/UserManagement';
import Analytics from './Admin/Analytics';
import AdminDashboard from './AdminDashboard/AdminDashboard';
import SystemMonitor from './SystemMonitor/SystemMonitor';
import SystemSettings from './SystemSettings/SystemSettings';
import ProductManagement from './ProductManagement/ProductManagement';
import Payments from './Payments/Payments';
import Subscriptions from './Subscriptions/Subscriptions';
import Reports from './Reports/Reports';
import Support from './Support/Support';
import ParticlesBackground from '../Particles/ParticlesBackground';
import authStateManager from '../../utils/authStateManager';
import './Dashboard.css';
import './GlassmorphismOverrides.css';
import './GlobalResponsive.css';

const Dashboard = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  const { user, isAuthenticated, loading, validateCurrentToken, refreshUserData } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const hasValidatedOnMount = useRef(false);
  const previousPath = useRef(location.pathname);


  // Set active tab based on URL and handle initial redirect
  useEffect(() => {
    // Only run this logic if the user is authenticated
    if (isAuthenticated()) {
      const pathParts = location.pathname.split('/');
      const currentTab = pathParts[pathParts.length - 1];

      if (currentTab && currentTab !== 'dashboard') {
        // Set active tab if path is valid
        setActiveTab(currentTab);
        
        // Scroll to top when tab changes - immediate scroll reset
        // Reset window scroll
        window.scrollTo(0, 0);
        
        // Reset dashboard content container scroll
        const dashboardContent = document.querySelector('.dashboard-content');
        if (dashboardContent) {
          dashboardContent.scrollTop = 0;
        }
        
        // Reset dashboard-main scroll (in case it's the scrolling container)
        const dashboardMain = document.querySelector('.dashboard-main');
        if (dashboardMain) {
          dashboardMain.scrollTop = 0;
        }
        
        // Also reset any scrollable parent elements
        document.documentElement.scrollTop = 0;
        document.body.scrollTop = 0;
      } else if (location.pathname === '/dashboard' || location.pathname === '/dashboard/') {
        // If at /dashboard, redirect to /dashboard/overview
        navigate('overview', { replace: true });
        setActiveTab('overview');
      }
    }
  }, [location.pathname, navigate, isAuthenticated]);

  // Validate token on mount and tab switches
  useEffect(() => {
    const handleValidation = async () => {
      // Check auth state before validation
      const currentState = authStateManager.getState();
      if (currentState === 'expired' || currentState === 'unauthenticated') {
        console.log('User already expired or unauthenticated, skipping dashboard validation');
        return;
      }
      
      if (isAuthenticated() && validateCurrentToken) {
        // On initial mount
        if (!hasValidatedOnMount.current) {
          console.log('Dashboard mounted - triggering initial validation');
          hasValidatedOnMount.current = true;
          await validateCurrentToken(false);
        }
        // On tab/path changes (but not initial mount)
        else if (previousPath.current !== location.pathname) {
          console.log('Tab switched - triggering validation');
          await validateCurrentToken(false);
        }
        
        // Update previous path
        previousPath.current = location.pathname;
      }
    };

    handleValidation();
  }, [location.pathname, isAuthenticated, validateCurrentToken]);

  // Scrollbar visibility effect - show for 5 seconds after scroll
  useEffect(() => {
    const dashboardContent = document.querySelector('.dashboard-content');
    if (!dashboardContent) return;

    let scrollTimeout;
    
    const handleScroll = () => {
      dashboardContent.classList.add('scrolling');
      
      // Clear existing timeout
      if (scrollTimeout) {
        clearTimeout(scrollTimeout);
      }
      
      // Hide scrollbar after 5 seconds of no scrolling
      scrollTimeout = setTimeout(() => {
        dashboardContent.classList.remove('scrolling');
      }, 5000);
    };

    dashboardContent.addEventListener('scroll', handleScroll);
    
    return () => {
      dashboardContent.removeEventListener('scroll', handleScroll);
      if (scrollTimeout) {
        clearTimeout(scrollTimeout);
      }
    };
  }, []);

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    navigate(tab);
  };

  // Always render the main structure and overlay a loading spinner if needed
  // This prevents the component from unmounting during state changes


  return (
    <div className="dashboard landing-page">
      <ParticlesBackground />
      <Sidebar 
        isOpen={sidebarOpen} 
        activeTab={activeTab}
        onTabChange={handleTabChange}
        onToggle={toggleSidebar}
        onClose={() => setSidebarOpen(false)}
      />
      
      <div className={`dashboard-main ${sidebarOpen ? 'sidebar-open' : 'sidebar-closed'}`}>
        <DashboardHeader 
          user={user}
          sidebarOpen={sidebarOpen}
          onToggleSidebar={toggleSidebar}
        />
        
        <div className="dashboard-content">
          <AnimatePresence mode="wait">
            <Routes>
              <Route 
                path="overview" 
                element={
                  <motion.div
                    key="overview"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ duration: 0.3 }}
                  >
                    <DashboardOverview />
                  </motion.div>
                } 
              />
              <Route 
                path="/overview" 
                element={
                  <motion.div
                    key="overview"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ duration: 0.3 }}
                  >
                    <DashboardOverview />
                  </motion.div>
                } 
              />
              <Route 
                path="/account" 
                element={
                  <motion.div
                    key="account"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ duration: 0.3 }}
                  >
                    <AccountManagement />
                  </motion.div>
                } 
              />
              <Route 
                path="/payments" 
                element={
                  <motion.div
                    key="payments"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ duration: 0.3 }}
                  >
                    <Payments />
                  </motion.div>
                } 
              />
              <Route 
                path="/subscriptions" 
                element={
                  <motion.div
                    key="subscriptions"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ duration: 0.3 }}
                  >
                    <Subscriptions />
                  </motion.div>
                } 
              />
              <Route 
                path="/admin-management" 
                element={
                  <motion.div
                    key="admin-management"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ duration: 0.3 }}
                  >
                    <AdminRoute>
                      <AdminManagement />
                    </AdminRoute>
                  </motion.div>
                } 
              />
              <Route 
                path="/system-monitor" 
                element={
                  <motion.div
                    key="system-monitor"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ duration: 0.3 }}
                  >
                    <SystemMonitor />
                  </motion.div>
                } 
              />
              <Route 
                path="/system-settings" 
                element={
                  <motion.div
                    key="system-settings"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ duration: 0.3 }}
                  >
                    <SystemSettings />
                  </motion.div>
                } 
              />
              
              {/* Admin Panel Routes */}
              <Route 
                path="/admin-dashboard" 
                element={
                  <motion.div
                    key="admin-dashboard"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ duration: 0.3 }}
                  >
                    <AdminRoute>
                      <AdminDashboard />
                    </AdminRoute>
                  </motion.div>
                } 
              />
              <Route 
                path="/user-management" 
                element={
                  <motion.div
                    key="user-management"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ duration: 0.3 }}
                  >
                    <AdminRoute>
                      <UserManagement />
                    </AdminRoute>
                  </motion.div>
                } 
              />
              <Route 
                path="/reports" 
                element={
                  <motion.div
                    key="reports"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ duration: 0.3 }}
                  >
                    <AdminRoute>
                      <Reports />
                    </AdminRoute>
                  </motion.div>
                } 
              />
              <Route 
                path="/analytics" 
                element={
                  <motion.div
                    key="analytics"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ duration: 0.3 }}
                  >
                    <AdminRoute>
                      <Analytics />
                    </AdminRoute>
                  </motion.div>
                } 
              />
              <Route 
                path="/product-management/*" 
                element={
                  <motion.div
                    key="product-management"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ duration: 0.3 }}
                  >
                    <AdminRoute>
                      <ProductManagement />
                    </AdminRoute>
                  </motion.div>
                } 
              />
              <Route 
                path="/support" 
                element={
                  <motion.div
                    key="support"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ duration: 0.3 }}
                  >
                    <Support />
                  </motion.div>
                } 
              />
              <Route 
                path="/support/:ticketId" 
                element={
                  <motion.div
                    key="support-ticket"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ duration: 0.3 }}
                  >
                    <Support />
                  </motion.div>
                } 
              />
              {/* Catch-all route for invalid dashboard paths - redirect to overview */}
              <Route path="*" element={<Navigate to="/dashboard/overview" replace />} />
            </Routes>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
