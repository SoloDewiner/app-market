import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FiX, FiSend, FiUser, FiAlertCircle, FiSearch, FiLoader, FiFileText, FiPackage, FiChevronDown, FiChevronUp, FiPlus, FiAlertTriangle } from 'react-icons/fi';
import { useAuth } from '../../../context/AuthContext';
import SearchableSelectModal from '../../common/SearchableSelectModal/SearchableSelectModal';
import './CreateTicketModal.css';

const CATEGORIES = [
  { value: 'technical', label: 'Technical Support' },
  { value: 'financial', label: 'Financial / Billing' },
  { value: 'services', label: 'Services' },
  { value: 'administration', label: 'Administration' },
  { value: 'other', label: 'Other' }
];

const CreateTicketModal = ({ onClose, onCreated, isAdmin, settings }) => {
  const { token, user } = useAuth();
  const isOwner = user?.roles?.includes('owner');
  
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [priority, setPriority] = useState('normal');
  const [category, setCategory] = useState('other');
  const [selectedUsers, setSelectedUsers] = useState([]); // Support multiple users
  const [userSearch, setUserSearch] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [searchingUsers, setSearchingUsers] = useState(false);
  const [showSearchResults, setShowSearchResults] = useState(false);
  const searchTimeoutRef = useRef(null);
  const searchContainerRef = useRef(null);
  
  // Invoice/Subscription tagging
  // Available for: regular users always, admins when creating ticket for themselves (no users selected)
  const [showTagging, setShowTagging] = useState(false);
  const [invoices, setInvoices] = useState([]);
  const [subscriptions, setSubscriptions] = useState([]);
  const [selectedInvoices, setSelectedInvoices] = useState([]); // Support multiple invoices
  const [selectedSubscriptions, setSelectedSubscriptions] = useState([]); // Support multiple subscriptions
  const [loadingTagData, setLoadingTagData] = useState(false);
  
  // Modal states for SearchableSelectModal
  const [showUserSelectModal, setShowUserSelectModal] = useState(false);
  const [showInvoiceSelectModal, setShowInvoiceSelectModal] = useState(false);
  const [showSubscriptionSelectModal, setShowSubscriptionSelectModal] = useState(false);
  
  // Urgent ticket confirmation state
  const [showUrgentConfirm, setShowUrgentConfirm] = useState(false);
  const [holdProgress, setHoldProgress] = useState(0);
  const [isHolding, setIsHolding] = useState(false);
  const holdTimerRef = useRef(null);
  const holdStartRef = useRef(null);
  const HOLD_DURATION = 3000; // 3 seconds

  const maxSubjectLength = settings?.maxSubjectLength || 200;
  const maxMessageLength = settings?.maxMessageLength || 2000;
  
  // Determine if tagging should be available
  // Regular users: always can tag
  // Admins: can tag when creating ticket for themselves (no users selected)
  // Owner: cannot create tickets for themselves, so no tagging when no users selected
  const canShowTagging = !isAdmin || (isAdmin && !isOwner && selectedUsers.length === 0);

  // Handle click outside search results
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target)) {
        setShowSearchResults(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Fetch invoices and subscriptions for tagging
  // Works for regular users and admins creating tickets for themselves
  const fetchTaggingData = useCallback(async () => {
    if (!canShowTagging) return;
    
    try {
      setLoadingTagData(true);
      
      // Fetch subscriptions
      const subsResponse = await fetch('/api/subscriptions/list?limit=20', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      if (subsResponse.ok) {
        const subsData = await subsResponse.json();
        setSubscriptions(subsData.subscriptions || []);
      }
      
      // Fetch recent payments/invoices
      const paymentsResponse = await fetch('/api/payments/history?limit=50', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      if (paymentsResponse.ok) {
        const paymentsData = await paymentsResponse.json();
        // Filter to only show completed payments that can be referenced
        const allPayments = paymentsData.payments || [];
        setInvoices(allPayments);
      }
    } catch (err) {
      console.error('Error fetching tagging data:', err);
    } finally {
      setLoadingTagData(false);
    }
  }, [token, canShowTagging]);

  // Fetch tagging data when tagging section is expanded
  useEffect(() => {
    if (showTagging && canShowTagging && invoices.length === 0 && subscriptions.length === 0) {
      fetchTaggingData();
    }
  }, [showTagging, canShowTagging, invoices.length, subscriptions.length, fetchTaggingData]);
  
  // Clear tagging when admin selects users (tagging is for self-tickets only)
  useEffect(() => {
    if (isAdmin && selectedUsers.length > 0) {
      setSelectedInvoices([]);
      setSelectedSubscriptions([]);
      setShowTagging(false);
    }
  }, [isAdmin, selectedUsers.length]);

  // Search users with debounce
  const searchUsers = useCallback(async (query) => {
    if (!query || query.length < 2) {
      setSearchResults([]);
      setShowSearchResults(false);
      return;
    }

    try {
      setSearchingUsers(true);
      const response = await fetch(`/api/support/users/search?q=${encodeURIComponent(query)}&limit=10`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      if (response.ok) {
        const data = await response.json();
        setSearchResults(data.users || []);
        setShowSearchResults(true);
      }
    } catch (err) {
      console.error('Error searching users:', err);
    } finally {
      setSearchingUsers(false);
    }
  }, [token]);

  // Handle user search input
  const handleUserSearchChange = (e) => {
    const value = e.target.value;
    setUserSearch(value);
    
    // Clear previous timeout
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }
    
    // Debounce search
    searchTimeoutRef.current = setTimeout(() => {
      searchUsers(value);
    }, 300);
  };

  // Select user from search results
  const handleSelectUser = (user) => {
    // Check if user is already selected
    if (selectedUsers.some(u => u._id === user._id)) {
      return;
    }
    setSelectedUsers(prev => [...prev, user]);
    setUserSearch('');
    setSearchResults([]);
    // Keep search results visible for more selections
  };

  // Remove a selected user
  const handleRemoveUser = (userId) => {
    setSelectedUsers(prev => prev.filter(u => u._id !== userId));
  };

  // Clear all selected users
  const handleClearAllUsers = () => {
    setSelectedUsers([]);
  };

  // Hold-to-confirm handlers for urgent tickets
  const handleHoldStart = useCallback(() => {
    setIsHolding(true);
    holdStartRef.current = Date.now();
    
    const updateProgress = () => {
      const elapsed = Date.now() - holdStartRef.current;
      const progress = Math.min((elapsed / HOLD_DURATION) * 100, 100);
      setHoldProgress(progress);
      
      if (progress >= 100) {
        // Hold complete - submit the ticket
        setIsHolding(false);
        setShowUrgentConfirm(false);
        setHoldProgress(0);
        submitTicket();
      } else {
        holdTimerRef.current = requestAnimationFrame(updateProgress);
      }
    };
    
    holdTimerRef.current = requestAnimationFrame(updateProgress);
  }, []);

  const handleHoldEnd = useCallback(() => {
    if (holdTimerRef.current) {
      cancelAnimationFrame(holdTimerRef.current);
    }
    setIsHolding(false);
    setHoldProgress(0);
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (holdTimerRef.current) {
        cancelAnimationFrame(holdTimerRef.current);
      }
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!subject.trim() || !message.trim()) {
      setError('Please fill in all required fields');
      return;
    }

    if (subject.length > maxSubjectLength) {
      setError(`Subject exceeds maximum length of ${maxSubjectLength} characters`);
      return;
    }

    if (message.length > maxMessageLength) {
      setError(`Message exceeds maximum length of ${maxMessageLength} characters`);
      return;
    }
    
    // Owner must select at least one user - cannot create tickets for themselves
    if (isOwner && selectedUsers.length === 0) {
      setError('As the owner, you must select at least one user to create a ticket for');
      return;
    }

    // Show urgent confirmation popup if priority is urgent
    if (priority === 'urgent') {
      setShowUrgentConfirm(true);
      return;
    }

    // Otherwise, submit directly
    submitTicket();
  };

  const submitTicket = async () => {
    try {
      setLoading(true);
      setError(null);

      const body = {
        subject: subject.trim(),
        message: message.trim(),
        priority,
        category
      };

      // For admin/owner creating tickets for users - send all selected user IDs
      // Backend will create separate tickets for each user
      if (isAdmin && selectedUsers.length > 0) {
        body.userIds = selectedUsers.map(u => u._id);
      }

      // Add tagged invoices/subscriptions (support multiple)
      // For regular users: always available
      // For admins creating ticket for themselves (no users selected): available
      if (canShowTagging) {
        if (selectedInvoices.length > 0) {
          body.taggedInvoiceIds = selectedInvoices.map(inv => inv._id);
          body.taggedInvoiceNumbers = selectedInvoices.map(inv => inv.orderNumber || inv.transactionId);
          // Keep backward compatibility with single invoice
          body.taggedInvoiceId = selectedInvoices[0]._id;
          body.taggedInvoiceNumber = selectedInvoices[0].orderNumber || selectedInvoices[0].transactionId;
        }
        if (selectedSubscriptions.length > 0) {
          body.taggedSubscriptionIds = selectedSubscriptions.map(sub => sub._id);
          body.taggedProductNames = selectedSubscriptions.map(sub => sub.productId?.name || 'Unknown Product');
          // Keep backward compatibility with single subscription
          body.taggedSubscriptionId = selectedSubscriptions[0]._id;
          body.taggedProductName = selectedSubscriptions[0].productId?.name || 'Unknown Product';
        }
      }

      const response = await fetch('/api/support/tickets', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(body)
      });

      if (response.ok) {
        const data = await response.json();
        // Handle multiple tickets created
        const ticketCount = data.tickets?.length || 1;
        if (ticketCount > 1) {
          // Multiple tickets created - pass first one for navigation
          onCreated(data.ticket, { count: ticketCount, tickets: data.tickets });
        } else {
          onCreated(data.ticket);
        }
      } else {
        const errorData = await response.json();
        setError(errorData.error || 'Failed to create ticket');
      }
    } catch (err) {
      setError('Failed to connect to server');
      console.error('Error creating ticket:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div 
      className="create-ticket-overlay"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div 
        className="create-ticket-modal"
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, y: 20 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2>Create New Ticket</h2>
          <button className="btn-close-modal" onClick={onClose}>
            <FiX size={20} />
          </button>
        </div>

        {error && (
          <div className="modal-error">
            <FiAlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {/* Admin: Search User */}
          {isAdmin && (
            <div className="form-group user-selection-group">
              <label>
                <FiUser size={14} />
                Create for User (optional)
              </label>
              
              {/* Selected Users Display */}
              <div className="selected-users-container">
                {selectedUsers.length > 0 ? (
                  <div className="selected-users-list">
                    {selectedUsers.map((user) => (
                      <div key={user._id} className="selected-user-chip">
                        <span className="chip-name">{user.displayName || user.email}</span>
                        <button 
                          type="button" 
                          className="btn-remove-chip" 
                          onClick={() => handleRemoveUser(user._id)}
                        >
                          <FiX size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <span className="no-users-text">No users selected (ticket will be for yourself)</span>
                )}
                
                <button
                  type="button"
                  className="btn-select-users"
                  onClick={() => setShowUserSelectModal(true)}
                >
                  <FiPlus size={14} />
                  {selectedUsers.length > 0 ? 'Add More Users' : 'Select Users'}
                </button>
              </div>
            </div>
          )}

          {/* Category */}
          <div className="form-group">
            <label>Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {CATEGORIES.map((cat) => (
                <option key={cat.value} value={cat.value}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>

          {/* Invoice/Subscription Tagging */}
          {/* Available for: regular users, admins creating ticket for themselves */}
          {canShowTagging && (
            <div className="form-group tagging-section">
              <button 
                type="button" 
                className="tagging-toggle"
                onClick={() => setShowTagging(!showTagging)}
              >
                <span className="tagging-toggle-label">
                  <FiFileText size={14} />
                  Tag Invoice or Subscription (optional)
                </span>
                {showTagging ? <FiChevronUp size={16} /> : <FiChevronDown size={16} />}
              </button>
              
              {showTagging && (
                <div className="tagging-content">
                  {loadingTagData ? (
                    <div className="tagging-loading">
                      <FiLoader size={16} className="spinner" />
                      <span>Loading your invoices and subscriptions...</span>
                    </div>
                  ) : (
                    <>
                      {/* Invoices */}
                      <div className="tagging-group">
                        <label>
                          <FiFileText size={14} />
                          Invoice / Payment
                        </label>
                        <div className="tagging-selection">
                          {selectedInvoices.length > 0 ? (
                            <div className="selected-tags-list">
                              {selectedInvoices.map((inv) => (
                                <div key={inv._id} className="selected-tag-item">
                                  <span className="tag-info">
                                    {inv.orderNumber || inv.transactionId} - ${inv.totalAmount?.toFixed(2) || '0.00'}
                                  </span>
                                  <button 
                                    type="button" 
                                    className="btn-remove-tag"
                                    onClick={() => setSelectedInvoices(prev => prev.filter(i => i._id !== inv._id))}
                                  >
                                    <FiX size={12} />
                                  </button>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <span className="no-tag-text">No invoices selected</span>
                          )}
                          <button
                            type="button"
                            className="btn-select-tag"
                            onClick={() => setShowInvoiceSelectModal(true)}
                            disabled={invoices.length === 0}
                          >
                            <FiPlus size={14} />
                            {selectedInvoices.length > 0 ? 'Add More' : 'Select Invoices'}
                          </button>
                        </div>
                        {invoices.length === 0 && (
                          <span className="tagging-hint">No invoices found</span>
                        )}
                      </div>
                      
                      {/* Subscriptions */}
                      <div className="tagging-group">
                        <label>
                          <FiPackage size={14} />
                          Subscription
                        </label>
                        <div className="tagging-selection">
                          {selectedSubscriptions.length > 0 ? (
                            <div className="selected-tags-list">
                              {selectedSubscriptions.map((sub) => (
                                <div key={sub._id} className="selected-tag-item">
                                  <span className="tag-info">
                                    {sub.productId?.name || 'Unknown'} - {sub.planId?.name || 'Unknown Plan'}
                                  </span>
                                  <button 
                                    type="button" 
                                    className="btn-remove-tag"
                                    onClick={() => setSelectedSubscriptions(prev => prev.filter(s => s._id !== sub._id))}
                                  >
                                    <FiX size={12} />
                                  </button>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <span className="no-tag-text">No subscriptions selected</span>
                          )}
                          <button
                            type="button"
                            className="btn-select-tag"
                            onClick={() => setShowSubscriptionSelectModal(true)}
                            disabled={subscriptions.length === 0}
                          >
                            <FiPlus size={14} />
                            {selectedSubscriptions.length > 0 ? 'Add More' : 'Select Subscriptions'}
                          </button>
                        </div>
                        {subscriptions.length === 0 && (
                          <span className="tagging-hint">No subscriptions found</span>
                        )}
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Subject */}
          <div className="form-group">
            <label>Subject *</label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Brief description of your issue"
              maxLength={maxSubjectLength}
              required
            />
            <span className={`char-count ${subject.length > maxSubjectLength ? 'over' : ''}`}>
              {subject.length}/{maxSubjectLength}
            </span>
          </div>

          {/* Priority (Admin only) */}
          {isAdmin && (
            <div className="form-group">
              <label>Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
              >
                <option value="low">Low</option>
                <option value="normal">Normal</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
          )}

          {/* Message */}
          <div className="form-group">
            <label>Message *</label>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Describe your issue in detail..."
              rows={6}
              maxLength={maxMessageLength}
              required
            />
            <span className={`char-count ${message.length > maxMessageLength ? 'over' : ''}`}>
              {message.length}/{maxMessageLength}
            </span>
          </div>

          {/* Actions */}
          <div className="modal-actions">
            <button 
              type="button" 
              className="btn-cancel"
              onClick={onClose}
              disabled={loading}
            >
              Cancel
            </button>
            <button 
              type="submit" 
              className="btn-submit"
              disabled={loading || !subject.trim() || !message.trim()}
            >
              {loading ? (
                <span className="loading-text">Creating...</span>
              ) : (
                <>
                  <FiSend size={16} />
                  <span>Create Ticket</span>
                </>
              )}
            </button>
          </div>
        </form>
      </motion.div>

      {/* User Selection Modal */}
      {isAdmin && (
        <SearchableSelectModal
          isOpen={showUserSelectModal}
          onClose={() => setShowUserSelectModal(false)}
          onSelect={(users) => {
            // Replace selected users with the new selection from modal
            setSelectedUsers(users);
          }}
          title="Select Users"
          subtitle="Search and select users to create tickets for"
          searchEndpoint="/api/auth/users/search-all"
          searchParamName="q"
          token={token}
          multiple={true}
          selectedItems={selectedUsers}
          minSearchLength={2}
          debounceMs={500}
          itemType="user"
          filterSelected={false}
          getItemId={(user) => user._id}
          getItemLabel={(user) => user.displayName || user.email}
          renderItem={(user, isSelected) => (
            <div className={`user-select-item ${isSelected ? 'selected' : ''}`}>
              <span className="user-name">{user.displayName || user.email}</span>
              {user.displayName && <span className="user-email">{user.email}</span>}
            </div>
          )}
          renderSelectedItem={(user) => (
            <span>{user.displayName || user.email}</span>
          )}
        />
      )}

      {/* Invoice Selection Modal */}
      {canShowTagging && (
        <SearchableSelectModal
          isOpen={showInvoiceSelectModal}
          onClose={() => setShowInvoiceSelectModal(false)}
          onSelect={(invoices) => {
            // Replace selected invoices with the new selection from modal
            setSelectedInvoices(invoices);
          }}
          title="Select Invoices"
          subtitle="Choose invoices to tag with this ticket"
          initialItems={invoices}
          token={token}
          multiple={true}
          selectedItems={selectedInvoices}
          filterSelected={false}
          itemType="invoice"
          getItemId={(inv) => inv._id}
          getItemLabel={(inv) => `${inv.orderNumber || inv.transactionId || 'Invoice'} - $${inv.totalAmount?.toFixed(2) || inv.amount?.toFixed(2) || '0.00'}`}
          renderItem={(inv, isSelected) => (
            <div className={`invoice-select-item ${isSelected ? 'selected' : ''}`}>
              <span className="invoice-number">{inv.orderNumber || inv.transactionId}</span>
              <span className="invoice-amount">${inv.totalAmount?.toFixed(2) || inv.amount?.toFixed(2) || '0.00'}</span>
              <span className="invoice-date">{new Date(inv.createdAt).toLocaleDateString()}</span>
              <span className={`invoice-status status-${inv.status}`}>{inv.status}</span>
            </div>
          )}
          renderSelectedItem={(inv) => (
            <span>{inv.orderNumber || inv.transactionId}</span>
          )}
        />
      )}

      {/* Subscription Selection Modal */}
      {canShowTagging && (
        <SearchableSelectModal
          isOpen={showSubscriptionSelectModal}
          onClose={() => setShowSubscriptionSelectModal(false)}
          onSelect={(subs) => {
            // Replace selected subscriptions with the new selection from modal
            setSelectedSubscriptions(subs);
          }}
          title="Select Subscriptions"
          subtitle="Choose subscriptions to tag with this ticket"
          initialItems={subscriptions}
          token={token}
          multiple={true}
          selectedItems={selectedSubscriptions}
          filterSelected={false}
          itemType="subscription"
          getItemId={(sub) => sub._id}
          getItemLabel={(sub) => sub.productId?.name || 'Subscription'}
          renderItem={(sub, isSelected) => (
            <div className={`subscription-select-item ${isSelected ? 'selected' : ''}`}>
              <span className="subscription-name">{sub.productId?.name || 'Unknown Product'}</span>
              <span className="subscription-plan">{sub.planId?.name || 'Unknown Plan'}</span>
              <span className={`subscription-status status-${sub.status}`}>{sub.status}</span>
            </div>
          )}
          renderSelectedItem={(sub) => (
            <span>{sub.productId?.name || 'Subscription'}</span>
          )}
        />
      )}

      {/* Urgent Ticket Confirmation Popup */}
      <AnimatePresence>
        {showUrgentConfirm && (
          <motion.div
            className="urgent-confirm-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !isHolding && setShowUrgentConfirm(false)}
          >
            <motion.div
              className="urgent-confirm-modal"
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="urgent-confirm-icon">
                <FiAlertTriangle size={48} />
              </div>
              <h3>Create Urgent Ticket?</h3>
              <p>
                Urgent tickets are reserved for critical issues that require immediate attention.
                This will notify all available support staff immediately.
              </p>
              <p className="urgent-confirm-instruction">
                Hold the button below for 3 seconds to confirm
              </p>
              
              <div className="urgent-confirm-actions">
                <button
                  type="button"
                  className="btn-cancel-urgent"
                  onClick={() => setShowUrgentConfirm(false)}
                  disabled={isHolding}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn-confirm-urgent"
                  onMouseDown={handleHoldStart}
                  onMouseUp={handleHoldEnd}
                  onMouseLeave={handleHoldEnd}
                  onTouchStart={handleHoldStart}
                  onTouchEnd={handleHoldEnd}
                  disabled={loading}
                >
                  <div 
                    className="hold-progress-bar"
                    style={{ width: `${holdProgress}%` }}
                  />
                  <span className="btn-text">
                    {isHolding 
                      ? `Hold... ${Math.ceil((100 - holdProgress) / 100 * 3)}s`
                      : 'Hold to Confirm'
                    }
                  </span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export default CreateTicketModal;
