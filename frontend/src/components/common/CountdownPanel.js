import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import AnimatedIcon from './AnimatedIcon';
import './CountdownPanel.css';

const CountdownPanel = ({ 
  title, 
  message, 
  initialCount = 3, 
  onCountdownComplete, 
  variant = 'success', // 'success' or 'error'
  showIcon = true 
}) => {
  const [countdown, setCountdown] = useState(initialCount);

  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => {
        setCountdown(prev => {
          if (prev <= 1) {
            if (onCountdownComplete) {
              onCountdownComplete();
            }
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      return () => clearTimeout(timer);
    }
  }, [countdown, onCountdownComplete]);

  return (
    <motion.div
      className="countdown-panel"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      {showIcon && (
        <div className="countdown-animation">
          <AnimatedIcon variant={variant} />
        </div>
      )}
      <h2 className={variant}>{title}</h2>
      <p>{message.replace('{countdown}', countdown)}</p>
    </motion.div>
  );
};

export default CountdownPanel;
