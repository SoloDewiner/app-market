import React from 'react';
import { FiEye, FiDownload, FiDollarSign } from 'react-icons/fi';

const PaymentTable = ({ 
  payments, 
  loading, 
  sortConfig, 
  handleSort, 
  getStatusBadge, 
  getTypeBadge, 
  formatInvoiceId, 
  formatDateTime, 
  isPendingStatus,
  handlePayInvoice,
  handleViewInvoice,
  handleDownloadReceipt
}) => {
  return (
    <div className="payments-table">
      <table>
        <thead>
          <tr>
            <th onClick={() => handleSort('orderNumber')} className="sortable">
              Invoice ID
              {sortConfig.key === 'orderNumber' && (
                <span className="sort-indicator">{sortConfig.direction === 'asc' ? '↑' : '↓'}</span>
              )}
            </th>
            <th onClick={() => handleSort('createdAt')} className="sortable">
              Date
              {sortConfig.key === 'createdAt' && (
                <span className="sort-indicator">{sortConfig.direction === 'asc' ? '↑' : '↓'}</span>
              )}
            </th>
            <th onClick={() => handleSort('type')} className="sortable">
              Type
              {sortConfig.key === 'type' && (
                <span className="sort-indicator">{sortConfig.direction === 'asc' ? '↑' : '↓'}</span>
              )}
            </th>
            <th>Method</th>
            <th>Description</th>
            <th onClick={() => handleSort('sourceAmount')} className="sortable">
              Amount
              {sortConfig.key === 'sourceAmount' && (
                <span className="sort-indicator">{sortConfig.direction === 'asc' ? '↑' : '↓'}</span>
              )}
            </th>
            <th onClick={() => handleSort('status')} className="sortable">
              Status
              {sortConfig.key === 'status' && (
                <span className="sort-indicator">{sortConfig.direction === 'asc' ? '↑' : '↓'}</span>
              )}
            </th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <tr>
              <td colSpan="8" style={{ textAlign: 'center', padding: '40px' }}>
                <div className="loading-spinner"></div>
                <p>Loading invoices...</p>
              </td>
            </tr>
          ) : payments.length === 0 ? (
            <tr>
              <td colSpan="8" style={{ textAlign: 'center', padding: '40px' }}>
                No invoices found. Create your first invoice by adding funds above.
              </td>
            </tr>
          ) : (
            payments.map((payment) => (
              <tr key={payment._id}>
                <td className="invoice-id" title={payment.orderNumber || payment.transactionId}>
                  {formatInvoiceId(payment.orderNumber, payment.transactionId)}
                </td>
                <td>{formatDateTime(payment.createdAt)}</td>
                <td>{getTypeBadge(payment.type)}</td>
                <td>{payment.method}</td>
                <td className="payment-description">{payment.description}</td>
                <td className={`payment-amount ${payment.type === 'refund' ? 'negative' : 'positive'}`}>
                  ${payment.sourceAmount.toFixed(2)}
                </td>
                <td>{getStatusBadge(payment.status)}</td>
                <td>
                  <div className="payment-actions">
                    {isPendingStatus(payment.status) && (
                      <button
                        className="btn-pay"
                        title="Pay invoice"
                        onClick={() => handlePayInvoice(payment)}
                      >
                        <FiDollarSign size={16} />
                      </button>
                    )}
                    <button 
                      className="btn-view" 
                      title="View Invoice"
                      onClick={() => handleViewInvoice(payment._id)}
                    >
                      <FiEye size={16} />
                    </button>
                    <button 
                      className="btn-download" 
                      title="Download Receipt"
                      onClick={() => handleDownloadReceipt(payment)}
                    >
                      <FiDownload size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
};

export default PaymentTable;
