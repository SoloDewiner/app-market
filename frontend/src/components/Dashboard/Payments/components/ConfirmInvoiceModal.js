import React from 'react';
import { motion } from 'framer-motion';
import { FiAlertCircle, FiX, FiCheck } from 'react-icons/fi';

const ConfirmInvoiceModal = ({ 
  showModal, 
  feeCalculation, 
  creatingInvoice, 
  handleConfirmInvoice, 
  handleClose 
}) => {
  if (!showModal || !feeCalculation) return null;

  return (
    <motion.div
      className="modal-overlay"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={() => !creatingInvoice && handleClose()}
    >
      <motion.div
        className="modal-content"
        initial={{ y: 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 40, opacity: 0 }}
        transition={{ duration: 0.3 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h3><FiAlertCircle /> Confirm Invoice Creation</h3>
          <button 
            className="modal-close-btn"
            onClick={handleClose}
            disabled={creatingInvoice}
          >
            <FiX size={20} />
          </button>
        </div>
        <div className="modal-body">
          <p>You are about to create an invoice for adding funds to your account.</p>
          
          <div className="fee-breakdown">
            <div className="fee-row">
              <span>Amount:</span>
              <span className="fee-value">${feeCalculation.sourceAmount.toFixed(2)}</span>
            </div>
            <div className="fee-row">
              <span>Processing Fee ({feeCalculation.feePercentage}%):</span>
              <span className="fee-value">${feeCalculation.feeAmount.toFixed(2)}</span>
            </div>
            <div className="fee-row fee-total">
              <span>Total to Pay:</span>
              <span className="fee-value">${feeCalculation.totalAmount.toFixed(2)}</span>
            </div>
          </div>

          <div className="modal-info">
            <FiAlertCircle size={16} />
            <span>After creating the invoice, it will appear as pending in your list. You can pay it anytime by opening the invoice and selecting "Pay Invoice" to visit Plisio's payment page. Each invoice expires in 3 days and you may keep up to 3 pending invoices.</span>
          </div>
        </div>
        <div className="modal-footer">
          <button 
            className="btn-modal-cancel"
            onClick={handleClose}
            disabled={creatingInvoice}
          >
            Cancel
          </button>
          <button 
            className="btn-modal-confirm"
            onClick={handleConfirmInvoice}
            disabled={creatingInvoice}
          >
            {creatingInvoice ? (
              <>
                <div className="btn-spinner"></div>
                Creating...
              </>
            ) : (
              <>
                <FiCheck size={16} />
                Create Invoice
              </>
            )}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default ConfirmInvoiceModal;
