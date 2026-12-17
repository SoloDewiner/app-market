import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { 
  FiX, FiUser, FiMail, FiCalendar, FiShield, 
  FiMessageSquare, FiCreditCard, FiPackage, FiExternalLink
} from 'react-icons/fi';
import { useAuth } from '../../../context/AuthContext';
import './UserInfoModal.css';

const UserInfoModal = ({ isOpen, onClose, userId, initialUserData }) => {
  const { token, user: currentUser } = useAuth();
  const navigate = useNavigate();
  const [userData, setUserData] = useState(initialUserData || null);
  const [loading, setLoading] = useState(!initialUserData);

  const isAdmin = currentUser?.roles?.includes('admin') || currentUser?.roles?.includes('owner');

  useEffect(() => {
    if (isOpen && userId && !initialUserData) {
      fetchUserData();
    } else if (initialUserData) {
      setUserData(initialUserData);
    }
  }, [isOpen, userId, initialUserData]);

  const fetchUserData = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/auth/users/${userId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setUserData(data.user);
      }
    } catch (error) {
      console.error('Error fetching user:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (date) => {
    if (!date) return 'N/A';
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric', month: 'short', day: 'numeric'
    });
  };

  const handleAction = (action) => {
    onClose();
    switch (action) {
      case 'tickets':
        navigate(`/dashboard/support?user=${userId}`);
        break;
      case 'payments':
        navigate(`/dashboard/payments?user=${userId}`);
        break;
      case 'subscriptions':
        navigate(`/dashboard/subscriptions?user=${userId}`);
        break;
      case 'manage':
        navigate(`/dashboard/user-management?user=${userId}`);
        break;
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        className="user-info-modal-overlay"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
      >
        <motion.div
          className="user-info-modal"
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          onClick={(e) => e.stopPropagation()}
        >
          <button className="btn-close" onClick={onClose}><FiX size={20} /></button>

          {loading ? (
            <div className="modal-loading">
              <div className="loading-spinner"></div>
              <span>Loading user info...</span>
            </div>
          ) : userData ? (
            <>
              <div className="user-header">
                <div className="user-avatar">
                  {userData.selectedIconUrl ? (
                    <img src={userData.selectedIconUrl} alt="Avatar" />
                  ) : (
                    <FiUser size={32} />
                  )}
                </div>
                <div className="user-basic-info">
                  <h3>{userData.displayName || 'No Display Name'}</h3>
                  <span className="user-email">{userData.email}</span>
                  <div className="user-badges">
                    {userData.roles?.map(role => (
                      <span key={role} className={`badge badge-${role}`}>
                        {role === 'owner' && <FiShield size={12} />}
                        {role}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="user-details">
                <div className="detail-row">
                  <FiCalendar size={14} />
                  <span>Joined {formatDate(userData.createdAt)}</span>
                </div>
                <div className="detail-row">
                  <FiMail size={14} />
                  <span>{userData.emailVerified ? 'Email Verified' : 'Email Not Verified'}</span>
                </div>
              </div>

              {isAdmin && (
                <div className="user-actions">
                  <button onClick={() => handleAction('tickets')}>
                    <FiMessageSquare size={16} />
                    <span>View Tickets</span>
                    <FiExternalLink size={12} />
                  </button>
                  <button onClick={() => handleAction('payments')}>
                    <FiCreditCard size={16} />
                    <span>View Payments</span>
                    <FiExternalLink size={12} />
                  </button>
                  <button onClick={() => handleAction('subscriptions')}>
                    <FiPackage size={16} />
                    <span>View Subscriptions</span>
                    <FiExternalLink size={12} />
                  </button>
                  <button onClick={() => handleAction('manage')} className="primary">
                    <FiUser size={16} />
                    <span>Manage User</span>
                    <FiExternalLink size={12} />
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="modal-error">User not found</div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default UserInfoModal;
