import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { FiUsers, FiEdit2, FiTrash2, FiShield, FiUserX, FiUserCheck } from 'react-icons/fi';
import TabHeader from '../../common/TabHeader/TabHeader';
import RefreshButton from '../../common/RefreshButton';
import SearchBox from '../../common/SearchBox/SearchBox';
import FilterDropdown from '../../common/FilterDropdown/FilterDropdown';
import SummarySection from '../../common/SummarySection/SummarySection';
import { useAuth } from '../../../context/AuthContext';
import { useNotification } from '../../../context/NotificationContext';
import AccessRestricted from '../../common/AccessRestricted';
import UserList from './UserList';
import UserDetailView from './UserDetailView';
import Pagination from '../../common/Pagination/Pagination';
import './UserManagement.css';

// Cookie utility function - defined outside component
const getCookie = (name) => {
  if (typeof document === 'undefined') return null; // SSR check
  const nameEQ = name + "=";
  const ca = document.cookie.split(';');
  for (let i = 0; i < ca.length; i++) {
    let c = ca[i];
    while (c.charAt(0) === ' ') c = c.substring(1, c.length);
    if (c.indexOf(nameEQ) === 0) return c.substring(nameEQ.length, c.length);
  }
  return null;
};

// Initialize itemsPerPage from cookie immediately - outside component
const savedItemsPerPage = getCookie('userManagementItemsPerPage');
const initialItemsPerPage = savedItemsPerPage ? parseInt(savedItemsPerPage, 10) : 10;

const UserManagement = () => {
  const { user, token, validateCurrentToken } = useAuth();
  const { addNotification } = useNotification();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState(() => {
    const query = new URLSearchParams(location.search);
    return query.get('search') || '';
  });
  const [appliedSearchTerm, setAppliedSearchTerm] = useState(() => {
    const query = new URLSearchParams(location.search);
    return query.get('search') || '';
  });
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [processingUsers, setProcessingUsers] = useState([]);
  const [sortConfig, setSortConfig] = useState({ key: 'createdAt', direction: 'desc' });
  
  // Get user ID from URL for detail view
  const viewingUserId = searchParams.get('user');

  // Pagination state
  const [currentPage, setCurrentPage] = useState(() => {
    const query = new URLSearchParams(location.search);
    const pageParam = parseInt(query.get('page'), 10);
    return Number.isFinite(pageParam) && pageParam > 0 ? pageParam : 1;
  });
  const [itemsPerPage, setItemsPerPage] = useState(() => {
    const query = new URLSearchParams(location.search);
    const limitParam = parseInt(query.get('limit'), 10);
    if (Number.isFinite(limitParam) && limitParam > 0) return limitParam;
    return initialItemsPerPage;
  });
  const [totalUsers, setTotalUsers] = useState(0);
  const [totalActiveUsers, setTotalActiveUsers] = useState(0);
  const [totalAdmins, setTotalAdmins] = useState(0);
  const [totalActiveAdmins, setTotalActiveAdmins] = useState(0);

  // Check if user is admin or owner
  const isAdmin = user && user.roles && (user.roles.includes('owner') || user.roles.includes('admin'));
  const hasActiveAdminAccess = user && user.roles && 
    (user.roles.includes('owner') || (user.roles.includes('admin') && user.adminActive !== false));
  
  const hasFetchedRef = React.useRef(false);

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

  const handlePageChange = (page) => {
    setCurrentPage(page);
  };

  const handleItemsPerPageChange = (newItemsPerPage) => {
    setItemsPerPage(newItemsPerPage);
    setCurrentPage(1); // Reset to first page when changing items per page
  };

  const fetchUsers = useCallback(async (page, limit, search) => {
    try {
      setLoading(true);
      setError(null);

      const pageToFetch = typeof page === 'number' && page > 0 ? page : 1;
      const limitToFetch = typeof limit === 'number' && limit > 0 ? limit : 10;
      const searchValue = typeof search === 'string' ? search.trim() : '';
      const searchParam = searchValue ? `&search=${encodeURIComponent(searchValue)}` : '';

      const response = await fetch(`/api/auth/users?page=${pageToFetch}&limit=${limitToFetch}${searchParam}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        if (response.status === 401) {
          await validateCurrentToken(true);
          return;
        }
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || 'Failed to fetch users');
      }

      const data = await response.json();
      setUsers(data.users || []);
      setTotalUsers(data.pagination?.totalItems ?? data.users?.length ?? 0);
      
      // Set summary statistics from backend
      if (data.summary) {
        setTotalUsers(data.summary.totalUsers);
        setTotalActiveUsers(data.summary.activeUsers);
        setTotalAdmins(data.summary.totalAdmins);
        setTotalActiveAdmins(data.summary.activeAdmins);
      }
      
      if (typeof data.pagination?.currentPage === 'number') {
        setCurrentPage(data.pagination.currentPage);
      }
    } catch (err) {
      setError(err.message);
      console.error('Error fetching users:', err);
    } finally {
      setLoading(false);
      setSearching(false);
    }
  }, [token, validateCurrentToken]);

  const handleSearch = () => {
    const trimmedSearch = searchTerm.trim();
    if (searching || trimmedSearch === appliedSearchTerm) {
      return; // Prevent duplicate or concurrent searches
    }
    setSearching(true);
    setAppliedSearchTerm(trimmedSearch);
    setCurrentPage(1); // Reset to first page when searching
  };

  const handleSearchKeyPress = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSearch();
    }
  };

  const handleClearSearch = () => {
    setSearchTerm('');
    setSearching(true);
    setCurrentPage(1);
    setAppliedSearchTerm('');
    // Immediately fetch users with cleared search
    fetchUsers(1, itemsPerPage, '');
  };

  // Load users on component mount and when dependencies change
  useEffect(() => {
    if (isAdmin && token) {
      // Create a unique key for this fetch combination
      const fetchKey = `${currentPage}-${itemsPerPage}-${appliedSearchTerm}`;
      
      // Only fetch if we haven't fetched this exact combination yet
      if (hasFetchedRef.current !== fetchKey) {
        hasFetchedRef.current = fetchKey;
        fetchUsers(currentPage, itemsPerPage, appliedSearchTerm);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin, token, currentPage, itemsPerPage, appliedSearchTerm]);

  // Handle navigating to user detail view via URL
  const handleViewUserInfo = useCallback((userToView) => {
    const params = new URLSearchParams(location.search);
    params.set('user', userToView._id);
    navigate({ pathname: location.pathname, search: `?${params.toString()}` });
  }, [location.search, location.pathname, navigate]);

  // Handle going back from user detail view
  const handleBackFromUserDetail = useCallback(() => {
    const params = new URLSearchParams(location.search);
    params.delete('user');
    params.delete('tab');
    navigate({ pathname: location.pathname, search: params.toString() ? `?${params.toString()}` : '' });
  }, [location.search, location.pathname, navigate]);

  const handleToggleStatus = async (userId, currentStatus) => {
    setProcessingUsers(prev => [...prev, userId]);
    try {
      const response = await fetch(`/api/auth/users/${userId}/status`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ isActive: !currentStatus })
      });

      if (!response.ok) {
        if (response.status === 401) {
          // The AuthContext will handle the logout
          throw new Error('Authentication failed. Please log in again.');
        }
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to update user status');
      }

      const data = await response.json();
      const updatedUser = data.user;
      setError(null);
      
      // Update local state without refetching
      setUsers(prev => prev.map(user => 
        user._id === userId ? { ...user, isActive: updatedUser.isActive, adminActive: updatedUser.adminActive } : user
      ));
    } catch (err) {
      setError(err.message);
      console.error('Error updating user status:', err);
    } finally {
      setProcessingUsers(prev => prev.filter(id => id !== userId));
    }
  };

  const handleToggleAdminStatus = async (userId, currentAdminActive) => {
    setProcessingUsers(prev => [...prev, userId]);
    try {
      const response = await fetch(`/api/auth/admins/${userId}/status`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ adminActive: !currentAdminActive })
      });

      if (!response.ok) {
        if (response.status === 401) {
          // The AuthContext will handle the logout
          throw new Error('Authentication failed. Please log in again.');
        }
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to update admin status');
      }

      const data = await response.json();
      const updatedAdmin = data.admin;
      setError(null);
      
      // Update local state without refetching
      setUsers(prev => prev.map(user => 
        user._id === userId ? { ...user, adminActive: updatedAdmin.adminActive, isActive: updatedAdmin.isActive } : user
      ));
    } catch (err) {
      setError(err.message);
      console.error('Error updating admin status:', err);
    } finally {
      setProcessingUsers(prev => prev.filter(id => id !== userId));
    }
  };

  const handleDeleteUser = async (userId) => {
    setProcessingUsers(prev => [...prev, userId]);
    try {
      const response = await fetch(`/api/auth/users/${userId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        if (response.status === 401) {
          // The AuthContext will handle the logout
          throw new Error('Authentication failed. Please log in again.');
        }
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to delete user');
      }

      setUsers(prev => prev.filter(user => user._id !== userId));
    } catch (err) {
      setError(err.message);
      console.error('Error deleting user:', err);
    } finally {
      setProcessingUsers(prev => prev.filter(id => id !== userId));
    }
  };

  const handlePromoteToAdmin = async (userId) => {
    setProcessingUsers(prev => [...prev, userId]);
    try {
      // Find the user's email
      const userToPromote = users.find(user => user._id === userId);
      if (!userToPromote) {
        throw new Error('User not found');
      }
      
      const response = await fetch(`/api/auth/admins`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email: userToPromote.email })
      });

      if (!response.ok) {
        if (response.status === 401) {
          // The AuthContext will handle the logout
          throw new Error('Authentication failed. Please log in again.');
        }
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to promote user to admin');
      }

      const data = await response.json();
      setUsers(prev => prev.map(user => 
        user._id === userId ? { ...user, roles: [...user.roles, 'admin'], adminActive: true, isActive: true } : user
      ));
      
      addNotification({
        type: 'success',
        title: 'Success',
        message: 'User promoted to admin successfully.',
        duration: 3000,
      });
    } catch (err) {
      setError(err.message);
      console.error('Error promoting user to admin:', err);
      addNotification({
        type: 'error',
        title: 'Error',
        message: err.message,
        duration: 5000,
      });
    } finally {
      setProcessingUsers(prev => prev.filter(id => id !== userId));
    }
  };

  const handleDemoteAdmin = async (userId) => {
    setProcessingUsers(prev => [...prev, userId]);
    try {
      const response = await fetch(`/api/auth/admins/${userId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        if (response.status === 401) {
          // The AuthContext will handle the logout
          throw new Error('Authentication failed. Please log in again.');
        }
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to demote admin');
      }

      const data = await response.json();
      setUsers(prev => prev.map(user => 
        user._id === userId ? { ...user, roles: user.roles.filter(role => role !== 'admin') } : user
      ));
    } catch (err) {
      setError(err.message);
      console.error('Error demoting admin:', err);
      addNotification({
        type: 'error',
        title: 'Error',
        message: err.message,
        duration: 5000,
      });
    } finally {
      setProcessingUsers(prev => prev.filter(id => id !== userId));
    }
  };

  // Manual refresh function
  // Handle refresh - returns true/false for RefreshButton status
  const handleManualRefresh = useCallback(async () => {
    try {
      if (isAdmin) {
        // Reset the fetch ref to allow manual refresh
        hasFetchedRef.current = false;
        await fetchUsers(currentPage, itemsPerPage, appliedSearchTerm);
        // Update the ref after successful fetch
        hasFetchedRef.current = `${currentPage}-${itemsPerPage}-${appliedSearchTerm}`;
        return true;
      }
      return false;
    } catch (error) {
      return false;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin, currentPage, itemsPerPage, appliedSearchTerm]);

  const handleSort = (key) => {
    let direction = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const sortedUsers = React.useMemo(() => {
    let sortableUsers = [...users];
    if (sortConfig.key) {
      sortableUsers.sort((a, b) => {
        let aValue = a[sortConfig.key];
        let bValue = b[sortConfig.key];

        // Handle special cases
        if (sortConfig.key === 'displayName') {
          aValue = a.displayName || a.email.split('@')[0];
          bValue = b.displayName || b.email.split('@')[0];
        } else if (sortConfig.key === 'roles') {
          aValue = a.roles?.join(', ') || 'User';
          bValue = b.roles?.join(', ') || 'User';
        } else if (sortConfig.key === 'lastLogin') {
          aValue = a.lastLogin || 'Never';
          bValue = b.lastLogin || 'Never';
        } else if (sortConfig.key === 'isActive') {
          aValue = a.isActive ? 1 : 0;
          bValue = b.isActive ? 1 : 0;
        }

        if (aValue < bValue) {
          return sortConfig.direction === 'asc' ? -1 : 1;
        }
        if (aValue > bValue) {
          return sortConfig.direction === 'asc' ? 1 : -1;
        }
        return 0;
      });
    }
    return sortableUsers;
  }, [users, sortConfig]);

  // Since search is now handled on the backend, we don't need client-side filtering
  const filteredUsers = sortedUsers;

  if (!isAdmin) {
    return (
      <div className="user-management">
        <div className="access-denied">
          <h2>Access Denied</h2>
          <p>You don't have permission to access this section.</p>
        </div>
      </div>
    );
  }
  
  if (isAdmin && !hasActiveAdminAccess) {
    return (
      <div className="user-management">
        <AccessRestricted 
          title="Admin Access Restricted" 
          message="Your admin access is currently inactive or limited. Please contact the system owner for assistance."
        />
      </div>
    );
  }

  if (loading && users.length === 0) {
    return (
      <div className="user-management">
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Loading user data...</p>
        </div>
      </div>
    );
  }

  // If viewing a specific user, show the detail view
  if (viewingUserId) {
    return (
      <div className="user-management">
        <UserDetailView 
          userId={viewingUserId} 
          onBack={handleBackFromUserDetail}
        />
      </div>
    );
  }

  return (
    <div className="user-management">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <TabHeader 
          icon={FiUsers} 
          title="User Management"
          subtitle="Manage all users, their status and permissions"
        >
          <div className="stats-compact">
            <div className="stat-compact">
              <span className="stat-compact-label">Active Users:</span>
              <span className="stat-compact-value">{totalActiveUsers}/{totalUsers}</span>
            </div>
            <div className="stat-compact">
              <span className="stat-compact-label">Active Admins:</span>
              <span className="stat-compact-value">{totalActiveAdmins}/{totalAdmins}</span>
            </div>
          </div>
          <RefreshButton 
            onRefresh={handleManualRefresh}
            size={16}
            showLabel={true}
            title="Refresh user data"
          />
        </TabHeader>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
        className="user-management-controls"
      >
        <div className="search-header">
          <div className="results-counter">
            <span className="results-text">
              {appliedSearchTerm ? `Search results: ${totalUsers} results` : `${totalUsers} results`}
            </span>
          </div>
          <SearchBox
            placeholder="Search users by email or name..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onSearch={handleSearch}
            onClear={handleClearSearch}
            onKeyPress={handleSearchKeyPress}
            searching={searching}
            size="medium"
          />
        </div>
      </motion.div>

      {error && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="error-message"
        >
          {error}
        </motion.div>
      )}

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
        className="user-management-content"
      >
        <UserList
          users={filteredUsers}
          loading={loading}
          processingUsers={processingUsers}
          onToggleStatus={handleToggleStatus}
          onToggleAdminStatus={handleToggleAdminStatus}
          onDelete={(userId) => {
            handleDeleteUser(userId);
          }}
          onPromoteToAdmin={handlePromoteToAdmin}
          onDemoteAdmin={handleDemoteAdmin}
          onSort={handleSort}
          sortConfig={sortConfig}
          currentUser={user}
          onUserInfo={handleViewUserInfo}
        />

        {totalUsers > 0 && (
          <Pagination
            currentPage={currentPage}
            totalPages={Math.ceil(totalUsers / itemsPerPage)}
            totalItems={totalUsers}
            itemsPerPage={itemsPerPage}
            onPageChange={handlePageChange}
            onItemsPerPageChange={handleItemsPerPageChange}
            cookieKey="userManagementItemsPerPage"
          />
        )}
      </motion.div>
    </div>
  );
};

export default UserManagement;
