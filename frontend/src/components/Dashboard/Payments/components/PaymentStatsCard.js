import React from 'react';
import { FiDollarSign, FiTrendingUp } from 'react-icons/fi';

const PaymentStatsCard = ({ stats, userBalance }) => {
  return (
    <div className="stats-compact">
      <div className="stat-compact">
        <span className="stat-compact-label">Balance:</span>
        <span className="stat-compact-value">${userBalance.toFixed(2)}</span>
      </div>
      <div className="stat-compact">
        <span className="stat-compact-label">Total Processed:</span>
        <span className="stat-compact-value">${stats.completedAmount?.toFixed(2) || '0.00'}</span>
      </div>
      <div className="stat-compact">
        <span className="stat-compact-label">Pending:</span>
        <span className="stat-compact-value">${stats.pendingAmount?.toFixed(2) || '0.00'}</span>
      </div>
      <div className="stat-compact">
        <span className="stat-compact-label">Total Transactions:</span>
        <span className="stat-compact-value">{stats.totalTransactions || 0}</span>
      </div>
    </div>
  );
};

export default PaymentStatsCard;
