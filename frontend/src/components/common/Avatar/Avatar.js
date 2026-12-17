import React from 'react';
import './Avatar.css';

/*
  Reusable Avatar component
  Props:
  - size: 'sm' | 'md' | 'lg' (default 'md')
  - selectedIcon: emoji string or null
  - profilePicture: image URL or null
  - displayName: used to derive initial when no icon/picture
  - email: optional fallback for initial
*/
const Avatar = ({ size = 'md', selectedIconUrl, selectedIcon, profilePicture, displayName, email, title }) => {
  const getInitial = () => {
    const base = displayName || email || '';
    return base ? base.charAt(0).toUpperCase() : '?';
  };

  const hasImage = !!selectedIconUrl || !!profilePicture;
  const isFallback = !hasImage; // emoji or initials
  const containerClass = `avatar avatar-${size} ${isFallback ? 'avatar--fallback' : ''}`;

  return (
    <div className={containerClass} title={title}>
      {selectedIconUrl ? (
        // eslint-disable-next-line jsx-a11y/img-redundant-alt
        <img src={selectedIconUrl} alt="Profile icon" className="avatar-img" />
      ) : selectedIcon ? (
        <span className="avatar-emoji" role="img" aria-label="icon">{selectedIcon}</span>
      ) : profilePicture ? (
        // eslint-disable-next-line jsx-a11y/img-redundant-alt
        <img src={profilePicture} alt="Profile image" className="avatar-img" />
      ) : (
        <span className="avatar-initial">{getInitial()}</span>
      )}
    </div>
  );
};

export default Avatar;
