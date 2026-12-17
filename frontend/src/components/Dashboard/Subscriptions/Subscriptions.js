import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FiShoppingBag, FiShoppingCart, FiX, FiClock, FiCheck, FiAlertCircle
} from 'react-icons/fi';
import { useAuth } from '../../../context/AuthContext';
import { useNotification } from '../../../context/NotificationContext';
import TabHeader from '../../common/TabHeader/TabHeader';
import RefreshButton from '../../common/RefreshButton';
import SearchBox from '../../common/SearchBox/SearchBox';
import FilterDropdown from '../../common/FilterDropdown/FilterDropdown';
import SummarySection from '../../common/SummarySection/SummarySection';
import Hint from '../../common/Hint/Hint';
import StatusIndicator from '../../common/StatusIndicator/StatusIndicator';
import BuySubscriptionModal from './components/BuySubscriptionModal';
import SubscriptionTable from './components/SubscriptionTable';
import SubscriptionDetailsModal from './components/SubscriptionDetailsModal';
import CancelSubscriptionConfirm from './components/CancelSubscriptionConfirm';
import Pagination from '../../common/Pagination/Pagination';
import './Subscriptions.css';

const getCookie = (name) => {
  if (typeof document === 'undefined') return null;
  const nameEQ = `${name}=`;
  const segments = document.cookie.split(';');
  for (let segment of segments) {
    while (segment.charAt(0) === ' ') segment = segment.substring(1);
    if (segment.indexOf(nameEQ) === 0) return segment.substring(nameEQ.length);
  }
  return null;
};

const setCookie = (name, value, days = 30) => {
  if (typeof document === 'undefined') return;
  const expires = new Date();
  expires.setTime(expires.getTime() + days * 24 * 60 * 60 * 1000);
  document.cookie = `${name}=${value};expires=${expires.toUTCString()};path=/`;
};

const Subscriptions = () => {
  const { token, user, setUser } = useAuth();
  const { addNotification } = useNotification();
  const location = useLocation();
  const navigate = useNavigate();
  
  // Initialize state from URL parameters
  const [subscriptions, setSubscriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState(() => {
    const query = new URLSearchParams(location.search);
    return query.get('search') || '';
  });
  const [appliedSearchTerm, setAppliedSearchTerm] = useState(() => {
    const query = new URLSearchParams(location.search);
    return query.get('search') || '';
  });
  const [currentPage, setCurrentPage] = useState(() => {
    const query = new URLSearchParams(location.search);
    const pageParam = parseInt(query.get('page'), 10);
    return Number.isFinite(pageParam) && pageParam > 0 ? pageParam : 1;
  });
  const [itemsPerPage, setItemsPerPage] = useState(() => {
    const query = new URLSearchParams(location.search);
    const limitParam = parseInt(query.get('limit'), 10);
    if (Number.isFinite(limitParam) && limitParam > 0) return limitParam;
    const cookieValue = getCookie('subscriptionsItemsPerPage');
    const cookieNumber = parseInt(cookieValue, 10);
    return Number.isFinite(cookieNumber) && cookieNumber > 0 ? cookieNumber : 10;
  });
  const [totalSubscriptions, setTotalSubscriptions] = useState(0);
  const [statusFilter, setStatusFilter] = useState(() => {
    const query = new URLSearchParams(location.search);
    return query.get('status') || 'all';
  });
  const [sortConfig, setSortConfig] = useState({ key: 'createdAt', direction: 'desc' });
  const [summary, setSummary] = useState({
    totalActive: 0,
    monthlyRevenue: 0,
    nextBillingAmount: 0
  });
  const [stats, setStats] = useState({
    active: 0,
    cancelled: 0,
    expired: 0,
    suspended: 0,
    pending: 0,
    trial: 0
  });
  
  // Modals state
  const [showBuyModal, setShowBuyModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [selectedSubscription, setSelectedSubscription] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [userBalance, setUserBalance] = useState(0);
  const [initialProductUsername, setInitialProductUsername] = useState(null);
  const [viewingOtherUserId, setViewingOtherUserId] = useState(null);
  const [viewingOtherUserName, setViewingOtherUserName] = useState('');
  
  const hasFetchedRef = useRef(false);
  
  const isAdmin = user?.roles?.includes('owner') || 
    (user?.roles?.includes('admin') && user?.adminActive !== false);

  // Handle buy parameter from URL on mount
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const buyUsername = params.get('buy');
    if (buyUsername && !showBuyModal) {
      setInitialProductUsername(buyUsername);
      setShowBuyModal(true);
    }
  }, []); // Only run on mount

  // Sync URL params with state (excluding buy param which is handled separately)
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
    updateParam('status', statusFilter !== 'all' ? statusFilter : '', '');

    // Preserve buy param if modal is open
    if (!showBuyModal) {
      params.delete('buy');
    }

    const newSearch = params.toString();
    const currentSearch = location.search.startsWith('?') ? location.search.slice(1) : location.search;

    if (newSearch !== currentSearch) {
      navigate({ pathname: location.pathname, search: newSearch ? `?${newSearch}` : '' }, { replace: true });
    }
  }, [currentPage, itemsPerPage, appliedSearchTerm, statusFilter, showBuyModal, location.pathname, navigate]);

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

  // Fetch subscriptions
  const fetchSubscriptions = useCallback(async (page, limit, search, status, sortOverride) => {
    try {
      setLoading(true);
      
      const params = new URLSearchParams({
        page: page || 1,
        limit: limit || 10,
        status: status || 'all'
      });
      
      if (search) {
        params.append('search', search);
      }

      const sortToUse = sortOverride || sortConfig;
      if (sortToUse?.key) {
        params.append('sortBy', sortToUse.key);
        params.append('sortOrder', sortToUse.direction === 'asc' ? 'asc' : 'desc');
      }

      const response = await fetch(`/api/subscriptions/list?${params}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch subscriptions');
      }

      const data = await response.json();
      setSubscriptions(data.subscriptions || []);
      setTotalSubscriptions(data.pagination?.totalItems || 0);
      setStats(data.stats || {});
      setSummary(data.summary || {});
      setCurrentPage(data.pagination?.currentPage || 1);
    } catch (error) {
      console.error('Error fetching subscriptions:', error);
      addNotification({
        type: 'error',
        title: 'Error',
        message: 'Failed to load subscriptions',
        duration: 3000
      });
    } finally {
      setLoading(false);
    }
  }, [token, addNotification, sortConfig]);

  // Initial load
  useEffect(() => {
    if (token && !hasFetchedRef.current) {
      hasFetchedRef.current = true;
      fetchBalance();
      fetchSubscriptions(currentPage, itemsPerPage, appliedSearchTerm, statusFilter, sortConfig);
    }
  }, [token, currentPage, itemsPerPage, appliedSearchTerm, statusFilter, fetchBalance, fetchSubscriptions]);

  // Handle subscription query parameter - auto-open subscription details modal
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const subscriptionId = params.get('subscription');
    const targetUserId = params.get('userId'); // For admin viewing other user's subscription
    
    if (subscriptionId && !showDetailsModal) {
      // First try to find in current subscriptions list
      const subscription = subscriptions.find(s => s._id === subscriptionId);
      if (subscription) {
        setSelectedSubscription(subscription);
        setViewingOtherUserId(null);
        setViewingOtherUserName('');
        setShowDetailsModal(true);
      } else if (subscriptions.length > 0 || targetUserId) {
        // If not found in list (admin viewing other user's subscription), fetch directly
        const fetchSubscriptionDetails = async () => {
          try {
            const url = targetUserId 
              ? `/api/subscriptions/${subscriptionId}?userId=${targetUserId}`
              : `/api/subscriptions/${subscriptionId}`;
            const response = await fetch(url, {
              headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
              }
            });
            if (response.ok) {
              const data = await response.json();
              setSelectedSubscription(data.subscription);
              // Track if viewing other user's subscription
              if (targetUserId && targetUserId !== user?._id) {
                setViewingOtherUserId(targetUserId);
                // Get user name from subscription data if available
                const userName = data.subscription?.userId?.name || 
                                 data.subscription?.userId?.email || 
                                 'this user';
                setViewingOtherUserName(userName);
              } else {
                setViewingOtherUserId(null);
                setViewingOtherUserName('');
              }
              setShowDetailsModal(true);
            }
          } catch (error) {
            console.error('Error fetching subscription details:', error);
          }
        };
        fetchSubscriptionDetails();
      }
    }
  }, [location.search, subscriptions, showDetailsModal, token, user?._id]);

  // Handle refresh - returns true/false for RefreshButton status
  const handleRefresh = useCallback(async () => {
    try {
      await Promise.all([
        fetchBalance(), 
        fetchSubscriptions(currentPage, itemsPerPage, appliedSearchTerm, statusFilter, sortConfig)
      ]);
      return true;
    } catch {
      return false;
    }
  }, [fetchBalance, fetchSubscriptions, currentPage, itemsPerPage, appliedSearchTerm, statusFilter, sortConfig]);

  // Search handlers
  const handleSearch = () => {
    const trimmedSearch = searchTerm.trim();
    setAppliedSearchTerm(trimmedSearch);
    setCurrentPage(1);
    hasFetchedRef.current = false;
    fetchSubscriptions(1, itemsPerPage, trimmedSearch, statusFilter, sortConfig);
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
    fetchSubscriptions(1, itemsPerPage, '', statusFilter, sortConfig);
  };

  // Status filter handler
  const handleStatusFilter = (status) => {
    setStatusFilter(status);
    setCurrentPage(1);
    hasFetchedRef.current = false;
    fetchSubscriptions(1, itemsPerPage, appliedSearchTerm, status, sortConfig);
  };

  // Pagination handlers
  const handlePageChange = (page) => {
    setCurrentPage(page);
    hasFetchedRef.current = false;
    fetchSubscriptions(page, itemsPerPage, appliedSearchTerm, statusFilter, sortConfig);
  };

  const handleItemsPerPageChange = (newItemsPerPage) => {
    setItemsPerPage(newItemsPerPage);
    setCurrentPage(1);
    setCookie('subscriptionsItemsPerPage', newItemsPerPage);
    hasFetchedRef.current = false;
    fetchSubscriptions(1, newItemsPerPage, appliedSearchTerm, statusFilter, sortConfig);
  };

  // Sort handler
  const handleSort = (key) => {
    const direction = sortConfig.key === key && sortConfig.direction === 'asc' ? 'desc' : 'asc';
    const newSortConfig = { key, direction };
    setSortConfig(newSortConfig);
    fetchSubscriptions(currentPage, itemsPerPage, appliedSearchTerm, statusFilter, newSortConfig);
  };

  // View subscription details
  const handleViewDetails = async (subscriptionId) => {
    try {
      const response = await fetch(`/api/subscriptions/${subscriptionId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        setSelectedSubscription(data.subscription);
        setShowDetailsModal(true);
        
        // Update URL with subscription ID for deep linking
        const params = new URLSearchParams(location.search);
        params.set('subscription', subscriptionId);
        navigate({ pathname: location.pathname, search: `?${params.toString()}` }, { replace: true });
      }
    } catch (error) {
      console.error('Error fetching subscription details:', error);
      addNotification({
        type: 'error',
        title: 'Error',
        message: 'Failed to load subscription details',
        duration: 3000
      });
    }
  };

  // Show cancel confirmation
  const handleShowCancelConfirm = (subscription) => {
    setSelectedSubscription(subscription);
    setShowCancelConfirm(true);
  };

  // Cancel subscription
  const handleCancelSubscription = async (subscriptionId, options) => {
    try {
      setCancelling(true);
      
      const requestBody = {
        cancelAtPeriodEnd: !options.cancelImmediately,
        processRefund: options.cancelImmediately && options.refundAmount > 0
      };
      
      // Add targetUserId if cancelling for another user
      if (viewingOtherUserId) {
        requestBody.targetUserId = viewingOtherUserId;
      }
      
      const response = await fetch(`/api/subscriptions/${subscriptionId}/cancel`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(requestBody)
      });

      if (response.ok) {
        const data = await response.json();
        
        // Show refund info if available
        let message = options.cancelImmediately 
          ? 'Subscription cancelled successfully'
          : 'Subscription will be cancelled at the end of the billing period';
        
        if (viewingOtherUserId) {
          message = `Subscription for ${viewingOtherUserName} cancelled successfully`;
        }
        
        if (data.refund) {
          message += `. Refund of $${data.refund.amount.toFixed(2)} has been added to ${viewingOtherUserId ? 'their' : 'your'} balance (${data.refund.feePercentage}% cancellation fee applied).`;
        }
        
        addNotification({
          type: 'success',
          title: 'Success',
          message,
          duration: 5000
        });
        
        // Refresh balance immediately (only if own subscription)
        if (!viewingOtherUserId) {
          await refreshBalance();
          fetchBalance();
        }
        // Refresh subscriptions
        fetchSubscriptions(currentPage, itemsPerPage, appliedSearchTerm, statusFilter, sortConfig);
        setShowDetailsModal(false);
        setShowCancelConfirm(false);
        // Clear other user tracking
        setViewingOtherUserId(null);
        setViewingOtherUserName('');
      } else {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to cancel subscription');
      }
    } catch (error) {
      console.error('Error cancelling subscription:', error);
      addNotification({
        type: 'error',
        title: 'Error',
        message: error.message || 'Failed to cancel subscription',
        duration: 3000
      });
    } finally {
      setCancelling(false);
    }
  };

  // Refresh balance from API
  const refreshBalance = async () => {
    try {
      const response = await fetch('/api/payments/balance', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      if (response.ok) {
        const data = await response.json();
        // Update user balance in AuthContext
        if (user && setUser) {
          setUser({ ...user, balanceUSD: data.balance });
          const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
          localStorage.setItem('user', JSON.stringify({ ...storedUser, balanceUSD: data.balance }));
        }
      }
    } catch (error) {
      console.error('Error refreshing balance:', error);
    }
  };

  // Handle successful subscription purchase
  const handleSubscriptionPurchased = async () => {
    setShowBuyModal(false);
    // Refresh balance immediately
    await refreshBalance();
    fetchBalance();
    fetchSubscriptions(currentPage, itemsPerPage, appliedSearchTerm, statusFilter, sortConfig);
  };

  // Get status badge with animated StatusIndicator
  const getStatusBadge = (status) => {
    const statusConfig = {
      active: { status: 'enabled', text: 'Active' },
      trial: { status: 'warning', text: 'Trial' },
      cancelled: { status: 'disabled', text: 'Cancelled' },
      expired: { status: 'disabled', text: 'Expired' },
      suspended: { status: 'disabled', text: 'Suspended' },
      pending: { status: 'warning', text: 'Pending' }
    };
    const config = statusConfig[status] || statusConfig.pending;
    return (
      <StatusIndicator
        status={config.status}
        text={config.text}
        size="small"
      />
    );
  };

  // Format date
  const formatDate = (date) => {
    if (!date) return 'N/A';
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  // Format billing cycle
  const formatBillingCycle = (cycle) => {
    const cycleMap = {
      'daily': 'Daily',
      'weekly': 'Weekly',
      'monthly': 'Monthly',
      'quarterly': 'Quarterly',
      'yearly': 'Yearly',
      'one_time': 'One-time'
    };
    return cycleMap[cycle] || cycle;
  };

  return (
    <div className="subscriptions">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="subscriptions-header-wrapper"
      >
        <TabHeader
          icon={FiShoppingBag}
          title="Subscriptions"
          subtitle="Manage your active subscriptions and billing"
        >
          <div className="stats-compact">
            <div className="stat-compact">
              <span className="stat-compact-label">Active:</span>
              <span className="stat-compact-value">{summary.totalActive || 0}</span>
            </div>
            <div className="stat-compact">
              <span className="stat-compact-label">Monthly:</span>
              <span className="stat-compact-value">${(summary.monthlyRevenue || 0).toFixed(2)}</span>
            </div>
            <div className="stat-compact">
              <span className="stat-compact-label">Next Bill:</span>
              <span className="stat-compact-value">${(summary.nextBillingAmount || 0).toFixed(2)}</span>
            </div>
          </div>
          <RefreshButton 
            onRefresh={handleRefresh}
            size={16}
            showLabel={true}
            title="Refresh subscriptions"
          />
        </TabHeader>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
        className="subscriptions-content"
      >
        {/* Search and Actions */}
        <div className="subscriptions-controls">
          <div className="search-filter-row">
            <SearchBox
              placeholder="Search subscriptions..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onSearch={handleSearch}
              onClear={handleClearSearch}
              onKeyPress={handleSearchKeyPress}
              size="medium"
            />
            <FilterDropdown
              value={statusFilter}
              onChange={handleStatusFilter}
              options={[
                { value: 'all', label: `All Status (${totalSubscriptions})` },
                { value: 'active', label: `Active (${stats.active || 0})` },
                { value: 'trial', label: `Trial (${stats.trial || 0})` },
                { value: 'cancelled', label: `Cancelled (${stats.cancelled || 0})` },
                { value: 'expired', label: `Expired (${stats.expired || 0})` }
              ]}
              size="medium"
            />
            <button 
              className="btn-buy-subscription"
              onClick={() => setShowBuyModal(true)}
              title="Buy new subscription"
            >
              <FiShoppingCart size={16} />
              Buy Subscription
            </button>
          </div>
        </div>

        {/* Subscriptions Table */}
        <SubscriptionTable
          subscriptions={subscriptions}
          loading={loading}
          sortConfig={sortConfig}
          handleSort={handleSort}
          getStatusBadge={getStatusBadge}
          formatDate={formatDate}
          formatBillingCycle={formatBillingCycle}
          handleViewDetails={handleViewDetails}
          handleShowCancelConfirm={handleShowCancelConfirm}
        />

        {/* Pagination */}
        {totalSubscriptions > 0 && (
          <Pagination
            currentPage={currentPage}
            totalPages={Math.ceil(totalSubscriptions / itemsPerPage)}
            totalItems={totalSubscriptions}
            itemsPerPage={itemsPerPage}
            onPageChange={handlePageChange}
            onItemsPerPageChange={handleItemsPerPageChange}
            cookieKey="subscriptionsItemsPerPage"
          />
        )}
      </motion.div>

      {/* Modals */}
      <AnimatePresence>
        {showBuyModal && (
          <BuySubscriptionModal
            showModal={showBuyModal}
            handleClose={() => {
              setShowBuyModal(false);
              setInitialProductUsername(null);
              // Clear query param
              const params = new URLSearchParams(location.search);
              if (params.has('buy')) {
                params.delete('buy');
                navigate({ pathname: location.pathname, search: params.toString() }, { replace: true });
              }
            }}
            userBalance={userBalance}
            onSubscriptionPurchased={handleSubscriptionPurchased}
            token={token}
            addNotification={addNotification}
            initialProductUsername={initialProductUsername}
          />
        )}

        {showDetailsModal && selectedSubscription && (
          <SubscriptionDetailsModal
            showModal={showDetailsModal}
            handleClose={() => {
              setShowDetailsModal(false);
              // Clear subscription param from URL when closing modal
              const params = new URLSearchParams(location.search);
              if (params.has('subscription')) {
                params.delete('subscription');
                navigate({ pathname: location.pathname, search: params.toString() ? `?${params.toString()}` : '' }, { replace: true });
              }
            }}
            subscription={selectedSubscription}
            onCancelSubscription={handleShowCancelConfirm}
            formatDate={formatDate}
            formatBillingCycle={formatBillingCycle}
            getStatusBadge={getStatusBadge}
            isOwner={user?.roles?.includes('owner')}
          />
        )}

        {showCancelConfirm && selectedSubscription && (
          <CancelSubscriptionConfirm
            show={showCancelConfirm}
            subscription={selectedSubscription}
            onConfirm={(options) => handleCancelSubscription(selectedSubscription._id, options)}
            onCancel={() => setShowCancelConfirm(false)}
            cancelling={cancelling}
            isOtherUser={!!viewingOtherUserId}
            otherUserName={viewingOtherUserName}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

export default Subscriptions;
