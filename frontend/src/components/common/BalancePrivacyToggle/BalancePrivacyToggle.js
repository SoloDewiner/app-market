import React from 'react';
import { motion } from 'framer-motion';
import { FiEye, FiEyeOff } from 'react-icons/fi';
import PropTypes from 'prop-types';
import './BalancePrivacyToggle.css';

const BalancePrivacyToggle = ({
  isHidden,
  onToggle,
  disabled = false,
  className = '',
  variant = 'subtle',
  size = 18
}) => {
  const buttonClassName = [
    'balance-privacy-toggle',
    `balance-privacy-toggle--${variant}`,
    isHidden ? 'balance-privacy-toggle--hidden' : '',
    className
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <motion.button
      type="button"
      className={buttonClassName}
      onClick={onToggle}
      disabled={disabled}
      initial={{ opacity: 0, scale: 0.85 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.18, ease: 'easeOut' }}
      whileHover={!disabled ? { scale: 1.05 } : {}}
      whileTap={!disabled ? { scale: 0.95 } : {}}
      aria-label={isHidden ? 'Show balance' : 'Hide balance'}
      title={isHidden ? 'Show balance' : 'Hide balance'}
    >
      {isHidden ? <FiEye size={size} /> : <FiEyeOff size={size} />}
    </motion.button>
  );
};

BalancePrivacyToggle.propTypes = {
  isHidden: PropTypes.bool.isRequired,
  onToggle: PropTypes.func.isRequired,
  disabled: PropTypes.bool,
  className: PropTypes.string,
  variant: PropTypes.oneOf(['subtle', 'glass']),
  size: PropTypes.number
};

export default BalancePrivacyToggle;
