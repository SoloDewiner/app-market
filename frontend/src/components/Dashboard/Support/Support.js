import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { FiMessageSquare, FiPlus, FiAlertCircle } from 'react-icons/fi';
import { useAuth } from '../../../context/AuthContext';
import TicketList from './TicketList';
import TicketChat from './TicketChat';
import CreateTicketModal from './CreateTicketModal';
import RefreshButton from '../../common/RefreshButton';
import './Support.css';

const Support = () => {
  const { user, token } = useAuth();
  const navigate = useNavigate();
  const { ticketId } = useParams();
  const [tickets, setTickets] = useState([]);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [accessStatus, setAccessStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalItems: 0
  });
  const [filters, setFilters] = useState({
    status: '',
    category: '',
    search: '',
    sortBy: 'lastMessageAt',
    sortOrder: -1
  });

  const isAdmin = user?.roles?.includes('owner') || 
    (user?.roles?.includes('admin') && user?.adminActive !== false);

  // Fetch access status
  const fetchAccessStatus = useCallback(async () => {
    try {
      const response = await fetch('/api/support/access-status', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      if (response.ok) {
        const data = await response.json();
        setAccessStatus(data);
      }
    } catch (err) {
      console.error('Error fetching access status:', err);
    }
  }, [token]);

  // Fetch tickets
  const fetchTickets = useCallback(async (page = 1) => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '20',
        sortBy: filters.sortBy,
        sortOrder: filters.sortOrder.toString()
      });
      
      if (filters.status) params.append('status', filters.status);
      if (filters.category) params.append('category', filters.category);
      if (filters.search) params.append('search', filters.search);

      const response = await fetch(`/api/support/tickets?${params}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        setTickets(data.tickets);
        setPagination(data.pagination);
        setError(null);
      } else {
        const errorData = await response.json();
        setError(errorData.error || 'Failed to fetch tickets');
      }
    } catch (err) {
      setError('Failed to connect to server');
      console.error('Error fetching tickets:', err);
    } finally {
      setLoading(false);
    }
  }, [token, filters]);

  // Initial load
  useEffect(() => {
    fetchAccessStatus();
    fetchTickets();
  }, [fetchAccessStatus, fetchTickets]);

  // Load ticket from URL if ticketId is present
  useEffect(() => {
    if (ticketId && tickets.length > 0) {
      const ticket = tickets.find(t => t._id === ticketId);
      if (ticket) {
        setSelectedTicket(ticket);
      }
    }
  }, [ticketId, tickets]);

  // Refresh handler - returns true/false for RefreshButton status
  const handleRefresh = useCallback(async () => {
    try {
      await Promise.all([fetchAccessStatus(), fetchTickets(pagination.currentPage)]);
      return true;
    } catch {
      return false;
    }
  }, [fetchAccessStatus, fetchTickets, pagination.currentPage]);

  // Handle ticket selection - update URL (push to history for proper back button)
  const handleSelectTicket = (ticket) => {
    setSelectedTicket(ticket);
    // Push to history so browser back button works correctly
    navigate(`/dashboard/support/${ticket._id}`);
  };

  // Handle back to list - update URL
  const handleBackToList = () => {
    setSelectedTicket(null);
    // Use replace to avoid duplicate entries when using UI back button
    navigate('/dashboard/support', { replace: true });
    fetchTickets(pagination.currentPage);
  };

  // Handle browser back/forward navigation
  useEffect(() => {
    const handlePopState = () => {
      // Check if we're on the support list page (no ticketId in URL)
      const currentPath = window.location.pathname;
      if (currentPath === '/dashboard/support' || currentPath === '/dashboard/support/') {
        setSelectedTicket(null);
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Handle ticket created - redirect to the new ticket URL
  const handleTicketCreated = (newTicket, multipleInfo) => {
    setShowCreateModal(false);
    fetchTickets(1);
    if (newTicket) {
      setSelectedTicket(newTicket);
      // Navigate to the new ticket URL
      navigate(`/dashboard/support/${newTicket._id}`);
    }
  };

  // Handle messages read - dispatch custom event for sidebar to refresh
  const handleMessagesRead = useCallback(() => {
    window.dispatchEvent(new CustomEvent('support-messages-read'));
  }, []);

  // Handle filter change
  const handleFilterChange = (newFilters) => {
    setFilters(prev => ({ ...prev, ...newFilters }));
  };

  // Handle page change
  const handlePageChange = (page) => {
    fetchTickets(page);
  };

  // Check if support is disabled
  if (accessStatus && !accessStatus.enabled) {
    return (
      <div className="support-container">
        <div className="support-disabled">
          <FiAlertCircle size={48} />
          <h2>Support System Unavailable</h2>
          <p>The support system is currently disabled. Please try again later.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="support-container">
      <div className="support-header">
        <div className="support-title">
          <FiMessageSquare size={24} />
          <h1>Support</h1>
        </div>
        <div className="support-actions">
          <RefreshButton 
            onRefresh={handleRefresh}
            size={20}
            title="Refresh tickets"
            className="support-refresh-btn"
          />
          {accessStatus?.canCreateTicket && (
            <button 
              className="btn-create-ticket"
              onClick={() => setShowCreateModal(true)}
            >
              <FiPlus size={18} />
              <span>New Ticket</span>
            </button>
          )}
        </div>
      </div>

      {/* Show restriction message if user can't create tickets */}
      {accessStatus && !accessStatus.canCreateTicket && accessStatus.reason && (
        <div className="support-restriction-notice">
          <FiAlertCircle size={16} />
          <span>{accessStatus.reason}</span>
        </div>
      )}

      <div className="support-content">
        <AnimatePresence mode="wait">
          {selectedTicket ? (
            <motion.div
              key="chat"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
              className="support-chat-wrapper"
            >
              <TicketChat 
                ticket={selectedTicket}
                onBack={handleBackToList}
                isAdmin={isAdmin}
                accessStatus={accessStatus}
                onMessagesRead={handleMessagesRead}
              />
            </motion.div>
          ) : (
            <motion.div
              key="list"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.2 }}
              className="support-list-wrapper"
            >
              <TicketList 
                tickets={tickets}
                loading={loading}
                error={error}
                pagination={pagination}
                filters={filters}
                isAdmin={isAdmin}
                onSelectTicket={handleSelectTicket}
                onFilterChange={handleFilterChange}
                onPageChange={handlePageChange}
                onRefresh={handleRefresh}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Create Ticket Modal */}
      <AnimatePresence>
        {showCreateModal && (
          <CreateTicketModal 
            onClose={() => setShowCreateModal(false)}
            onCreated={handleTicketCreated}
            isAdmin={isAdmin}
            settings={accessStatus?.settings}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

export default Support;
