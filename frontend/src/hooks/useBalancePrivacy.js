import { useState, useEffect } from 'react';

export const useBalancePrivacy = () => {
  const [isBalanceHidden, setIsBalanceHidden] = useState(() => {
    // Initialize from localStorage, default to false (balance visible)
    const stored = localStorage.getItem('balancePrivacy');
    return stored ? JSON.parse(stored) : false;
  });

  // Save to localStorage whenever state changes
  useEffect(() => {
    localStorage.setItem('balancePrivacy', JSON.stringify(isBalanceHidden));
  }, [isBalanceHidden]);

  const toggleBalancePrivacy = () => {
    setIsBalanceHidden(prev => !prev);
  };

  return {
    isBalanceHidden,
    toggleBalancePrivacy
  };
};
