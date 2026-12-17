import React from 'react';
import { motion } from 'framer-motion';
import { FiCreditCard, FiX, FiDollarSign, FiExternalLink } from 'react-icons/fi';

const InvoiceDetailsModal = ({ 
  showModal, 
  selectedInvoice, 
  getStatusBadge, 
  formatDateTime, 
  isPendingStatus,
  handlePayInvoice,
  handleClose 
}) => {
  if (!showModal || !selectedInvoice) return null;

  const formatInvoiceId = (orderNumber, fallback) => {
    if (orderNumber) {
      return orderNumber.replace(/^ORD-/, 'INV-');
    }
    return fallback || '—';
  };

  return (
    <motion.div
      className="modal-overlay"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={handleClose}
    >
      <motion.div
        className="modal-content modal-invoice"
        initial={{ y: 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 40, opacity: 0 }}
        transition={{ duration: 0.3 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h3><FiCreditCard /> Invoice Details</h3>
          <button 
            className="modal-close-btn"
            onClick={handleClose}
          >
            <FiX size={20} />
          </button>
        </div>
        <div className="modal-body">
          <div className="invoice-details-split">
            <div className="invoice-info-column">
              <h4 className="invoice-section-title">Transaction Info</h4>
              <div className="invoice-row">
                <span className="invoice-label">Invoice ID:</span>
                <span className="invoice-value transaction-id">{formatInvoiceId(selectedInvoice.orderNumber, selectedInvoice.transactionId)}</span>
              </div>
              <div className="invoice-row">
                <span className="invoice-label">Transaction ID:</span>
                <span className="invoice-value transaction-id" title={selectedInvoice.transactionId}>
                  {selectedInvoice.transactionId.substring(0, 12)}...
                </span>
              </div>
              <div className="invoice-row">
                <span className="invoice-label">Status:</span>
                <span className="invoice-value">{getStatusBadge(selectedInvoice.status)}</span>
              </div>
              <div className="invoice-row">
                <span className="invoice-label">Created:</span>
                <span className="invoice-value">{formatDateTime(selectedInvoice.createdAt || selectedInvoice.expireAt)}</span>
              </div>
              <div className="invoice-row">
                <span className="invoice-label">Expires:</span>
                <span className="invoice-value">{formatDateTime(selectedInvoice.expireAt)}</span>
              </div>
              
              {selectedInvoice.walletHash && (
                <div className="invoice-row wallet-row">
                  <span className="invoice-label">Wallet:</span>
                  <span className="invoice-value wallet-address">
                    {selectedInvoice.walletHash.substring(0, 16)}...
                  </span>
                </div>
              )}
            </div>

            <div className="invoice-financial-column">
              <h4 className="invoice-section-title">Financial Details</h4>
              <div className="financial-card">
                <div className="invoice-row">
                  <span className="invoice-label">Amount:</span>
                  <span className="invoice-value">${selectedInvoice.amount?.toFixed(2) || selectedInvoice.sourceAmount?.toFixed(2)}</span>
                </div>
                <div className="invoice-row total-row">
                  <span className="invoice-label">Total:</span>
                  <span className="invoice-value highlight">${selectedInvoice.totalAmount?.toFixed(2)}</span>
                </div>
                <div className="invoice-row crypto-row">
                  <span className="invoice-label">Crypto:</span>
                  <span className="invoice-value">{selectedInvoice.cryptoAmount} {selectedInvoice.cryptoCurrency}</span>
                </div>
              </div>

              {selectedInvoice.qrCode && (
                <div className="invoice-qr compact">
                  <img src={selectedInvoice.qrCode} alt="Payment QR Code" />
                  <p>Scan to pay</p>
                </div>
              )}
            </div>
          </div>
        </div>
        <div className="modal-footer">
          <button 
            className="btn-modal-cancel"
            onClick={handleClose}
          >
            Close
          </button>
          {isPendingStatus(selectedInvoice.status) && (
            <button
              className="btn-modal-pay"
              onClick={() => handlePayInvoice(selectedInvoice)}
            >
              <FiDollarSign size={16} />
              Pay Invoice
            </button>
          )}
          {selectedInvoice.invoiceUrl && (
            <a
              href={selectedInvoice.invoiceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-modal-confirm"
            >
              <FiExternalLink size={16} />
              Open Payment Page
            </a>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
};

export default InvoiceDetailsModal;
