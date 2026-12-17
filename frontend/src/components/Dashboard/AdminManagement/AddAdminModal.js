import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FiX, FiMail, FiSearch } from 'react-icons/fi';
import { useAuth } from '../../../context/AuthContext';
import './Modal.css';

const AddAdminModal = ({ onClose, onSubmit }) => {
  const [email, setEmail] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const { token } = useAuth();

  // Search for users as user types
  useEffect(() => {
    const searchUsers = async () => {
      if (email.length < 1) {
        setSearchResults([]);
        setShowDropdown(false);
        return;
      }

      setSearching(true);
      try {
        const response = await fetch(`/api/auth/users/search?q=${encodeURIComponent(email)}`, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });

        if (response.ok) {
          const data = await response.json();
          setSearchResults(data.users || []);
          setShowDropdown(true);
        }
      } catch (err) {
        console.error('Error searching users:', err);
      } finally {
        setSearching(false);
      }
    };

    const timeoutId = setTimeout(searchUsers, 300); // Debounce search
    return () => clearTimeout(timeoutId);
  }, [email, token]);

  const handleEmailChange = (e) => {
    const value = e.target.value;
    setEmail(value);
    if (error) setError('');
  };

  const handleUserSelect = (selectedUser) => {
    setEmail(selectedUser.email);
    setShowDropdown(false);
    setSearchResults([]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!email) {
      setError('Email is required');
      return;
    }

    setLoading(true);
    setError('');

    const result = await onSubmit({ email });
    
    if (!result.success) {
      setError(result.error);
      setLoading(false);
    }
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
          <h2>Promote User to Administrator</h2>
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
            <label htmlFor="email">Search User Email *</label>
            <div className="input-container search-container">
              <FiSearch className="input-icon" />
              <input
                type="email"
                id="email"
                value={email}
                onChange={handleEmailChange}
                placeholder="Type to search existing users..."
                required
                disabled={loading}
                autoComplete="off"
                autoFocus
              />
              {searching && (
                <div className="search-spinner">
                  <div className="loading-spinner small"></div>
                </div>
              )}
              
              <AnimatePresence>
                {showDropdown && searchResults.length > 0 && (
                  <motion.div
                    className="search-dropdown"
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                  >
                    {searchResults.map((user) => (
                      <div
                        key={user._id}
                        className="search-result-item"
                        onClick={() => handleUserSelect(user)}
                      >
                        <div className="user-email">{user.email}</div>
                        {user.displayName && (
                          <div className="user-name">{user.displayName}</div>
                        )}
                        <div className="user-date">
                          Joined: {new Date(user.createdAt).toLocaleDateString()}
                        </div>
                      </div>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            <p className="form-help-text">
              Only existing users can be promoted to administrators. Start typing an email to search.
            </p>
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
                  Promoting...
                </>
              ) : (
                'Promote to Admin'
              )}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
};

export default AddAdminModal;
