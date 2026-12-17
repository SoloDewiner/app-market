import React, { useState, useRef, useEffect, useLayoutEffect } from 'react';
import { createPortal } from 'react-dom';
import './Hint.css';

const VIEWPORT_PADDING = 16;

const normalizePosition = (position) => {
  if (position === 'top-right') {
    return 'top';
  }
  return position;
};

const Hint = ({ text, children, position = 'top' }) => {
  const [isVisible, setIsVisible] = useState(false);
  const [computedPosition, setComputedPosition] = useState(normalizePosition(position));
  const [tooltipStyle, setTooltipStyle] = useState({ top: 0, left: 0 });
  const tooltipRef = useRef(null);
  const containerRef = useRef(null);

  useEffect(() => {
    setComputedPosition(normalizePosition(position));
  }, [position]);

  useLayoutEffect(() => {
    if (!isVisible || !tooltipRef.current || !containerRef.current) {
      return undefined;
    }

    const updatePlacement = () => {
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
      const OFFSET = 0;

      let nextPosition = 'right';
      let top = triggerRect.top;
      let left = triggerRect.right + OFFSET;

      if (left > horizontalMax) {
        const leftCandidate = triggerRect.left - tooltipRect.width - OFFSET;
        if (leftCandidate >= VIEWPORT_PADDING) {
          left = leftCandidate;
          nextPosition = 'left';
        } else {
          left = clamp(leftCandidate, VIEWPORT_PADDING, horizontalMax);
        }
      }

      top = clamp(top, VIEWPORT_PADDING, verticalMax);
      left = clamp(left, VIEWPORT_PADDING, horizontalMax);

      setComputedPosition(nextPosition);
      setTooltipStyle({ top, left });
    };

    updatePlacement();
    window.addEventListener('scroll', updatePlacement, true);
    window.addEventListener('resize', updatePlacement);

    return () => {
      window.removeEventListener('scroll', updatePlacement, true);
      window.removeEventListener('resize', updatePlacement);
    };
  }, [isVisible, position, text]);

  const showHint = () => setIsVisible(true);
  const hideHint = () => {
    setIsVisible(false);
  };

  const portalTarget = typeof document !== 'undefined' ? document.body : null;

  return (
    <div className="hint-container" ref={containerRef}>
      <div
        className="hint-trigger"
        onMouseEnter={showHint}
        onMouseLeave={hideHint}
        onFocus={showHint}
        onBlur={hideHint}
      >
        {children}
      </div>
      {isVisible && portalTarget && createPortal(
        <div
          className={`hint-tooltip hint-tooltip--${computedPosition}`}
          ref={tooltipRef}
          style={{
            position: 'fixed',
            top: `${tooltipStyle.top}px`,
            left: `${tooltipStyle.left}px`
          }}
        >
          <div className="hint-tooltip__content">
            {text}
          </div>
          <div className="hint-tooltip__arrow"></div>
        </div>,
        portalTarget
      )}
    </div>
  );
};

export default Hint;
