import React from 'react';
import { motion } from 'framer-motion';

const SubscriptionStatsCard = ({ icon: Icon, title, value, subValue, color = 'primary' }) => {
  return (
    <motion.div 
      className={`stat-compact stat-${color}`}
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.3 }}
    >
      <div className="stat-icon">
        <Icon size={18} />
      </div>
      <div className="stat-content">
        <div className="stat-label">{title}</div>
        <div className="stat-value">{value}</div>
        {subValue && <div className="stat-subvalue">{subValue}</div>}
      </div>
    </motion.div>
  );
};

export default SubscriptionStatsCard;
