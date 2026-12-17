import React from 'react';
import './AnimatedIcon.css';

const AnimatedIcon = ({ variant = 'success' }) => {
  return (
    <div className={`circular-loader ${variant}`}>
      {variant === 'success' ? (
        <div className="checkmark"></div>
      ) : (
        <div className="crossmark"></div>
      )}
    </div>
  );
};

export default AnimatedIcon;
