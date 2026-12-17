import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { FiX, FiUser, FiMail } from 'react-icons/fi';
import './Modal.css';

const EditAdminModal = ({ admin, onClose, onSubmit }) => {
  const [formData, setFormData] = useState({
    email: admin.email || '',
    displayName: admin.displayName || ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    // Clear error when user starts typing
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.email) {
      setError('Email is required');
      return;
    }

    // Check if anything changed (only check displayName since email is not editable)
    if (formData.displayName === (admin.displayName || '')) {
      setError('No changes detected');
      return;
    }

    setLoading(true);
    setError('');

    const result = await onSubmit(formData);
    
    if (!result.success) {
      setError(result.error);
      setLoading(false);
    }
    // If successful, the modal will be closed by the parent component
  };

  return (
    <motion.div
      className="modal-overlay"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        className="modal-content"
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, y: 20 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2>Edit Administrator</h2>
          <button className="modal-close" onClick={onClose}>
            <FiX size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-form">
          {error && (
            <motion.div
              className="form-error"
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
            >
              {error}
            </motion.div>
          )}

          <div className="form-group">
            <label htmlFor="email">Email Address *</label>
            <div className="input-container">
              <FiMail className="input-icon" />
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="admin@example.com"
                required
                disabled={true}
                style={{ opacity: 0.6, cursor: 'not-allowed' }}
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="displayName">Display Name</label>
            <div className="input-container">
              <FiUser className="input-icon" />
              <input
                type="text"
                id="displayName"
                name="displayName"
                value={formData.displayName}
                onChange={handleChange}
                placeholder="John Doe (optional)"
                disabled={loading}
              />
            </div>
          </div>

          <div className="admin-info-display">
            <div className="info-item">
              <span className="info-label">Status:</span>
              <span className={`status-badge ${admin.isActive ? 'active' : 'inactive'}`}>
                {admin.isActive ? 'Active' : 'Inactive'}
              </span>
            </div>
            <div className="info-item">
              <span className="info-label">Created:</span>
              <span className="info-value">
                {new Date(admin.createdAt).toLocaleDateString()}
              </span>
            </div>
            {admin.lastLogin && (
              <div className="info-item">
                <span className="info-label">Last Login:</span>
                <span className="info-value">
                  {new Date(admin.lastLogin).toLocaleDateString()}
                </span>
              </div>
            )}
          </div>

          <div className="modal-actions">
            <button
              type="button"
              className="btn-secondary"
              onClick={onClose}
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-primary"
              disabled={loading}
            >
              {loading ? (
                <>
                  <div className="loading-spinner small"></div>
                  Updating...
                </>
              ) : (
                'Update Admin'
              )}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
};

export default EditAdminModal;
