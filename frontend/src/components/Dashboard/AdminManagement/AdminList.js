import React from 'react';
import { motion } from 'framer-motion';
import { FiTrash2, FiEdit, FiMail, FiCalendar, FiClock, FiUser, FiShield, FiToggleLeft, FiToggleRight, FiChevronUp, FiChevronDown, FiX, FiActivity } from 'react-icons/fi';
import ToggleButton from '../../common/ToggleButton/ToggleButton';
import StatusIndicator from '../../common/StatusIndicator/StatusIndicator';
import Avatar from '../../common/Avatar/Avatar';
import './AdminList.css';

const AdminList = ({ admins, loading, onEdit, onToggleStatus, onToggleUserStatus, onDelete, onViewActivity, processingAdmins = [], onSort, sortConfig, currentUser }) => {
  const [deletingAdmin, setDeletingAdmin] = React.useState(null);

  const handleSort = (key) => {
    onSort(key);
  };

  const getSortIcon = (key) => {
    if (!sortConfig || sortConfig.key !== key) {
      return null;
    }
    return sortConfig.direction === 'asc' ? <FiChevronUp size={14} /> : <FiChevronDown size={14} />;
  };
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatTime = (dateString) => {
    return new Date(dateString).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="admin-list-loading">
        <div className="loading-spinner"></div>
        <p>Loading administrators...</p>
      </div>
    );
  }

  if (admins.length === 0) {
    return (
      <div className="admin-list-empty">
        <FiUser size={48} className="empty-icon" />
        <h3>No Administrators Found</h3>
        <p>No administrators match your search criteria or none have been created yet.</p>
      </div>
    );
  }

  return (
    <div className="admin-table-container">
      <div className="admin-table-wrapper">
        <table className="admin-list">
          <thead>
            <tr>
              <th className="sortable" onClick={() => handleSort('displayName')}>
                <span>Name</span>
                {getSortIcon('displayName')}
              </th>
              <th className="sortable" onClick={() => handleSort('email')}>
                <span>Email</span>
                {getSortIcon('email')}
              </th>
              <th className="sortable" onClick={() => handleSort('roles')}>
                <span>Role</span>
                {getSortIcon('roles')}
              </th>
              <th className="sortable" onClick={() => handleSort('isActive')}>
                <span>User Access</span>
                {getSortIcon('isActive')}
              </th>
              <th className="sortable" onClick={() => handleSort('adminActive')}>
                <span>Admin Access</span>
                {getSortIcon('adminActive')}
              </th>
              <th className="sortable" onClick={() => handleSort('createdAt')}>
                <span>Created</span>
                {getSortIcon('createdAt')}
              </th>
              <th className="sortable" onClick={() => handleSort('lastLogin')}>
                <span>Last Login</span>
                {getSortIcon('lastLogin')}
              </th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {admins.map((admin, index) => {
              const isProcessing = processingAdmins.includes(admin._id);
              const isDeleting = deletingAdmin === admin._id;
              const isOwner = admin.roles?.includes('owner');
              const isAdminRole = admin.roles?.includes('admin');
              const currentIsOwner = currentUser?.roles?.includes('owner');
              const isSelf = currentUser?._id === admin._id;

              // Owner can toggle user access for admins (not owners, not self)
              // Owner users should NEVER have their access toggled
              const canToggleUserAccess = currentIsOwner && !isOwner && !isSelf;
              // Owner can toggle admin access for admins (not owners, not self)
              const canToggleAdminAccess = currentIsOwner && isAdminRole && !isOwner && !isSelf;

              return (
                <motion.tr
                  key={admin._id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: index * 0.1 }}
                  className={`admin-list-row ${!admin.adminActive ? 'inactive' : ''} ${isProcessing ? 'processing' : ''}`}
                  component="tr"
                >
                  <td className="admin-name-cell">
              <div className="admin-avatar">
                <Avatar
                  size="md"
                  selectedIconUrl={admin.selectedIconUrl ? `${admin.selectedIconUrl}?v=${(admin.updatedAt || admin.createdAt || '').toString()}` : null}
                  selectedIcon={admin.selectedIcon}
                  profilePicture={admin.profilePicture}
                  displayName={admin.displayName || admin.email.split('@')[0]}
                  email={admin.email}
                  title={admin.displayName || admin.email}
                />
              </div>
              <div className="admin-name">
                {admin.displayName || admin.email.split('@')[0]}
              </div>
                  </td>
                  
                  <td className="admin-email-cell">
                    <FiMail size={14} />
                    {admin.email}
                  </td>

                  <td className="admin-role-cell">
                    <span className={`role-badge ${admin.roles?.includes('owner') ? 'owner' : 'admin'}`}>
                      {admin.roles?.includes('owner') ? 'Owner' : 'Admin'}
                    </span>
                  </td>
                  
                  <td className="user-status-cell">
                    <ToggleButton
                      isActive={admin.isActive}
                      onClick={canToggleUserAccess ? () => onToggleUserStatus && onToggleUserStatus(admin._id, admin.isActive) : undefined}
                      disabled={!canToggleUserAccess || isProcessing || isDeleting}
                      showLabel={false}
                      showIcon={false}
                      showDot={true}
                      size="sm"
                      className="access-toggle user-access-toggle"
                      activeLabel="Active"
                      inactiveLabel="Inactive"
                    />
                  </td>
                  
                  <td className="admin-status-cell">
                    <ToggleButton
                      isActive={admin.adminActive}
                      onClick={canToggleAdminAccess && !isOwner ? () => onToggleStatus(admin._id, admin.adminActive) : undefined}
                      disabled={!canToggleAdminAccess || isOwner || isProcessing || isDeleting}
                      showLabel={false}
                      showIcon={false}
                      showDot={true}
                      size="sm"
                      className="access-toggle admin-access-toggle"
                      activeLabel="Active"
                      inactiveLabel="Inactive"
                    />
                  </td>
                  
                  <td className="admin-created-cell">
                    <FiCalendar size={14} />
                    {formatDate(admin.createdAt)} {formatTime(admin.createdAt)}
                  </td>
                  
                  <td className="admin-last-login-cell">
                    {admin.lastLogin ? (
                      <>
                        <FiClock size={14} />
                        {formatDate(admin.lastLogin)} {formatTime(admin.lastLogin)}
                      </>
                    ) : (
                      <span className="no-login">Never</span>
                    )}
                  </td>
                  
                  <td className="admin-actions">
              {/* View Activity Button - Only for owner viewing admins (including self for owner) */}
              {currentIsOwner && (
                <button
                  className="action-btn activity-btn"
                  onClick={() => onViewActivity && onViewActivity(admin)}
                  disabled={isProcessing}
                  title="View Activity"
                >
                  <FiActivity size={16} />
                </button>
              )}
              
              {/* Edit/Delete buttons - Not shown for owner accounts */}
              {!isOwner && (
                <>
                  <button
                    className="action-btn edit-btn"
                    onClick={() => onEdit(admin)}
                    disabled={isProcessing}
                    title="Edit Admin"
                  >
                    {isProcessing ? <div className="button-spinner"></div> : <FiEdit size={16} />}
                  </button>
                  
                  {deletingAdmin === admin._id ? (
                    <div className="action-confirmation with-question">
                      <span className="confirmation-question">Delete?</span>
                      <div className="confirmation-buttons">
                        <button
                          className="action-btn confirm-delete-btn"
                          onClick={() => {
                            onDelete(admin._id);
                            setDeletingAdmin(null);
                          }}
                          disabled={isProcessing}
                          title="Confirm Delete"
                        >
                          ✓
                        </button>
                        <button
                          className="action-btn cancel-delete-btn"
                          onClick={() => setDeletingAdmin(null)}
                          disabled={isProcessing}
                          title="Cancel Delete"
                        >
                          <FiX size={16} />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      className="action-btn delete-btn"
                      onClick={() => setDeletingAdmin(admin._id)}
                      disabled={isProcessing}
                      title="Delete Admin"
                    >
                      {isProcessing ? <div className="button-spinner"></div> : <FiTrash2 size={16} />}
                    </button>
                  )}
                </>
              )}
                  </td>
                </motion.tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AdminList;
