import React, { useState, useRef, useEffect, useLayoutEffect } from 'react';
import { createPortal } from 'react-dom';
import './SubscriptionUsersPopup.css';

const VIEWPORT_PADDING = 12;

const SubscriptionUsersPopup = ({ productId, count, token }) => {
  const [isVisible, setIsVisible] = useState(false);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const containerRef = useRef(null);
  const tooltipRef = useRef(null);
  const [coords, setCoords] = useState({ top: 0, left: 0 });
  const [preferredSide, setPreferredSide] = useState('right');
  const hideTimeoutRef = useRef(null);

  const portalTarget = typeof document !== 'undefined' ? document.body : null;

  const fetchUsers = async () => {
    if (users.length > 0) return;

    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/products/${productId}/subscription-users`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        setUsers(data.users || []);
      } else {
        setError('Failed to load users');
      }
    } catch (err) {
      console.error('Error fetching subscription users:', err);
      setError('Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  useLayoutEffect(() => {
    if (!isVisible || !tooltipRef.current || !containerRef.current) {
      return undefined;
    }

    const updatePosition = () => {
      if (!tooltipRef.current || !containerRef.current) {
        return;
      }

      const triggerRect = containerRef.current.getBoundingClientRect();
      const tooltipRect = tooltipRef.current.getBoundingClientRect();
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;

      const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
      const horizontalMax = viewportWidth - VIEWPORT_PADDING - tooltipRect.width;
      const verticalMax = viewportHeight - VIEWPORT_PADDING - tooltipRect.height;

      let top = triggerRect.top;
      let left = triggerRect.right;
      let side = 'right';

      if (left + tooltipRect.width > viewportWidth - VIEWPORT_PADDING) {
        const leftCandidate = triggerRect.left - tooltipRect.width;
        if (leftCandidate >= VIEWPORT_PADDING) {
          left = leftCandidate;
          side = 'left';
        } else {
          left = clamp(leftCandidate, VIEWPORT_PADDING, horizontalMax);
        }
      }

      top = clamp(top, VIEWPORT_PADDING, verticalMax);

      setPreferredSide(side);
      setCoords({ top, left });
    };

    updatePosition();
    window.addEventListener('scroll', updatePosition, true);
    window.addEventListener('resize', updatePosition);

    return () => {
      window.removeEventListener('scroll', updatePosition, true);
      window.removeEventListener('resize', updatePosition);
    };
  }, [isVisible]);

  const clearHideTimeout = () => {
    if (hideTimeoutRef.current) {
      clearTimeout(hideTimeoutRef.current);
      hideTimeoutRef.current = null;
    }
  };

  const openTooltip = () => {
    clearHideTimeout();
    setIsVisible(true);
    fetchUsers();
  };

  const scheduleHideTooltip = () => {
    clearHideTimeout();
    hideTimeoutRef.current = setTimeout(() => {
      setIsVisible(false);
    }, 120);
  };

  useEffect(() => () => clearHideTimeout(), []);

  if (count === 0) {
    return <span className="subscription-count-text">{count}</span>;
  }

  return (
    <div className="subscription-users-container" ref={containerRef}>
      <button
        className="subscription-count-button"
        onMouseEnter={openTooltip}
        onMouseLeave={scheduleHideTooltip}
        onFocus={openTooltip}
        onBlur={scheduleHideTooltip}
      >
        {count}
      </button>
      {isVisible && portalTarget && createPortal(
        <div
          className={`subscription-users-tooltip subscription-users-tooltip--${preferredSide}${document.querySelector('.dashboard[data-theme="dark"]') || document.documentElement.getAttribute('data-theme') === 'dark' ? ' dark-mode' : ''}`}
          ref={tooltipRef}
          style={{
            position: 'fixed',
            top: `${coords.top}px`,
            left: `${coords.left}px`
          }}
          onMouseEnter={clearHideTimeout}
          onMouseLeave={scheduleHideTooltip}
        >
          <div className="subscription-users-tooltip__header">
            <h4>Subscribers ({count})</h4>
          </div>
          <div className="subscription-users-tooltip__content">
            {loading && (
              <div className="subscription-users-tooltip__loading">
                <div className="subscription-users-tooltip__spinner"></div>
                <span>Loading...</span>
              </div>
            )}
            {error && (
              <div className="subscription-users-tooltip__error">
                {error}
              </div>
            )}
            {!loading && !error && users.length === 0 && (
              <div className="subscription-users-tooltip__empty">
                No subscribers found
              </div>
            )}
            {!loading && !error && users.length > 0 && (
              <ul className="subscription-users-tooltip__list">
                {users.map((user) => (
                  <li key={user._id} className="subscription-users-tooltip__item">
                    <div className="subscription-users-tooltip__info">
                      <span className="subscription-users-tooltip__name">
                        {user.displayName || user.email || 'Unknown subscriber'}
                      </span>
                      <span className="subscription-users-tooltip__email">
                        {user.email || 'No email available'}
                      </span>
                    </div>
                    <span className={`subscription-users-tooltip__status ${user.status}`}>
                      {user.status}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>,
        portalTarget
      )}
    </div>
  );
};

export default SubscriptionUsersPopup;
