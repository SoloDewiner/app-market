import React, { useState, useEffect, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { FiPlus, FiEdit, FiTrash2, FiToggleLeft, FiToggleRight, FiSearch, FiX, FiShield } from 'react-icons/fi';
import RefreshButton from '../../common/RefreshButton/RefreshButton';
import { useAuth } from '../../../context/AuthContext';
import { useNotification } from '../../../context/NotificationContext';
import AccessRestricted from '../../common/AccessRestricted';
import TabHeader from '../../common/TabHeader/TabHeader';
import SearchBox from '../../common/SearchBox/SearchBox';
import AdminList from './AdminList';
import Pagination from '../../common/Pagination/Pagination';
import AddAdminModal from './AddAdminModal';
import EditAdminModal from './EditAdminModal';
import DeleteConfirmModal from './DeleteConfirmModal';
import AdminActivityModal from './AdminActivityModal';
import AdminActivityView from './AdminActivityView';
import './AdminManagement.css';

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

const AdminManagement = () => {
  const { user, token, validateCurrentToken } = useAuth();
  const { addNotification } = useNotification();
  const location = useLocation();
  const navigate = useNavigate();
  const [admins, setAdmins] = useState([]);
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
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showActivityModal, setShowActivityModal] = useState(false);
  const [selectedAdmin, setSelectedAdmin] = useState(null);
  const [processingAdmins, setProcessingAdmins] = useState([]);
  const [sortConfig, setSortConfig] = useState({ key: 'createdAt', direction: 'desc' });
  
  // URL-based admin activity viewing
  const [viewingAdminActivity, setViewingAdminActivity] = useState(() => {
    const query = new URLSearchParams(location.search);
    return query.get('admin') || null;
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
    const cookieValue = getCookie('adminManagementItemsPerPage');
    const cookieNumber = parseInt(cookieValue, 10);
    return Number.isFinite(cookieNumber) && cookieNumber > 0 ? cookieNumber : 10;
  });
  const [totalAdmins, setTotalAdmins] = useState(0);
  const hasFetchedRef = React.useRef(false);

  const normalizeId = useCallback((value) => {
    if (value === null || value === undefined) return '';
    return value.toString();
  }, []);

  const normalizeAdmin = useCallback((admin) => {
    if (!admin) return admin;
    const normalizedId = normalizeId(admin._id || admin.id);
    return {
      ...admin,
      _id: normalizedId,
      id: normalizedId,
    };
  }, [normalizeId]);

  const matchAdminById = useCallback((admin, idToMatch) => {
    const normalizedId = normalizeId(idToMatch);
    return normalizeId(admin?._id || admin?.id) === normalizedId;
  }, [normalizeId]);

  // Check if user is owner
  const isOwner = user && user.roles && user.roles.includes('owner');
  const hasActiveAdminAccess = user && user.roles && 
    (user.roles.includes('owner') || (user.roles.includes('admin') && user.adminActive !== false));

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

  const fetchAdmins = useCallback(async (page, limit, search) => {
    try {
      setLoading(true);
      setError(null);

      const pageToFetch = typeof page === 'number' && page > 0 ? page : 1;
      const limitToFetch = typeof limit === 'number' && limit > 0 ? limit : 10;
      const searchValue = typeof search === 'string' ? search.trim() : '';
      const searchParam = searchValue ? `&search=${encodeURIComponent(searchValue)}` : '';
      const isOwner = user?.roles?.includes('owner');
      const includeOwnerParam = isOwner ? '&includeOwner=true' : '';

      const response = await fetch(`/api/auth/admins?page=${pageToFetch}&limit=${limitToFetch}${searchParam}${includeOwnerParam}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        if (response.status === 401) {
          // Force immediate logout and redirect
          localStorage.removeItem('authToken');
          localStorage.removeItem('user');
          window.location.href = '/';
          return;
        }
        throw new Error('Failed to fetch admins');
      }

      const data = await response.json();
      const normalizedAdmins = (data.admins || []).map(normalizeAdmin);
      setAdmins(normalizedAdmins);
      setTotalAdmins(data.pagination?.totalAdmins ?? data.pagination?.totalItems ?? normalizedAdmins.length ?? 0);
      if (typeof data.pagination?.currentPage === 'number') {
        setCurrentPage(data.pagination.currentPage);
      }
    } catch (err) {
      setError(err.message);
      console.error('Error fetching admins:', err);
    } finally {
      setLoading(false);
      setSearching(false);
    }
  }, [token]);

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
    // Immediately fetch admins with cleared search
    fetchAdmins(1, itemsPerPage, '');
  };

  const handleManualRefresh = useCallback(async () => {
    try {
      if (isOwner) {
        // Reset the fetch ref to allow manual refresh
        hasFetchedRef.current = false;
        await fetchAdmins(currentPage, itemsPerPage, appliedSearchTerm);
        // Update the ref after successful fetch
        hasFetchedRef.current = `${currentPage}-${itemsPerPage}-${appliedSearchTerm}`;
        // No success notification - RefreshButton animation indicates success
        return true;
      }
      return false;
    } catch (error) {
      addNotification({
        type: 'error',
        title: 'Refresh Failed',
        message: 'Failed to refresh admin data. Please try again.',
        duration: 3000,
      });
      return false;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOwner, currentPage, itemsPerPage, appliedSearchTerm]);

  useEffect(() => {
    if (isOwner) {
      // Create a unique key for this fetch combination
      const fetchKey = `${currentPage}-${itemsPerPage}-${appliedSearchTerm}`;
      
      // Only fetch if we haven't fetched this exact combination yet
      if (hasFetchedRef.current !== fetchKey) {
        hasFetchedRef.current = fetchKey;
        fetchAdmins(currentPage, itemsPerPage, appliedSearchTerm);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOwner, currentPage, itemsPerPage, appliedSearchTerm]);

  const handleAddAdmin = async (adminData) => {
    try {
      const response = await fetch('/api/auth/admins', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(adminData)
      });

      if (!response.ok) {
        if (response.status === 401) {
          // The AuthContext will handle the logout
          throw new Error('Authentication failed. Please log in again.');
        }
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to create admin');
      }

      // Refetch the admin list to include the newly added admin
      await fetchAdmins();
      setShowAddModal(false);
      return { success: true };
    } catch (err) {
      console.error('Error creating admin:', err);
      return { success: false, error: err.message };
    }
  };

  const handleEditAdmin = async (adminId, adminData) => {
    try {
      const response = await fetch(`/api/auth/admins/${adminId}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(adminData)
      });

      if (!response.ok) {
        if (response.status === 401) {
          // The AuthContext will handle the logout
          throw new Error('Authentication failed. Please log in again.');
        }
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to update admin');
      }

      const data = await response.json();
      const updatedAdmin = normalizeAdmin(data.admin);
      const normalizedId = normalizeId(adminId);
      setAdmins(prev => prev.map(admin => 
        matchAdminById(admin, normalizedId) ? { ...admin, ...updatedAdmin } : admin
      ));
      setShowEditModal(false);
      setSelectedAdmin(null);
      return { success: true };
    } catch (err) {
      console.error('Error updating admin:', err);
      return { success: false, error: err.message };
    }
  };

  const handleToggleStatus = async (adminId, currentStatus) => {
    const normalizedId = normalizeId(adminId);
    setProcessingAdmins(prev => [...prev, normalizedId]);
    try {
      const response = await fetch(`/api/auth/admins/${adminId}/status`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ adminActive: !currentStatus })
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
      const updatedAdmin = normalizeAdmin(data.admin);
      setError(null);

      setAdmins(prev => prev.map(admin =>
        matchAdminById(admin, normalizedId) ? { ...admin, ...updatedAdmin } : admin
      ));
    } catch (err) {
      setError(err.message);
      console.error('Error updating admin status:', err);
    } finally {
      setProcessingAdmins(prev => prev.filter(id => id !== normalizedId));
    }
  };

  const handleToggleUserStatus = async (adminId, currentUserStatus) => {
    const normalizedId = normalizeId(adminId);
    setProcessingAdmins(prev => [...prev, normalizedId]);
    try {
      const response = await fetch(`/api/auth/users/${adminId}/status`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ isActive: !currentUserStatus })
      });

      if (!response.ok) {
        if (response.status === 401) {
          // The AuthContext will handle the logout
          throw new Error('Authentication failed. Please log in again.');
        }
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to update user status');
      }

      // Clear error and update local state
      setError(null);
      const data = await response.json();
      const updatedUser = data.user;
      
      // Update the admin in the list with the new user status
      // Note: The backend returns 'user' object, but we are updating 'admins' list
      setAdmins(prev => prev.map(admin =>
        matchAdminById(admin, normalizedId) ? { ...admin, isActive: updatedUser.isActive, adminActive: updatedUser.adminActive } : admin
      ));
    } catch (err) {
      setError(err.message);
      console.error('Error updating user status:', err);
    } finally {
      setProcessingAdmins(prev => prev.filter(id => id !== normalizedId));
    }
  };

  const handleDeleteAdmin = async (adminId) => {
    setProcessingAdmins(prev => [...prev, adminId]);
    try {
      const response = await fetch(`/api/auth/admins/${adminId}`, {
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
        throw new Error(errorData.error || 'Failed to delete admin');
      }

      setAdmins(prev => prev.filter(admin => !matchAdminById(admin, adminId)));
    } catch (err) {
      setError(err.message);
      console.error('Error deleting admin:', err);
    } finally {
      setProcessingAdmins(prev => prev.filter(id => id !== adminId));
    }
  };

  const handleSort = (key) => {
    let direction = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const sortedAdmins = React.useMemo(() => {
    let sortableAdmins = [...admins];
    if (sortConfig.key) {
      sortableAdmins.sort((a, b) => {
        let aValue = a[sortConfig.key];
        let bValue = b[sortConfig.key];

        // Handle special cases
        if (sortConfig.key === 'displayName') {
          aValue = a.displayName || a.email.split('@')[0];
          bValue = b.displayName || b.email.split('@')[0];
        } else if (sortConfig.key === 'roles') {
          aValue = a.roles?.includes('owner') ? 'Owner' : 'Admin';
          bValue = b.roles?.includes('owner') ? 'Owner' : 'Admin';
        } else if (sortConfig.key === 'lastLogin') {
          aValue = a.lastLogin || '1970-01-01';
          bValue = b.lastLogin || '1970-01-01';
        } else if (sortConfig.key === 'adminActive') {
          aValue = a.adminActive ? 1 : 0;
          bValue = b.adminActive ? 1 : 0;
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
    return sortableAdmins;
  }, [admins, sortConfig]);

  // Since search is now handled on the backend, we don't need client-side filtering
  const filteredAdmins = sortedAdmins;

  if (!isOwner) {
    return (
      <div className="admin-management">
        <div className="access-denied">
          <h2>Access Denied</h2>
          <p>You don't have permission to access this section.</p>
        </div>
      </div>
    );
  }
  
  if (isOwner && !hasActiveAdminAccess) {
    return (
      <div className="admin-management">
        <AccessRestricted 
          title="Admin Access Restricted" 
          message="Your admin access is currently inactive or limited. Please contact the system owner for assistance."
        />
      </div>
    );
  }

  // Handle back from activity view
  const handleBackFromActivity = useCallback(() => {
    const params = new URLSearchParams(location.search);
    params.delete('admin');
    navigate({ pathname: location.pathname, search: params.toString() ? `?${params.toString()}` : '' });
    setViewingAdminActivity(null);
  }, [location.pathname, location.search, navigate]);

  // Sync viewingAdminActivity with URL
  useEffect(() => {
    const query = new URLSearchParams(location.search);
    const adminParam = query.get('admin');
    if (adminParam !== viewingAdminActivity) {
      setViewingAdminActivity(adminParam);
    }
  }, [location.search]);

  // If viewing admin activity, show the activity view
  if (viewingAdminActivity) {
    return (
      <div className="admin-management">
        <AdminActivityView 
          adminId={viewingAdminActivity}
          onBack={handleBackFromActivity}
        />
      </div>
    );
  }

  return (
    <div className="admin-management">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <TabHeader 
          icon={FiShield} 
          title="Admin Management"
          subtitle="Manage administrators and their permissions"
        >
          <div className="stats-compact">
            <div className="stat-compact">
              <span className="stat-compact-label">Active Admins:</span>
              <span className="stat-compact-value">{admins.filter(a => a.adminActive).length}/{admins.length}</span>
            </div>
          </div>
          <RefreshButton
            onRefresh={handleManualRefresh}
            size={16}
            showLabel={true}
            label="Refresh"
            title="Refresh admin list"
          />
          
          <button
            className="btn-primary"
            onClick={() => setShowAddModal(true)}
          >
            <FiPlus />
            Add Admin
          </button>
        </TabHeader>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
        className="admin-management-controls"
      >
        <div className="search-header">
          <div className="results-counter">
            <span className="results-text">
              {appliedSearchTerm ? `Search results: ${totalAdmins} results` : `${totalAdmins} results`}
            </span>
          </div>
        </div>
        <SearchBox
          placeholder="Search admins by email or name..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          onSearch={handleSearch}
          onClear={handleClearSearch}
          onKeyPress={handleSearchKeyPress}
          searching={searching}
          size="medium"
        />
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
        className="admin-management-content"
      >
        <AdminList
          admins={filteredAdmins}
          loading={loading}
          processingAdmins={processingAdmins}
          onEdit={(admin) => {
            setSelectedAdmin(admin);
            setShowEditModal(true);
          }}
          onViewActivity={(admin) => {
            // Update URL to include admin parameter
            const params = new URLSearchParams(location.search);
            params.set('admin', admin._id);
            navigate({ pathname: location.pathname, search: `?${params.toString()}` });
            setViewingAdminActivity(admin._id);
          }}
          onToggleStatus={handleToggleStatus}
          onToggleUserStatus={handleToggleUserStatus}
          onDelete={handleDeleteAdmin}
          onSort={handleSort}
          sortConfig={sortConfig}
          currentUser={user}
        />
        
        {totalAdmins > 0 && (
          <Pagination
            currentPage={currentPage}
            totalPages={Math.ceil(totalAdmins / itemsPerPage)}
            totalItems={totalAdmins}
            itemsPerPage={itemsPerPage}
            onPageChange={handlePageChange}
            onItemsPerPageChange={handleItemsPerPageChange}
            cookieKey="adminManagementItemsPerPage"
          />
        )}
      </motion.div>

      <AnimatePresence>
        {showAddModal && (
          <AddAdminModal
            onClose={() => setShowAddModal(false)}
            onSubmit={handleAddAdmin}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showEditModal && selectedAdmin && (
          <EditAdminModal
            admin={selectedAdmin}
            onClose={() => {
              setShowEditModal(false);
              setSelectedAdmin(null);
            }}
            onSubmit={(data) => handleEditAdmin(selectedAdmin._id || selectedAdmin.id, data)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showActivityModal && selectedAdmin && (
          <AdminActivityModal
            show={showActivityModal}
            admin={selectedAdmin}
            onClose={() => {
              setShowActivityModal(false);
              setSelectedAdmin(null);
            }}
          />
        )}
      </AnimatePresence>

    </div>
  );
};

export default AdminManagement;
