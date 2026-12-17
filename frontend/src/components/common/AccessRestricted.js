import React from 'react';
import { motion } from 'framer-motion';
import AnimatedIcon from './AnimatedIcon';
import './AccessRestricted.css';

const AccessRestricted = ({ 
  title = "Access Restricted", 
  message = "Your admin access is currently inactive or limited.",
  showIcon = true 
}) => {
  return (
    <motion.div
      className="access-restricted-container"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <div className="access-restricted-panel">
        {showIcon && (
          <div className="restricted-animation">
            <AnimatedIcon variant="error" />
          </div>
        )}
        <h2 className="error">{title}</h2>
        <p>{message}</p>
      </div>
    </motion.div>
  );
};

export default AccessRestricted;
