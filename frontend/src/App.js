import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';
import LandingPage from './components/LandingPage/LandingPage';
import ProductsShowcase from './components/ProductsShowcase/ProductsShowcase';
import ProductDetailsPage from './components/ProductDetailsPage/ProductDetailsPage';
import NotificationContainer from './components/Notification/NotificationContainer';
import SessionExpiration from './components/SessionExpiration/SessionExpiration';
import AuthInitializer from './components/AuthInitializer';
import ProtectedRoute from './components/ProtectedRoute/ProtectedRoute';
import AuthModal from './components/Auth/AuthModal';
import authStateManager from './utils/authStateManager';
import './App.css';
import './styles/glassmorphism.css';

// Lazy load dashboard components
const Dashboard = React.lazy(() => import('./components/Dashboard/Dashboard'));

const AppContentWithSessionExpiration = () => {
  const { showSessionExpiration, handleSessionExpirationRedirect } = useAuth();
  
  console.log('AppContentWithSessionExpiration render, showSessionExpiration:', showSessionExpiration);
  
  // Determine if this is a logout scenario
  const [isLogout, setIsLogout] = useState(false);
  
  useEffect(() => {
    // Update isLogout state when showSessionExpiration changes
    setIsLogout(showSessionExpiration && !localStorage.getItem('authToken'));
  }, [showSessionExpiration]);
  
  return (
    <>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/products" element={<ProductsShowcase />} />
        <Route path="/product/:username" element={<ProductDetailsPage />} />
        <Route path="/signin" element={<LandingPage />} />
        <Route path="/signup" element={<LandingPage />} />
        <Route path="/dashboard/*" element={
          <ProtectedRoute>
            <React.Suspense fallback={<div>Loading...</div>}>
              <Dashboard />
            </React.Suspense>
          </ProtectedRoute>
        } />
        <Route path="/signout" element={<LandingPage />} />
        {/* Catch-all route - redirect to landing page for invalid routes */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <NotificationContainer />
      {showSessionExpiration && (
        <SessionExpiration onRedirect={handleSessionExpirationRedirect} isLogout={isLogout} />
      )}
    </>
  );
};

const AppWithProviders = () => {
  return (
    <AuthProvider>
      <AppContentWithSessionExpiration />
    </AuthProvider>
  );
};

function App() {
  return (
    <Router>
      <NotificationProvider>
        <AppWithProviders />
      </NotificationProvider>
    </Router>
  );
}

export default App;
