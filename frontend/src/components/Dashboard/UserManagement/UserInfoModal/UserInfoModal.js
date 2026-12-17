import React, { useState, useEffect, useMemo } from 'react';
import { FiX, FiDollarSign, FiPackage, FiFileText, FiClock, FiCalendar, FiUser, FiMail, FiShield, FiActivity, FiCreditCard, FiSearch, FiFilter, FiChevronLeft, FiChevronRight } from 'react-icons/fi';
import './UserInfoModal.css';

const ITEMS_PER_PAGE = 5;

const UserInfoModal = ({ user, onClose }) => {
  const [userDetails, setUserDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  
  // Pagination state for each tab
  const [subscriptionPage, setSubscriptionPage] = useState(1);
  const [invoicePage, setInvoicePage] = useState(1);
  const [activityPage, setActivityPage] = useState(1);
  
  // Filter state
  const [subscriptionFilter, setSubscriptionFilter] = useState('all');
  const [invoiceFilter, setInvoiceFilter] = useState('all');
  const [invoiceSearch, setInvoiceSearch] = useState('');

  useEffect(() => {
    if (user) {
      fetchUserDetails();
    }
  }, [user]);

  const fetchUserDetails = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('authToken');
      
      // Fetch user details including balance, subscriptions, invoices
      const response = await fetch(`/api/auth/users/${user._id}/details`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        setUserDetails(data);
      } else {
        console.error('Failed to fetch user details');
      }
    } catch (error) {
      console.error('Error fetching user details:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatCurrency = (amount, currency = 'USD') => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency
    }).format(amount || 0);
  };

  const getStatusColor = (status) => {
    const colors = {
      active: '#22c55e',
      inactive: '#ef4444',
      pending: '#fbbf24',
      paid: '#22c55e',
      completed: '#22c55e',
      overdue: '#ef4444',
      expired: '#ef4444',
      cancelled: '#6b7280',
      trial: '#8b5cf6'
    };
    return colors[status?.toLowerCase()] || '#6b7280';
  };

  // Filtered and paginated subscriptions
  const filteredSubscriptions = useMemo(() => {
    if (!userDetails?.subscriptions) return [];
    if (subscriptionFilter === 'all') return userDetails.subscriptions;
    return userDetails.subscriptions.filter(sub => sub.status?.toLowerCase() === subscriptionFilter);
  }, [userDetails?.subscriptions, subscriptionFilter]);

  const paginatedSubscriptions = useMemo(() => {
    const start = (subscriptionPage - 1) * ITEMS_PER_PAGE;
    return filteredSubscriptions.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredSubscriptions, subscriptionPage]);

  const subscriptionTotalPages = Math.ceil(filteredSubscriptions.length / ITEMS_PER_PAGE);

  // Filtered and paginated invoices (combining invoices and pendingInvoices)
  const allInvoices = useMemo(() => {
    const invoices = userDetails?.invoices || [];
    const pending = (userDetails?.pendingInvoices || []).map(inv => ({
      ...inv,
      status: 'pending',
      date: inv.dueDate
    }));
    return [...pending, ...invoices];
  }, [userDetails?.invoices, userDetails?.pendingInvoices]);

  const filteredInvoices = useMemo(() => {
    let result = allInvoices;
    if (invoiceFilter !== 'all') {
      result = result.filter(inv => inv.status?.toLowerCase() === invoiceFilter);
    }
    if (invoiceSearch) {
      const search = invoiceSearch.toLowerCase();
      result = result.filter(inv => 
        inv.invoiceId?.toLowerCase().includes(search) ||
        inv.description?.toLowerCase().includes(search)
      );
    }
    return result;
  }, [allInvoices, invoiceFilter, invoiceSearch]);

  const paginatedInvoices = useMemo(() => {
    const start = (invoicePage - 1) * ITEMS_PER_PAGE;
    return filteredInvoices.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredInvoices, invoicePage]);

  const invoiceTotalPages = Math.ceil(filteredInvoices.length / ITEMS_PER_PAGE);

  // Paginated activities
  const paginatedActivities = useMemo(() => {
    if (!userDetails?.activities) return [];
    const start = (activityPage - 1) * ITEMS_PER_PAGE;
    return userDetails.activities.slice(start, start + ITEMS_PER_PAGE);
  }, [userDetails?.activities, activityPage]);

  const activityTotalPages = Math.ceil((userDetails?.activities?.length || 0) / ITEMS_PER_PAGE);

  // Mini pagination component
  const MiniPagination = ({ currentPage, totalPages, onPageChange, totalItems }) => {
    if (totalPages <= 1) return null;
    return (
      <div className="mini-pagination">
        <span className="pagination-info-mini">
          Page {currentPage} of {totalPages} ({totalItems} items)
        </span>
        <div className="pagination-buttons">
          <button 
            className="pagination-btn-mini" 
            onClick={() => onPageChange(currentPage - 1)}
            disabled={currentPage === 1}
          >
            <FiChevronLeft />
          </button>
          <button 
            className="pagination-btn-mini" 
            onClick={() => onPageChange(currentPage + 1)}
            disabled={currentPage === totalPages}
          >
            <FiChevronRight />
          </button>
        </div>
      </div>
    );
  };

  if (!user) return null;

  return (
    <div className="user-info-modal-overlay" onClick={onClose}>
      <div className="user-info-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="header-info">
            <h2>User Information</h2>
            <p>{user.displayName || user.email}</p>
          </div>
          <button className="close-btn" onClick={onClose}>
            <FiX />
          </button>
        </div>

        {loading ? (
          <div className="modal-loading">
            <div className="loading-spinner"></div>
            <p>Loading user details...</p>
          </div>
        ) : (
          <>
            <div className="modal-tabs">
              <button 
                className={`tab-btn ${activeTab === 'overview' ? 'active' : ''}`}
                onClick={() => setActiveTab('overview')}
              >
                <FiUser /> Overview
              </button>
              <button 
                className={`tab-btn ${activeTab === 'subscriptions' ? 'active' : ''}`}
                onClick={() => setActiveTab('subscriptions')}
              >
                <FiPackage /> Subscriptions
              </button>
              <button 
                className={`tab-btn ${activeTab === 'invoices' ? 'active' : ''}`}
                onClick={() => setActiveTab('invoices')}
              >
                <FiFileText /> Invoices
              </button>
              <button 
                className={`tab-btn ${activeTab === 'activity' ? 'active' : ''}`}
                onClick={() => setActiveTab('activity')}
              >
                <FiActivity /> Activity
              </button>
            </div>

            <div className="modal-content">
              {activeTab === 'overview' && (
                <div className="tab-content overview-tab">
                  <div className="info-section">
                    <h3>Account Information</h3>
                    <div className="info-grid">
                      <div className="info-item">
                        <label>Email</label>
                        <div className="info-value">
                          <FiMail /> {user.email}
                        </div>
                      </div>
                      <div className="info-item">
                        <label>Display Name</label>
                        <div className="info-value">
                          <FiUser /> {user.displayName || 'Not set'}
                        </div>
                      </div>
                      <div className="info-item">
                        <label>Role</label>
                        <div className="info-value">
                          <FiShield /> {user.roles?.includes('owner') ? 'Owner' : user.roles?.includes('admin') ? 'Admin' : 'User'}
                        </div>
                      </div>
                      <div className="info-item">
                        <label>Account Status</label>
                        <div className="info-value">
                          <span className={`status-badge ${user.isActive ? 'active' : 'inactive'}`}>
                            {user.isActive ? 'Active' : 'Inactive'}
                          </span>
                        </div>
                      </div>
                      <div className="info-item">
                        <label>Created</label>
                        <div className="info-value">
                          <FiCalendar /> {formatDate(user.createdAt)}
                        </div>
                      </div>
                      <div className="info-item">
                        <label>Last Login</label>
                        <div className="info-value">
                          <FiClock /> {formatDate(user.lastLogin) || 'Never'}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="info-section">
                    <h3>Account Balance</h3>
                    <div className="balance-card">
                      <div className="balance-amount">
                        {formatCurrency(userDetails?.balance || 0)}
                      </div>
                      <div className="balance-label">Current Balance</div>
                    </div>
                  </div>

                  <div className="info-section">
                    <h3>Quick Stats</h3>
                    <div className="stats-grid">
                      <div className="stat-card">
                        <div className="stat-value">{userDetails?.stats?.activeSubscriptions ?? 0}</div>
                        <div className="stat-label">Active Subscriptions</div>
                      </div>
                      <div className="stat-card">
                        <div className="stat-value">{userDetails?.stats?.totalSubscriptions ?? 0}</div>
                        <div className="stat-label">Total Subscriptions</div>
                      </div>
                      <div className="stat-card">
                        <div className="stat-value">{userDetails?.stats?.totalInvoices ?? 0}</div>
                        <div className="stat-label">Total Invoices</div>
                      </div>
                      <div className="stat-card">
                        <div className="stat-value">{formatCurrency(userDetails?.stats?.totalSpent ?? 0)}</div>
                        <div className="stat-label">Total Spent</div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'subscriptions' && (
                <div className="tab-content subscriptions-tab">
                  <div className="tab-header-row">
                    <h3>Subscriptions</h3>
                    <div className="filter-controls">
                      <select 
                        className="filter-select"
                        value={subscriptionFilter}
                        onChange={(e) => {
                          setSubscriptionFilter(e.target.value);
                          setSubscriptionPage(1);
                        }}
                      >
                        <option value="all">All Status</option>
                        <option value="active">Active</option>
                        <option value="trial">Trial</option>
                        <option value="cancelled">Cancelled</option>
                        <option value="expired">Expired</option>
                      </select>
                    </div>
                  </div>
                  {filteredSubscriptions.length > 0 ? (
                    <>
                      <div className="subscriptions-list">
                        {paginatedSubscriptions.map((sub, index) => (
                          <div key={index} className="subscription-item">
                            <div className="sub-header">
                              <h4>{sub.productName}</h4>
                              <span 
                                className="sub-status"
                                style={{ 
                                  backgroundColor: `${getStatusColor(sub.status)}20`,
                                  color: getStatusColor(sub.status)
                                }}
                              >
                                {sub.status}
                              </span>
                            </div>
                            <div className="sub-details">
                              <div className="sub-detail">
                                <label>Plan:</label>
                                <span>{sub.planName}</span>
                              </div>
                              <div className="sub-detail">
                                <label>Price:</label>
                                <span>{formatCurrency(sub.price, sub.currency)} / {sub.billingCycle}</span>
                              </div>
                              <div className="sub-detail">
                                <label>Started:</label>
                                <span>{formatDate(sub.startDate)}</span>
                              </div>
                              <div className="sub-detail">
                                <label>Next Billing:</label>
                                <span>{formatDate(sub.nextBillingDate)}</span>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                      <MiniPagination 
                        currentPage={subscriptionPage}
                        totalPages={subscriptionTotalPages}
                        onPageChange={setSubscriptionPage}
                        totalItems={filteredSubscriptions.length}
                      />
                    </>
                  ) : (
                    <div className="empty-state">
                      <FiPackage size={48} />
                      <p>{subscriptionFilter === 'all' ? 'No subscriptions' : `No ${subscriptionFilter} subscriptions`}</p>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'invoices' && (
                <div className="tab-content invoices-tab">
                  <div className="tab-header-row">
                    <h3>Invoices</h3>
                    <div className="filter-controls">
                      <div className="search-input-wrapper">
                        <FiSearch className="search-icon" />
                        <input
                          type="text"
                          className="search-input"
                          placeholder="Search invoices..."
                          value={invoiceSearch}
                          onChange={(e) => {
                            setInvoiceSearch(e.target.value);
                            setInvoicePage(1);
                          }}
                        />
                      </div>
                      <select 
                        className="filter-select"
                        value={invoiceFilter}
                        onChange={(e) => {
                          setInvoiceFilter(e.target.value);
                          setInvoicePage(1);
                        }}
                      >
                        <option value="all">All Status</option>
                        <option value="pending">Pending</option>
                        <option value="completed">Completed</option>
                        <option value="expired">Expired</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </div>
                  </div>
                  {filteredInvoices.length > 0 ? (
                    <>
                      <div className="invoices-list">
                        <div className="invoice-header">
                          <span>Invoice ID</span>
                          <span>Date</span>
                          <span>Amount</span>
                          <span>Status</span>
                        </div>
                        {paginatedInvoices.map((invoice, index) => (
                          <div key={index} className="invoice-item">
                            <span className="invoice-id">#{invoice.invoiceId}</span>
                            <span className="invoice-date">{formatDate(invoice.date)}</span>
                            <span className="invoice-amount">{formatCurrency(invoice.amount, invoice.currency)}</span>
                            <span 
                              className="invoice-status"
                              style={{ 
                                backgroundColor: `${getStatusColor(invoice.status)}20`,
                                color: getStatusColor(invoice.status)
                              }}
                            >
                              {invoice.status}
                            </span>
                          </div>
                        ))}
                      </div>
                      <MiniPagination 
                        currentPage={invoicePage}
                        totalPages={invoiceTotalPages}
                        onPageChange={setInvoicePage}
                        totalItems={filteredInvoices.length}
                      />
                    </>
                  ) : (
                    <div className="empty-state">
                      <FiFileText size={48} />
                      <p>{invoiceFilter === 'all' && !invoiceSearch ? 'No invoices found' : 'No matching invoices'}</p>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'activity' && (
                <div className="tab-content activity-tab">
                  <div className="tab-header-row">
                    <h3>Recent Activity</h3>
                  </div>
                  {userDetails?.activities?.length > 0 ? (
                    <>
                      <div className="activity-list">
                        {paginatedActivities.map((activity, index) => (
                          <div key={index} className="activity-item">
                            <div className="activity-icon">
                              <FiActivity />
                            </div>
                            <div className="activity-info">
                              <div className="activity-action">{activity.action}</div>
                              <div className="activity-time">{formatDate(activity.timestamp)}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                      <MiniPagination 
                        currentPage={activityPage}
                        totalPages={activityTotalPages}
                        onPageChange={setActivityPage}
                        totalItems={userDetails?.activities?.length || 0}
                      />
                    </>
                  ) : (
                    <div className="empty-state">
                      <FiActivity size={48} />
                      <p>No recent activity</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default UserInfoModal;
