import React from 'react';
import './Card.css';

/**
 * Reusable Card Component with glassmorphism effect
 * 
 * @param {React.ReactNode} children - Card content
 * @param {string} variant - Card style variant: 'default', 'elevated', 'flat', 'bordered'
 * @param {string} padding - Padding size: 'none', 'sm', 'md', 'lg'
 * @param {boolean} hover - Whether card has hover effect
 * @param {boolean} clickable - Whether card is clickable
 * @param {function} onClick - Click handler
 * @param {string} className - Additional CSS classes
 * @param {React.ReactNode} header - Card header content
 * @param {React.ReactNode} footer - Card footer content
 */
const Card = ({
  children,
  variant = 'default',
  padding = 'md',
  hover = false,
  clickable = false,
  onClick,
  className = '',
  header = null,
  footer = null,
  ...rest
}) => {
  const cardClasses = [
    'card',
    `card-${variant}`,
    `card-padding-${padding}`,
    hover && 'card-hover',
    clickable && 'card-clickable',
    className
  ].filter(Boolean).join(' ');

  const handleClick = (e) => {
    if (clickable && onClick) {
      onClick(e);
    }
  };

  return (
    <div
      className={cardClasses}
      onClick={handleClick}
      role={clickable ? 'button' : undefined}
      tabIndex={clickable ? 0 : undefined}
      {...rest}
    >
      {header && <div className="card-header">{header}</div>}
      <div className="card-body">{children}</div>
      {footer && <div className="card-footer">{footer}</div>}
    </div>
  );
};

export default Card;
