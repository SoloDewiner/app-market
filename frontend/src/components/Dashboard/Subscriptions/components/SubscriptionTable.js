import React from 'react';
import { FiEye, FiSettings, FiX } from 'react-icons/fi';

const SubscriptionTable = ({ 
  subscriptions, 
  loading, 
  sortConfig, 
  handleSort, 
  getStatusBadge,
  formatDate,
  formatBillingCycle,
  handleViewDetails,
  handleShowCancelConfirm
}) => {
  return (
    <div className="subscriptions-table-container">
      <div className="subscriptions-table-wrapper">
        <table className="subscriptions-table">
        <thead>
          <tr>
            <th onClick={() => handleSort('productId.name')} className="sortable">
              Product
              {sortConfig.key === 'productId.name' && (
                <span className="sort-indicator">{sortConfig.direction === 'asc' ? '↑' : '↓'}</span>
              )}
            </th>
            <th onClick={() => handleSort('planId.name')} className="sortable">
              Plan
              {sortConfig.key === 'planId.name' && (
                <span className="sort-indicator">{sortConfig.direction === 'asc' ? '↑' : '↓'}</span>
              )}
            </th>
            <th onClick={() => handleSort('status')} className="sortable">
              Status
              {sortConfig.key === 'status' && (
                <span className="sort-indicator">{sortConfig.direction === 'asc' ? '↑' : '↓'}</span>
              )}
            </th>
            <th onClick={() => handleSort('billing.billingCycle')} className="sortable">
              Billing Cycle
              {sortConfig.key === 'billing.billingCycle' && (
                <span className="sort-indicator">{sortConfig.direction === 'asc' ? '↑' : '↓'}</span>
              )}
            </th>
            <th onClick={() => handleSort('billing.amount')} className="sortable">
              Amount
              {sortConfig.key === 'billing.amount' && (
                <span className="sort-indicator">{sortConfig.direction === 'asc' ? '↑' : '↓'}</span>
              )}
            </th>
            <th onClick={() => handleSort('startDate')} className="sortable">
              Start Date
              {sortConfig.key === 'startDate' && (
                <span className="sort-indicator">{sortConfig.direction === 'asc' ? '↑' : '↓'}</span>
              )}
            </th>
            <th onClick={() => handleSort('endDate')} className="sortable">
              End Date
              {sortConfig.key === 'endDate' && (
                <span className="sort-indicator">{sortConfig.direction === 'asc' ? '↑' : '↓'}</span>
              )}
            </th>
            <th>Next Billing</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <tr>
              <td colSpan="9" style={{ textAlign: 'center', padding: '40px' }}>
                <div className="loading-spinner"></div>
                <p>Loading subscriptions...</p>
              </td>
            </tr>
          ) : subscriptions.length === 0 ? (
            <tr>
              <td colSpan="9" style={{ textAlign: 'center', padding: '40px' }}>
                No subscriptions found. Click "Buy Subscription" to browse available products.
              </td>
            </tr>
          ) : (
            subscriptions.map((subscription) => (
              <tr key={subscription._id}>
                <td>
                  <div className="product-info">
                    {subscription.productId?.icon && (
                      <img 
                        src={subscription.productId.icon} 
                        alt={subscription.productId.name} 
                        className="product-icon-small"
                      />
                    )}
                    <span className="product-name">{subscription.productId?.name || 'Unknown Product'}</span>
                  </div>
                </td>
                <td>{subscription.planId?.name || 'Unknown Plan'}</td>
                <td>{getStatusBadge(subscription.status)}</td>
                <td>{formatBillingCycle(subscription.billing?.billingCycle)}</td>
                <td className="subscription-amount">
                  ${subscription.billing?.amount?.toFixed(2) || '0.00'}
                </td>
                <td>{formatDate(subscription.startDate)}</td>
                <td>{formatDate(subscription.endDate)}</td>
                <td>{formatDate(subscription.billing?.nextBillingDate)}</td>
                <td>
                  <div className="subscription-actions">
                    <button 
                      className="btn-view" 
                      title="View Details"
                      onClick={() => handleViewDetails(subscription._id)}
                    >
                      <FiEye size={16} />
                    </button>
                    {/* Only show cancel button for recurring subscriptions (not one-time purchases) */}
                    {['active', 'trial'].includes(subscription.status) && 
                     subscription.billing?.billingCycle !== 'one_time' && (
                      <button 
                        className="btn-cancel" 
                        title="Cancel Subscription"
                        onClick={() => handleShowCancelConfirm(subscription)}
                      >
                        <FiX size={16} />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))
          )}
        </tbody>
        </table>
      </div>
    </div>
  );
};

export default SubscriptionTable;
