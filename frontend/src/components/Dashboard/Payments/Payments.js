import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { FiCreditCard, FiDollarSign, FiTrendingUp, FiSearch, FiX, FiEye, FiDownload, FiAlertCircle, FiPlus, FiMinus, FiCheck, FiInfo, FiExternalLink } from 'react-icons/fi';
import { useAuth } from '../../../context/AuthContext';
import { useNotification } from '../../../context/NotificationContext';
import TabHeader from '../../common/TabHeader/TabHeader';
import RefreshButton from '../../common/RefreshButton';
import SearchBox from '../../common/SearchBox/SearchBox';
import FilterDropdown from '../../common/FilterDropdown/FilterDropdown';
import Hint from '../../common/Hint/Hint';
import Pagination from '../../common/Pagination/Pagination';
import NumberInput from '../../common/NumberInput/NumberInput';
import './Payments.css';

const Payments = () => {
  const { token } = useAuth();
  const { addNotification } = useNotification();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  
  // Initialize state from URL parameters
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState(searchParams.get('search') || '');
  const [appliedSearchTerm, setAppliedSearchTerm] = useState(searchParams.get('search') || '');
  const [currentPage, setCurrentPage] = useState(() => {
    const pageParam = parseInt(searchParams.get('page'), 10);
    return Number.isFinite(pageParam) && pageParam > 0 ? pageParam : 1;
  });
  const [itemsPerPage, setItemsPerPage] = useState(() => {
    const limitParam = parseInt(searchParams.get('limit'), 10);
    if (Number.isFinite(limitParam) && limitParam > 0) return limitParam;
    return 10;
  });
  const [totalPayments, setTotalPayments] = useState(0);
  const [typeFilter, setTypeFilter] = useState(searchParams.get('type') || '');
  const [stats, setStats] = useState({
    completedCount: 0,
    completedAmount: 0,
    pendingCount: 0,
    pendingAmount: 0,
    totalTransactions: 0
  });
  
  // Add funds state
  const [fundAmount, setFundAmount] = useState(10);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [feeCalculation, setFeeCalculation] = useState(null);
  const [creatingInvoice, setCreatingInvoice] = useState(false);
  const [sortConfig, setSortConfig] = useState({ key: 'createdAt', direction: 'desc' });
  const [userBalance, setUserBalance] = useState(0);
  
  // View invoice modal
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  
  const hasFetchedRef = useRef(false);

  // Sync URL params with state
  useEffect(() => {
    const params = new URLSearchParams(location.search);

    const updateParam = (key, value, defaultValue = '') => {
      if (value && String(value) !== defaultValue) {
        params.set(key, value);
      } else {
        params.delete(key);
      }
    };

    updateParam('page', currentPage > 1 ? currentPage : '', '');
    updateParam('limit', itemsPerPage !== 10 ? itemsPerPage : '', '');
    updateParam('search', appliedSearchTerm);

    const newSearch = params.toString();
    const currentSearch = location.search.startsWith('?') ? location.search.slice(1) : location.search;

    if (newSearch !== currentSearch) {
      navigate({ pathname: location.pathname, search: newSearch ? `?${newSearch}` : '' }, { replace: true });
    }
  }, [currentPage, itemsPerPage, appliedSearchTerm, location.pathname, location.search, navigate]);

  // Fetch user balance
  const fetchBalance = useCallback(async () => {
    try {
      const response = await fetch('/api/payments/balance', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        setUserBalance(data.balance || 0);
      }
    } catch (error) {
      console.error('Error fetching balance:', error);
    }
  }, [token]);

  // Fetch payments
  const fetchPayments = useCallback(async (page, limit, search, sortOverride, typeFilterOverride) => {
    try {
      setLoading(true);
      
      const params = new URLSearchParams({
        page: page || 1,
        limit: limit || 10
      });
      
      if (search) {
        params.append('search', search);
      }

      // Add type filter
      const typeToUse = typeFilterOverride !== undefined ? typeFilterOverride : typeFilter;
      if (typeToUse) {
        params.append('type', typeToUse);
      }

      const sortToUse = sortOverride || sortConfig;
      if (sortToUse?.key) {
        params.append('sortBy', sortToUse.key);
        params.append('sortOrder', sortToUse.direction === 'asc' ? 'asc' : 'desc');
      }

      const response = await fetch(`/api/payments/history?${params}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch payments');
      }

      const data = await response.json();
      setPayments(data.payments || []);
      setTotalPayments(data.pagination?.totalItems || 0);
      setStats(data.stats || {});
      setCurrentPage(data.pagination?.currentPage || 1);
    } catch (error) {
      console.error('Error fetching payments:', error);
      addNotification({
        type: 'error',
        title: 'Error',
        message: 'Failed to load payment history',
        duration: 3000
      });
    } finally {
      setLoading(false);
    }
  }, [token, addNotification, sortConfig, typeFilter]);

  // Initial load
  useEffect(() => {
    if (token && !hasFetchedRef.current) {
      hasFetchedRef.current = true;
      fetchBalance();
      fetchPayments(currentPage, itemsPerPage, appliedSearchTerm, sortConfig);
    }
  }, [token, currentPage, itemsPerPage, appliedSearchTerm, fetchBalance, fetchPayments]);

  // Handle invoice query parameter - auto-open invoice modal
  useEffect(() => {
    const invoiceId = searchParams.get('invoice');
    const targetUserId = searchParams.get('userId'); // For admin viewing other user's invoice
    
    if (invoiceId && !showInvoiceModal) {
      // First try to find in current payments list
      const invoice = payments.find(p => p._id === invoiceId);
      if (invoice) {
        setSelectedInvoice(invoice);
        setShowInvoiceModal(true);
      } else if (payments.length > 0 || targetUserId) {
        // If not found in list (admin viewing other user's invoice), fetch directly
        const fetchInvoiceDetails = async () => {
          try {
            const url = targetUserId 
              ? `/api/payments/${invoiceId}?userId=${targetUserId}`
              : `/api/payments/${invoiceId}`;
            const response = await fetch(url, {
              headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
              }
            });
            if (response.ok) {
              const data = await response.json();
              setSelectedInvoice(data.payment);
              setShowInvoiceModal(true);
            }
          } catch (error) {
            console.error('Error fetching invoice details:', error);
          }
        };
        fetchInvoiceDetails();
      }
    }
  }, [searchParams, payments, showInvoiceModal, token]);

  // Handle refresh - returns true/false for RefreshButton status
  const handleRefresh = useCallback(async () => {
    try {
      await Promise.all([fetchBalance(), fetchPayments(currentPage, itemsPerPage, appliedSearchTerm, sortConfig, typeFilter)]);
      return true;
    } catch {
      return false;
    }
  }, [fetchBalance, fetchPayments, currentPage, itemsPerPage, appliedSearchTerm, sortConfig, typeFilter]);

  // Handle type filter change
  const handleTypeFilterChange = (type) => {
    setTypeFilter(type);
    setCurrentPage(1);
    hasFetchedRef.current = false;
    
    // Update URL parameters
    const newParams = new URLSearchParams(searchParams);
    if (type) {
      newParams.set('type', type);
    } else {
      newParams.delete('type');
    }
    newParams.set('page', '1');
    setSearchParams(newParams);
    
    fetchPayments(1, itemsPerPage, appliedSearchTerm, sortConfig, type);
  };

  // Search handlers
  const handleSearch = () => {
    const trimmedSearch = searchTerm.trim();
    setAppliedSearchTerm(trimmedSearch);
    setCurrentPage(1);
    hasFetchedRef.current = false;
    
    // Update URL parameters
    const newParams = new URLSearchParams(searchParams);
    if (trimmedSearch) {
      newParams.set('search', trimmedSearch);
    } else {
      newParams.delete('search');
    }
    newParams.set('page', '1');
    setSearchParams(newParams);
    
    fetchPayments(1, itemsPerPage, trimmedSearch, sortConfig);
  };

  const handleSearchKeyPress = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSearch();
    }
  };

  const handleClearSearch = () => {
    setSearchTerm('');
    setAppliedSearchTerm('');
    setCurrentPage(1);
    hasFetchedRef.current = false;
    fetchPayments(1, itemsPerPage, '', sortConfig);
  };

  // Handle sorting
  const handleSort = (key) => {
    setSortConfig(prevConfig => {
      const newConfig = {
        key,
        direction: prevConfig.key === key && prevConfig.direction === 'asc' ? 'desc' : 'asc'
      };
      fetchPayments(currentPage, itemsPerPage, appliedSearchTerm, newConfig);
      return newConfig;
    });
  };

  // Pagination handlers
  const handlePageChange = (page) => {
    setCurrentPage(page);
    hasFetchedRef.current = false;
    fetchPayments(page, itemsPerPage, appliedSearchTerm, sortConfig);
  };

  const handleItemsPerPageChange = (newItemsPerPage) => {
    setItemsPerPage(newItemsPerPage);
    setCurrentPage(1);
    hasFetchedRef.current = false;
    fetchPayments(1, newItemsPerPage, appliedSearchTerm, sortConfig);
  };

  // Add funds amount handler
  const handleAmountChange = (value) => {
    setFundAmount(value);
  };

  // Calculate fee
  const calculateFee = async (amount) => {
    try {
      const response = await fetch(`/api/payments/calculate-fee?amount=${amount}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        return data;
      }
    } catch (error) {
      console.error('Error calculating fee:', error);
    }
    return null;
  };

  // Show add funds confirmation
  const handleAddFunds = async () => {
    const fee = await calculateFee(fundAmount);
    if (fee) {
      setFeeCalculation(fee);
      setShowConfirmModal(true);
    } else {
      addNotification({
        type: 'error',
        title: 'Error',
        message: 'Failed to calculate fees',
        duration: 3000
      });
    }
  };

  // Create invoice
  const handleConfirmInvoice = async () => {
    try {
      setCreatingInvoice(true);
      const response = await fetch('/api/payments/create-invoice', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          amount: fundAmount
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to create invoice');
      }

      const data = await response.json();
      
      setShowConfirmModal(false);
      addNotification({
        type: 'success',
        title: 'Invoice Created',
        message: `Invoice ${data.payment.transactionId} created successfully. You can now proceed to payment.`,
        duration: 4000
      });
      
      // Refresh payments list and balance
      await Promise.all([
        fetchPayments(currentPage, itemsPerPage, appliedSearchTerm),
        fetchBalance()
      ]);
    } catch (error) {
      console.error('Error creating invoice:', error);
      addNotification({
        type: 'error',
        title: 'Error',
        message: error.message || 'Failed to create invoice',
        duration: 5000
      });
    } finally {
      setCreatingInvoice(false);
    }
  };

  // View invoice details
  const handleViewInvoice = async (paymentId) => {
    try {
      const response = await fetch(`/api/payments/${paymentId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        setSelectedInvoice(data.payment);
        setShowInvoiceModal(true);
        
        // Update URL with invoice ID for deep linking
        const newParams = new URLSearchParams(searchParams);
        newParams.set('invoice', paymentId);
        setSearchParams(newParams, { replace: true });
      }
    } catch (error) {
      console.error('Error fetching invoice:', error);
      addNotification({
        type: 'error',
        title: 'Error',
        message: 'Failed to load invoice details',
        duration: 3000
      });
    }
  };

  // Close invoice modal and clear URL param
  const handleCloseInvoiceModal = () => {
    setShowInvoiceModal(false);
    // Clear invoice param from URL when closing modal
    const newParams = new URLSearchParams(searchParams);
    if (newParams.has('invoice')) {
      newParams.delete('invoice');
      setSearchParams(newParams, { replace: true });
    }
  };

  // Download receipt
  const handleDownloadReceipt = async (payment) => {
    try {
      if (!payment?._id) {
        throw new Error('Invalid payment reference');
      }

      const response = await fetch(`/api/payments/${payment._id}/receipt`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to download receipt');
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      const invoiceId = payment.orderNumber ? payment.orderNumber.replace(/^ORD-/, 'INV-') : payment.transactionId;
      link.href = url;
      link.download = `invoice-${invoiceId}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      addNotification({
        type: 'success',
        title: 'Downloaded',
        message: 'Receipt downloaded successfully',
        duration: 3000
      });
    } catch (error) {
      console.error('Error downloading receipt:', error);
      addNotification({
        type: 'error',
        title: 'Error',
        message: 'Failed to download receipt',
        duration: 3000
      });
    }
  };

  // Status badge with more statuses
  const getStatusBadge = (status) => {
    const statusConfig = {
      completed: { class: 'status-completed', text: 'Completed' },
      pending: { class: 'status-pending', text: 'Pending' },
      pending_internal: { class: 'status-pending', text: 'Pending' },
      new: { class: 'status-pending', text: 'New' },
      expired: { class: 'status-cancelled', text: 'Expired' },
      error: { class: 'status-failed', text: 'Error' },
      cancelled: { class: 'status-cancelled', text: 'Cancelled' },
      mismatch: { class: 'status-failed', text: 'Mismatch' }
    };
    const config = statusConfig[status] || statusConfig.pending;
    return <span className={`status-badge ${config.class}`}>{config.text}</span>;
  };

  // Type badge
  const getTypeBadge = (type) => {
    const typeConfig = {
      payment: { class: 'type-payment', text: 'PAYMENT' },
      refund: { class: 'type-refund', text: 'REFUND' },
      gift: { class: 'type-gift', text: 'GIFT' },
      subscription: { class: 'type-subscription', text: 'SUBSCRIPTION' }
    };
    const config = typeConfig[type] || typeConfig.payment;
    return <span className={`type-badge ${config.class}`}>{config.text.toUpperCase()}</span>;
  };

  const formatInvoiceId = (orderNumber, fallback) => {
    if (orderNumber) {
      return orderNumber.replace(/^ORD-/, 'INV-');
    }
    return fallback || '—';
  };

  const formatDateTime = (value) => {
    if (!value) return '—';
    return new Date(value).toLocaleString(undefined, {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    });
  };

  const isPendingStatus = (status) => ['pending', 'pending_internal', 'new'].includes(status);

  const handlePayInvoice = (payment) => {
    if (!payment) return;
    if (payment.invoiceUrl) {
      window.open(payment.invoiceUrl, '_blank', 'noopener,noreferrer');
      return;
    }

    addNotification({
      type: 'info',
      title: 'Pay Invoice',
      message: 'Payment processing will be available soon. Please check back later.',
      duration: 4000
    });
  };


  const isModalOpen = showConfirmModal || showInvoiceModal;

  return (
    <div className={`payments ${isModalOpen ? 'payments-modal-open' : ''}`}>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className={`payments-header ${isModalOpen ? 'dimmed-section' : ''}`}
      >
        <TabHeader
          icon={FiCreditCard}
          title="Payments & Invoices"
          subtitle="Add funds and manage your payment transactions"
        >
          <div className="payments-header-controls">
            <div className="stats-row">
              <div className="stat-compact">
                <span className="stat-compact-label">Balance:</span>
                <span className="stat-compact-value">${userBalance.toFixed(2)}</span>
              </div>
              <div className="stat-compact">
                <span className="stat-compact-label">Total Processed:</span>
                <span className="stat-compact-value">${stats.completedAmount?.toFixed(2) || '0.00'}</span>
              </div>
              <div className="stat-compact">
                <span className="stat-compact-label">Pending:</span>
                <span className="stat-compact-value">${stats.pendingAmount?.toFixed(2) || '0.00'}</span>
              </div>
              <div className="stat-compact">
                <span className="stat-compact-label">Total Transactions:</span>
                <span className="stat-compact-value">{stats.totalTransactions || 0}</span>
              </div>
            </div>
            <div className="actions-row">
              <div className="add-funds-compact">
                <NumberInput
                  value={fundAmount}
                  onChange={handleAmountChange}
                  min={5}
                  max={1000}
                  step={1}
                  label="$"
                  labelPosition="left"
                  className="compact"
                />
                <button 
                  className="btn-add-funds-compact"
                  onClick={handleAddFunds}
                  disabled={fundAmount < 5 || fundAmount > 1000}
                  title="Add funds to your account"
                >
                  <FiDollarSign size={14} />
                  Add Funds
                </button>
                <Hint text="Minimum: $5.00 • Maximum: $1,000.00 • Payment via cryptocurrency" position="bottom">
                  <div className="hint-icon">
                    <FiInfo size={14} />
                  </div>
                </Hint>
              </div>
              <RefreshButton 
                onRefresh={handleRefresh}
                size={16}
                showLabel={true}
                title="Refresh payment data"
              />
            </div>
          </div>
        </TabHeader>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
        className={`payments-content ${isModalOpen ? 'dimmed-section' : ''}`}
      >
        {/* Search Section */}
        <div className="payments-controls">
          <div className="search-header">
            <div className="results-counter">
              <span className="results-text">
                {appliedSearchTerm ? `Search results: ${totalPayments} invoices` : `${totalPayments} invoices`}
              </span>
            </div>
          </div>
          <div className="search-filter-row">
            <SearchBox
              placeholder="Search by transaction ID or description..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onSearch={handleSearch}
              onClear={handleClearSearch}
              onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
              size="medium"
            />
            <FilterDropdown
              value={typeFilter}
              onChange={handleTypeFilterChange}
              options={[
                { value: '', label: 'All Types' },
                { value: 'payment', label: 'Deposit' },
                { value: 'subscription', label: 'Subscription' },
                { value: 'refund', label: 'Refund' },
                { value: 'gift', label: 'Gift' }
              ]}
            />
          </div>
        </div>

        {/* Payments Table */}
        <div className="payments-table-container">

          <div className="payments-table">
            <table>
              <thead>
                <tr>
                  <th onClick={() => handleSort('orderNumber')} className="sortable">
                    Invoice ID
                    {sortConfig.key === 'orderNumber' && (
                      <span className="sort-indicator">{sortConfig.direction === 'asc' ? '↑' : '↓'}</span>
                    )}
                  </th>
                  <th onClick={() => handleSort('createdAt')} className="sortable">
                    Date
                    {sortConfig.key === 'createdAt' && (
                      <span className="sort-indicator">{sortConfig.direction === 'asc' ? '↑' : '↓'}</span>
                    )}
                  </th>
                  <th onClick={() => handleSort('type')} className="sortable">
                    Type
                    {sortConfig.key === 'type' && (
                      <span className="sort-indicator">{sortConfig.direction === 'asc' ? '↑' : '↓'}</span>
                    )}
                  </th>
                  <th>Method</th>
                  <th>Description</th>
                  <th onClick={() => handleSort('sourceAmount')} className="sortable">
                    Amount
                    {sortConfig.key === 'sourceAmount' && (
                      <span className="sort-indicator">{sortConfig.direction === 'asc' ? '↑' : '↓'}</span>
                    )}
                  </th>
                  <th onClick={() => handleSort('status')} className="sortable">
                    Status
                    {sortConfig.key === 'status' && (
                      <span className="sort-indicator">{sortConfig.direction === 'asc' ? '↑' : '↓'}</span>
                    )}
                  </th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="8" style={{ textAlign: 'center', padding: '40px' }}>
                      <div className="loading-spinner"></div>
                      <p>Loading invoices...</p>
                    </td>
                  </tr>
                ) : payments.length === 0 ? (
                  <tr>
                    <td colSpan="8" style={{ textAlign: 'center', padding: '40px' }}>
                      No invoices found. Create your first invoice by adding funds above.
                    </td>
                  </tr>
                ) : (
                  payments.map((payment) => (
                      <tr key={payment._id}>
                        <td className="invoice-id" title={payment.orderNumber || payment.transactionId}>
                          {formatInvoiceId(payment.orderNumber, payment.transactionId)}
                        </td>
                        <td>{formatDateTime(payment.createdAt)}</td>
                        <td>{getTypeBadge(payment.type)}</td>
                        <td>{payment.method}</td>
                        <td className="payment-description">{payment.description}</td>
                        <td className={`payment-amount ${payment.type === 'refund' ? 'negative' : 'positive'}`}>
                          ${payment.sourceAmount.toFixed(2)}
                        </td>
                        <td>{getStatusBadge(payment.status)}</td>
                        <td>
                          <div className="payment-actions">
                            {isPendingStatus(payment.status) && (
                              <button
                                className="btn-pay"
                                title="Pay invoice"
                                onClick={() => handlePayInvoice(payment)}
                              >
                                <FiDollarSign size={16} />
                              </button>
                            )}
                            <button 
                              className="btn-view" 
                              title="View Invoice"
                              onClick={() => handleViewInvoice(payment._id)}
                            >
                              <FiEye size={16} />
                            </button>
                            <button 
                              className="btn-download" 
                              title="Download Receipt"
                              onClick={() => handleDownloadReceipt(payment)}
                            >
                              <FiDownload size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {totalPayments > 0 && (
            <Pagination
              currentPage={currentPage}
              totalPages={Math.ceil(totalPayments / itemsPerPage)}
              totalItems={totalPayments}
              itemsPerPage={itemsPerPage}
              onPageChange={handlePageChange}
              onItemsPerPageChange={handleItemsPerPageChange}
              cookieKey="paymentsItemsPerPage"
            />
          )}
        </div>

      </motion.div>

      <AnimatePresence>
        {showConfirmModal && feeCalculation && (
          <motion.div
            className="modal-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !creatingInvoice && setShowConfirmModal(false)}
          >
            <motion.div
              className="modal-content"
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              transition={{ duration: 0.3 }}
              onClick={(e) => e.stopPropagation()}
            >
                <div className="modal-header">
                  <h3><FiAlertCircle /> Confirm Invoice Creation</h3>
                  <button 
                    className="modal-close-btn"
                    onClick={() => setShowConfirmModal(false)}
                    disabled={creatingInvoice}
                  >
                    <FiX size={20} />
                  </button>
                </div>
                <div className="modal-body">
                  <p>You are about to create an invoice for adding funds to your account.</p>
                  
                  <div className="fee-breakdown">
                    <div className="fee-row">
                      <span>Amount:</span>
                      <span className="fee-value">${feeCalculation.sourceAmount.toFixed(2)}</span>
                    </div>
                    <div className="fee-row">
                      <span>Processing Fee ({feeCalculation.feePercentage}%):</span>
                      <span className="fee-value">${feeCalculation.feeAmount.toFixed(2)}</span>
                    </div>
                    <div className="fee-row fee-total">
                      <span>Total to Pay:</span>
                      <span className="fee-value">${feeCalculation.totalAmount.toFixed(2)}</span>
                    </div>
                  </div>

                  <div className="modal-info">
                    <FiAlertCircle size={16} />
                    <span>After creating the invoice, it will appear as pending in your list. You can pay it anytime by opening the invoice and selecting "Pay Invoice" to visit Plisio's payment page. Each invoice expires in 3 days and you may keep up to 3 pending invoices.</span>
                  </div>
                </div>
                <div className="modal-footer">
                  <button 
                    className="btn-modal-cancel"
                    onClick={() => setShowConfirmModal(false)}
                    disabled={creatingInvoice}
                  >
                    Cancel
                  </button>
                  <button 
                    className="btn-modal-confirm"
                    onClick={handleConfirmInvoice}
                    disabled={creatingInvoice}
                  >
                    {creatingInvoice ? (
                      <>
                        <div className="btn-spinner"></div>
                        Creating...
                      </>
                    ) : (
                      <>
                        <FiCheck size={16} />
                        Create Invoice
                      </>
                    )}
                  </button>
                </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showInvoiceModal && selectedInvoice && (
          <motion.div
            className="modal-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleCloseInvoiceModal}
          >
            <motion.div
              className="modal-content modal-invoice"
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              transition={{ duration: 0.3 }}
              onClick={(e) => e.stopPropagation()}
            >
                <div className="modal-header">
                  <h3><FiCreditCard /> Invoice Details</h3>
                  <button 
                    className="modal-close-btn"
                    onClick={handleCloseInvoiceModal}
                  >
                    <FiX size={20} />
                  </button>
                </div>
                <div className="modal-body">
                  <div className="invoice-details">
                    <div className="invoice-row">
                      <span className="invoice-label">Invoice ID:</span>
                      <span className="invoice-value transaction-id">{formatInvoiceId(selectedInvoice.orderNumber, selectedInvoice.transactionId)}</span>
                    </div>
                    <div className="invoice-row">
                      <span className="invoice-label">Transaction ID:</span>
                      <span className="invoice-value transaction-id">{selectedInvoice.transactionId}</span>
                    </div>
                    <div className="invoice-row">
                      <span className="invoice-label">Status:</span>
                      <span className="invoice-value">{getStatusBadge(selectedInvoice.status)}</span>
                    </div>
                    <div className="invoice-row">
                      <span className="invoice-label">Amount:</span>
                      <span className="invoice-value">${selectedInvoice.amount?.toFixed(2) || selectedInvoice.sourceAmount?.toFixed(2)}</span>
                    </div>
                    <div className="invoice-row">
                      <span className="invoice-label">Total (with fees):</span>
                      <span className="invoice-value">${selectedInvoice.totalAmount?.toFixed(2)}</span>
                    </div>
                    <div className="invoice-row">
                      <span className="invoice-label">Crypto Amount:</span>
                      <span className="invoice-value">{selectedInvoice.cryptoAmount} {selectedInvoice.cryptoCurrency}</span>
                    </div>
                    <div className="invoice-row">
                      <span className="invoice-label">Created:</span>
                      <span className="invoice-value">{formatDateTime(selectedInvoice.createdAt || selectedInvoice.expireAt)}</span>
                    </div>
                    <div className="invoice-row">
                      <span className="invoice-label">Expires:</span>
                      <span className="invoice-value">{formatDateTime(selectedInvoice.expireAt)}</span>
                    </div>
                    
                    {selectedInvoice.walletHash && (
                      <div className="invoice-row">
                        <span className="invoice-label">Wallet Address:</span>
                        <span className="invoice-value" style={{ wordBreak: 'break-all', fontSize: '0.85em' }}>
                          {selectedInvoice.walletHash}
                        </span>
                      </div>
                    )}

                    {selectedInvoice.qrCode && (
                      <div className="invoice-qr">
                        <img src={selectedInvoice.qrCode} alt="Payment QR Code" />
                        <p>Scan to pay with crypto wallet</p>
                      </div>
                    )}
                  </div>
                </div>
                <div className="modal-footer">
                  <button 
                    className="btn-modal-cancel"
                    onClick={handleCloseInvoiceModal}
                  >
                    Close
                  </button>
                  {isPendingStatus(selectedInvoice.status) && (
                    <button
                      className="btn-modal-pay"
                      onClick={() => handlePayInvoice(selectedInvoice)}
                    >
                      <FiDollarSign size={16} />
                      Pay Invoice
                    </button>
                  )}
                  {selectedInvoice.invoiceUrl && (
                    <a
                      href={selectedInvoice.invoiceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-modal-confirm"
                    >
                      <FiExternalLink size={16} />
                      Open Payment Page
                    </a>
                  )}
                </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Payments;
