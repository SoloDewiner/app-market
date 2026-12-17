import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FiAlertTriangle, FiX, FiTrash2 } from 'react-icons/fi';
import './Modal.css';

const DeleteConfirmModal = ({ isOpen, onClose, onConfirm, adminEmail, loading = false }) => {
  const [confirmText, setConfirmText] = useState('');
  const expectedText = 'DELETE';

  const handleConfirm = () => {
    if (confirmText === expectedText) {
      onConfirm();
    }
  };

  const isConfirmDisabled = confirmText !== expectedText || loading;

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            className="modal-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            className="modal-container delete-confirm-modal"
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            transition={{ duration: 0.3 }}
          >
            <div className="modal-header">
              <div className="modal-title-section">
                <FiAlertTriangle className="modal-icon danger-icon" />
                <h2>Delete Administrator</h2>
              </div>
              <button className="modal-close" onClick={onClose}>
                <FiX size={20} />
              </button>
            </div>

            <div className="modal-body">
              <div className="delete-warning">
                <p>You are about to permanently delete the administrator:</p>
                <div className="admin-email-highlight">
                  {adminEmail}
                </div>
                <p className="warning-text">
                  <strong>This action cannot be undone.</strong> The administrator will lose all access immediately and their data will be permanently removed.
                </p>
              </div>

              <div className="confirmation-input">
                <label htmlFor="confirmText">
                  Type <strong>DELETE</strong> to confirm:
                </label>
                <input
                  id="confirmText"
                  type="text"
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                  placeholder="Type DELETE here"
                  className="confirm-input"
                  autoComplete="off"
                />
              </div>
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="btn-secondary"
                onClick={onClose}
                disabled={loading}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn-danger"
                onClick={handleConfirm}
                disabled={isConfirmDisabled}
              >
                {loading ? (
                  <>
                    <div className="button-spinner"></div>
                    Deleting...
                  </>
                ) : (
                  <>
                    <FiTrash2 size={16} />
                    Delete Administrator
                  </>
                )}
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default DeleteConfirmModal;
