import React from 'react';
import { motion } from 'framer-motion';
import { FiTrash2, FiToggleLeft, FiToggleRight, FiUser, FiMail, FiCalendar, FiClock, FiChevronUp, FiChevronDown, FiEye, FiShield, FiX, FiInfo } from 'react-icons/fi';
import Avatar from '../../common/Avatar/Avatar';
import ToggleButton from '../../common/ToggleButton/ToggleButton';
import StatusIndicator from '../../common/StatusIndicator/StatusIndicator';
import './UserList.css';

// Custom crossed shield icon for demote
const CrossedShieldIcon = ({ size = 16 }) => (
  <div className="crossed-shield-icon" style={{ position: 'relative', width: size, height: size }}>
    <FiShield size={size} />
    <div 
      className="cross-line" 
      style={{
        position: 'absolute',
        top: '50%',
        left: '10%',
        right: '10%',
        height: '2px',
        backgroundColor: 'currentColor',
        transform: 'translateY(-50%) rotate(45deg)',
        transformOrigin: 'center'
      }}
    />
  </div>
);

const UserList = ({ users, loading, processingUsers, onToggleStatus, onToggleAdminStatus, onDelete, onPromoteToAdmin, onDemoteAdmin, onSort, sortConfig, currentUser, onUserInfo }) => {
  const [deletingUser, setDeletingUser] = React.useState(null);
  const [promotingUser, setPromotingUser] = React.useState(null);
  const [demotingAdmin, setDemotingAdmin] = React.useState(null);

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

  const getRoleDisplay = (roles) => {
    if (!roles || roles.length === 0) return { text: 'User', class: 'user' };
    if (roles.includes('owner')) return { text: 'Owner', class: 'owner' };
    if (roles.includes('admin')) return { text: 'Admin', class: 'admin' };
    return { text: 'User', class: 'user' };
  };

  if (loading) {
    return (
      <div className="user-list-loading">
        <div className="loading-spinner"></div>
        <p>Loading users...</p>
      </div>
    );
  }

  if (users.length === 0) {
    return (
      <div className="user-list-empty">
        <FiUser size={48} className="empty-icon" />
        <h3>No Users Found</h3>
        <p>No users match your search criteria or none have been created yet.</p>
      </div>
    );
  }

  return (
    <div className="user-table-container">
      <div className="user-table-wrapper">
        <table className="user-list">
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
            {users.map((user, index) => {
              const isProcessing = processingUsers.includes(user._id);
              const isPromoting = promotingUser === user._id;
              const isDemoting = demotingAdmin === user._id;
              const isDeleting = deletingUser === user._id;
              const isConfirming = isPromoting || isDemoting || isDeleting;
              const isOwnerUser = user.roles?.includes('owner');
              const isAdminUser = user.roles?.includes('admin');
              const isCurrentOwner = currentUser?.roles?.includes('owner');
              const isCurrentAdmin = currentUser?.roles?.includes('admin');
              // Owner users can NEVER have their access toggled (both user and admin)
              const restrictUserToggle = isOwnerUser || (!isCurrentOwner && isCurrentAdmin && (isAdminUser || isOwnerUser));
              const canModifyUserAccess = !restrictUserToggle;
              const canModifyAdminAccess = isCurrentOwner && isAdminUser && !isOwnerUser;
              return (
                <motion.tr
                  key={user._id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: index * 0.1 }}
                  className={`user-list-row ${!user.isActive ? 'inactive' : ''} ${isProcessing ? 'processing' : ''}`}
                  component="tr"
                >
                  <td className="user-name-cell">
                    <div className="user-avatar">
                      <Avatar
                        size="md"
                        selectedIconUrl={user.selectedIconUrl ? `${user.selectedIconUrl}?v=${(user.updatedAt || user.createdAt || '').toString()}` : null}
                        selectedIcon={user.selectedIcon}
                        profilePicture={user.profilePicture}
                        displayName={user.displayName || user.email.split('@')[0]}
                        email={user.email}
                        title={user.displayName || user.email}
                      />
                    </div>
                    <div className="user-name">
                      {user.displayName || user.email.split('@')[0]}
                    </div>
                  </td>
                  
                  <td className="user-email-cell">
                    <FiMail size={14} />
                    {user.email}
                  </td>

                  <td className="user-role-cell">
                    <span className={`role-badge ${getRoleDisplay(user.roles).class}`}>
                      {getRoleDisplay(user.roles).text}
                    </span>
                  </td>
                  
                  <td className="user-status-cell">
                    <ToggleButton
                      isActive={user.isActive}
                      onClick={canModifyUserAccess ? () => onToggleStatus(user._id, user.isActive) : undefined}
                      disabled={!canModifyUserAccess || isProcessing || isConfirming}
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
                    {isAdminUser || isOwnerUser ? (
                      <ToggleButton
                        isActive={user.adminActive}
                        onClick={canModifyAdminAccess && !isOwnerUser ? () => onToggleAdminStatus && onToggleAdminStatus(user._id, user.adminActive) : undefined}
                        disabled={!canModifyAdminAccess || isOwnerUser || isProcessing || isConfirming}
                        showLabel={false}
                        showIcon={false}
                        showDot={true}
                        size="sm"
                        className="access-toggle admin-access-toggle"
                        activeLabel="Active"
                        inactiveLabel="Inactive"
                      />
                    ) : (
                      <span className="na-badge">N/A</span>
                    )}
                  </td>
                  
                  <td className="user-created-cell">
                    <FiCalendar size={14} />
                    {formatDate(user.createdAt)} {formatTime(user.createdAt)}
                  </td>
                  
                  <td className="user-last-login-cell">
                    {user.lastLogin ? (
                      <>
                        <FiClock size={14} />
                        {formatDate(user.lastLogin)} {formatTime(user.lastLogin)}
                      </>
                    ) : (
                      <span className="no-login">Never</span>
                    )}
                  </td>
                  
                  <td className={`user-actions ${isConfirming ? 'show-confirmation' : ''}`}>
                    <div className="action-buttons">
                      {(currentUser?.roles?.includes('owner') ||
                       currentUser?._id === user._id) && (
                        <button
                          className="action-btn info-btn"
                          onClick={() => onUserInfo(user)}
                          disabled={isProcessing || isConfirming}
                          title="View User Info"
                        >
                          <FiInfo size={16} />
                        </button>
                      )}

                      {currentUser?.roles?.includes('owner') ? (
                        <>
                          {!user.roles?.includes('admin') && !user.roles?.includes('owner') && (
                            <button
                              className="action-btn promote-btn"
                              onClick={() => { setPromotingUser(user._id); setDemotingAdmin(null); setDeletingUser(null); }}
                              disabled={isProcessing || isConfirming}
                              title="Promote to Admin"
                            >
                              {isProcessing ? <div className="button-spinner"></div> : <FiShield size={16} />}
                            </button>
                          )}

                          {user.roles?.includes('admin') && !user.roles?.includes('owner') && (
                            <button
                              className="action-btn demote-btn"
                              onClick={() => { setDemotingAdmin(user._id); setPromotingUser(null); setDeletingUser(null); }}
                              disabled={isProcessing || isConfirming}
                              title="Revoke Admin Access"
                            >
                              {isProcessing ? <div className="button-spinner"></div> : <CrossedShieldIcon size={16} />}
                            </button>
                          )}

                          {!user.roles?.includes('owner') && (
                            <button
                              className="action-btn delete-btn"
                              onClick={() => { setDeletingUser(user._id); setPromotingUser(null); setDemotingAdmin(null); }}
                              disabled={isProcessing || isConfirming}
                              title="Delete User"
                            >
                              {isProcessing ? <div className="button-spinner"></div> : <FiTrash2 size={16} />}
                            </button>
                          )}
                        </>
                      ) : (
                        <>
                          {/* Admins can only delete non-admin, non-owner users */}
                          {(currentUser?.roles?.includes('admin') && !currentUser?.roles?.includes('owner')) &&
                           !user.roles?.includes('owner') && !user.roles?.includes('admin') && (
                            <button
                              className="action-btn delete-btn"
                              onClick={() => { setDeletingUser(user._id); setPromotingUser(null); setDemotingAdmin(null); }}
                              disabled={isProcessing || isConfirming}
                              title="Delete User"
                            >
                              {isProcessing ? <div className="button-spinner"></div> : <FiTrash2 size={16} />}
                            </button>
                          )}
                        </>
                      )}
                    </div>

                    {isPromoting && (
                      <div className="action-confirmation with-question">
                        <span className="confirmation-question">Promote?</span>
                        <div className="confirmation-buttons">
                          <button
                            className="action-btn confirm-btn"
                            onClick={() => { onPromoteToAdmin(user._id); setPromotingUser(null); }}
                            disabled={isProcessing}
                            title="Confirm Promotion"
                          >
                            ✓
                          </button>
                          <button
                            className="action-btn cancel-btn"
                            onClick={() => setPromotingUser(null)}
                            disabled={isProcessing}
                            title="Cancel Promotion"
                          >
                            <FiX size={16} />
                          </button>
                        </div>
                      </div>
                    )}

                    {isDemoting && (
                      <div className="action-confirmation with-question">
                        <span className="confirmation-question">Demote?</span>
                        <div className="confirmation-buttons">
                          <button
                            className="action-btn confirm-btn"
                            onClick={() => { onDemoteAdmin(user._id); setDemotingAdmin(null); }}
                            disabled={isProcessing}
                            title="Confirm Demotion"
                          >
                            ✓
                          </button>
                          <button
                            className="action-btn cancel-btn"
                            onClick={() => setDemotingAdmin(null)}
                            disabled={isProcessing}
                            title="Cancel Demotion"
                          >
                            <FiX size={16} />
                          </button>
                        </div>
                      </div>
                    )}

                    {isDeleting && (
                      <div className="action-confirmation with-question">
                        <span className="confirmation-question">Delete?</span>
                        <div className="confirmation-buttons">
                          <button
                            className="action-btn confirm-delete-btn"
                            onClick={() => { onDelete(user._id); setDeletingUser(null); }}
                            disabled={isProcessing}
                            title="Confirm Deletion"
                          >
                            ✓
                          </button>
                          <button
                            className="action-btn cancel-delete-btn"
                            onClick={() => setDeletingUser(null)}
                            disabled={isProcessing}
                            title="Cancel Deletion"
                          >
                            <FiX size={16} />
                          </button>
                        </div>
                      </div>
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

export default UserList;
