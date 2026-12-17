import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import Avatar from '../../../common/Avatar/Avatar';
import StatusIndicator from '../../../common/StatusIndicator/StatusIndicator';
import { FiUser, FiSave, FiX } from 'react-icons/fi';
import RefreshButton from '../../../common/RefreshButton/RefreshButton';

const ProfileSection = ({
  profileData,
  isEditing,
  setIsEditing,
  handleProfileChange,
  handleSaveProfile,
  handleCancelEdit,
  handleSelectIcon,
  handleManualRefresh,
  refreshing,
  user
}) => {
  const [icons, setIcons] = useState([]); // array of { id, url? , emoji? }
  const [iconsLoading, setIconsLoading] = useState(false);
  const [iconsError, setIconsError] = useState('');
  const hasFetchedIconsRef = React.useRef(false);

  useEffect(() => {
    let isMounted = true;
    const fetchIcons = async () => {
      // Prevent double-fetch
      if (hasFetchedIconsRef.current) return;
      hasFetchedIconsRef.current = true;
      
      setIconsLoading(true);
      setIconsError('');
      try {
        const token = localStorage.getItem('authToken');
        const res = await fetch('/api/auth/profile-icons', {
          headers: token ? { Authorization: `Bearer ${token}` } : {}
        });
        if (!res.ok) {
          throw new Error('Failed to load icons');
        }
        const data = await res.json();
        if (isMounted) setIcons(Array.isArray(data.icons) ? data.icons : []);
      } catch (e) {
        if (isMounted) setIconsError('Failed to load icons');
      } finally {
        if (isMounted) setIconsLoading(false);
      }
    };
    fetchIcons();
    return () => { isMounted = false; };
  }, []);

  const getInitialLetter = () => {
    const name = profileData.displayName || profileData.email || '';
    return name ? name.charAt(0).toUpperCase() : '?';
  };

  return (
    <motion.div 
      className="account-section"
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.5 }}
    >
      <div className="section-header">
        <h2>Profile Information</h2>
        <div className="section-actions">
          <RefreshButton
            onRefresh={handleManualRefresh}
            size={16}
            showLabel={true}
            label="Refresh"
            title="Refresh account data"
          />
          {!isEditing ? (
            <button 
              className="btn-edit"
              onClick={() => setIsEditing(true)}
            >
              Edit Profile
            </button>
          ) : (
            <div className="edit-actions">
              <button 
                className="btn-save"
                onClick={handleSaveProfile}
              >
                <FiSave size={16} />
                Save Changes
              </button>
              <button 
                className="btn-cancel"
                onClick={handleCancelEdit}
              >
                <FiX size={16} />
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>
      
      <div className="profile-content">
        <div className="profile-picture-section">
          <div className="profile-picture-container">
            <Avatar 
              size="lg"
              selectedIconUrl={profileData.selectedIconUrl}
              selectedIcon={profileData.selectedIcon}
              profilePicture={profileData.profilePicture}
              displayName={profileData.displayName}
              email={profileData.email}
              title="Profile icon"
            />
          </div>
          
          <div className="profile-name">
            <h3>{profileData.displayName}</h3>
            <p className="profile-email">{profileData.email}</p>
          </div>
        </div>
        
        <div className="profile-details">
          {isEditing && (
            <div className="detail-row">
              <label>Profile Icon</label>
              <div className="icon-grid">
                <button
                  type="button"
                  className={`icon-item none ${(!profileData.selectedIcon && !profileData.selectedIconId) ? 'selected' : ''}`}
                  onClick={() => handleSelectIcon(null)}
                  title="No icon (use initial)"
                >
                  <FiUser />
                </button>
                {iconsLoading && <span>Loading icons...</span>}
                {iconsError && <span className="error-text">{iconsError}</span>}
                {!iconsLoading && !iconsError && icons.map((ic) => {
                  // Normalize icon record
                  const key = ic.id || ic.emoji || String(ic);
                  const isSelected = (ic.id && profileData.selectedIconId === ic.id) || (ic.emoji && profileData.selectedIcon === ic.emoji);
                  return (
                    <button
                      key={key}
                      type="button"
                      className={`icon-item ${isSelected ? 'selected' : ''}`}
                      onClick={() => handleSelectIcon(ic.url ? { id: ic.id, url: ic.url } : (ic.emoji || null))}
                      title={ic.id || ic.emoji || 'icon'}
                    >
                      {ic.url ? (
                        // eslint-disable-next-line jsx-a11y/img-redundant-alt
                        <img src={ic.url} alt="Icon" className="icon-thumb" />
                      ) : (
                        <span role="img" aria-label="icon">{ic.emoji}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="detail-row">
            <label>Display Name</label>
            {isEditing ? (
              <input
                type="text"
                name="displayName"
                value={profileData.displayName}
                onChange={handleProfileChange}
                className="profile-input"
              />
            ) : (
              <p>{profileData.displayName}</p>
            )}
          </div>
          
          <div className="detail-row">
            <label>Email Address</label>
            {isEditing ? (
              <input
                type="email"
                name="email"
                value={profileData.email}
                onChange={handleProfileChange}
                className="profile-input"
                disabled
              />
            ) : (
              <p>{profileData.email}</p>
            )}
            <p className="detail-note">Email address cannot be changed</p>
          </div>
          
          <div className="detail-row">
            <label>Account Roles</label>
            <div className="roles-container">
              {user?.roles?.map((role, index) => (
                <span key={index} className="role-badge">
                  {role}
                </span>
              ))}
            </div>
          </div>
          
          <div className="detail-row">
            <label>Account Status</label>
            <div className="status-container">
              <StatusIndicator
                status={user?.isActive ? 'enabled' : 'disabled'}
                text={`User Access: ${user?.isActive ? 'Active' : 'Inactive'}`}
                size="medium"
              />
              
              {(user?.roles?.includes('admin') || user?.roles?.includes('owner')) && (
                <StatusIndicator
                  status={user?.adminActive ? 'enabled' : 'disabled'}
                  text={`Admin Access: ${user?.adminActive ? 'Active' : 'Inactive'}`}
                  size="medium"
                />
              )}
            </div>
          </div>
          
          <div className="detail-row">
            <label>Member Since</label>
            <p>{user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'Unknown'}</p>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default ProfileSection;
