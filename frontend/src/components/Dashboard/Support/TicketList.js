import React from 'react';
import { FiMessageSquare, FiUser, FiClock, FiAlertCircle, FiInbox, FiTag } from 'react-icons/fi';
import { formatDistanceToNow } from 'date-fns';

const CATEGORIES = [
  { value: '', label: 'All Categories' },
  { value: 'technical', label: 'Technical' },
  { value: 'financial', label: 'Financial' },
  { value: 'services', label: 'Services' },
  { value: 'administration', label: 'Administration' },
  { value: 'other', label: 'Other' }
];

const TicketList = ({ 
  tickets, 
  loading, 
  error, 
  pagination, 
  filters,
  isAdmin,
  onSelectTicket, 
  onFilterChange,
  onPageChange,
  onRefresh
}) => {
  // Format time ago
  const formatTimeAgo = (date) => {
    try {
      return formatDistanceToNow(new Date(date), { addSuffix: true });
    } catch {
      return 'Unknown';
    }
  };

  // Get user initials for avatar
  const getInitials = (ticket) => {
    if (isAdmin && ticket.userId) {
      const name = ticket.userId.displayName || ticket.userId.email || '';
      return name.charAt(0).toUpperCase();
    }
    return <FiMessageSquare size={20} />;
  };

  // Get unread count based on role
  const getUnreadCount = (ticket) => {
    return isAdmin ? ticket.unreadCountAdmin : ticket.unreadCountUser;
  };

  if (loading) {
    return (
      <div className="ticket-list-container">
        <div className="ticket-list-loading">
          <div className="loading-spinner"></div>
          <span>Loading tickets...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="ticket-list-container">
        <div className="ticket-list-error">
          <FiAlertCircle size={48} />
          <p>{error}</p>
          <button onClick={onRefresh}>Try Again</button>
        </div>
      </div>
    );
  }

  return (
    <div className="ticket-list-container">
      {/* Filters */}
      <div className="ticket-list-filters">
        <select 
          className="ticket-filter-select"
          value={filters.status}
          onChange={(e) => onFilterChange({ status: e.target.value })}
        >
          <option value="">All Status</option>
          <option value="open">Open</option>
          <option value="closed">Closed</option>
          <option value="archived">Archived</option>
        </select>

        <select 
          className="ticket-filter-select"
          value={filters.category || ''}
          onChange={(e) => onFilterChange({ category: e.target.value })}
        >
          {CATEGORIES.map((cat) => (
            <option key={cat.value} value={cat.value}>
              {cat.label}
            </option>
          ))}
        </select>

        <select 
          className="ticket-filter-select"
          value={`${filters.sortBy}:${filters.sortOrder}`}
          onChange={(e) => {
            const [sortBy, sortOrder] = e.target.value.split(':');
            onFilterChange({ sortBy, sortOrder: parseInt(sortOrder) });
          }}
        >
          <option value="lastMessageAt:-1">Latest Activity</option>
          <option value="lastMessageAt:1">Oldest Activity</option>
          <option value="createdAt:-1">Newest First</option>
          <option value="createdAt:1">Oldest First</option>
        </select>

        {isAdmin && (
          <input 
            type="text"
            className="ticket-search-input"
            placeholder="Search by subject..."
            value={filters.search}
            onChange={(e) => onFilterChange({ search: e.target.value })}
          />
        )}
      </div>

      {/* Ticket List */}
      <div className="ticket-list-content">
        {tickets.length === 0 ? (
          <div className="ticket-list-empty">
            <FiInbox size={48} />
            <h3>No Tickets Found</h3>
            <p>
              {filters.status || filters.search 
                ? 'Try adjusting your filters'
                : 'Create a new ticket to get started'}
            </p>
          </div>
        ) : (
          tickets.map((ticket) => {
            const unreadCount = getUnreadCount(ticket);
            return (
              <div 
                key={ticket._id}
                className={`ticket-list-item ${unreadCount > 0 ? 'has-unread' : ''}`}
                onClick={() => onSelectTicket(ticket)}
              >
                <div className="ticket-item-avatar">
                  {getInitials(ticket)}
                </div>
                
                <div className="ticket-item-content">
                  <div className="ticket-item-header">
                    <span className="ticket-item-subject">{ticket.subject}</span>
                    {ticket.category && (
                      <span className={`ticket-item-category ${ticket.category}`}>
                        <FiTag size={10} />
                        {ticket.category}
                      </span>
                    )}
                    <span className={`ticket-item-status ${ticket.status}`}>
                      {ticket.status}
                    </span>
                    {unreadCount > 0 && (
                      <span className="ticket-unread-badge">{unreadCount}</span>
                    )}
                  </div>
                  
                  <div className="ticket-item-preview">
                    {ticket.lastMessagePreview || 'No messages yet'}
                  </div>
                  
                  <div className="ticket-item-meta">
                    {isAdmin && ticket.userId && (
                      <span className="ticket-item-user">
                        <FiUser size={12} />
                        {ticket.userId.displayName || ticket.userId.email}
                      </span>
                    )}
                    <span className="ticket-item-time">
                      <FiClock size={12} />
                      {formatTimeAgo(ticket.lastMessageAt || ticket.createdAt)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="ticket-list-pagination">
          <button 
            className="pagination-btn"
            onClick={() => onPageChange(pagination.currentPage - 1)}
            disabled={pagination.currentPage <= 1}
          >
            Previous
          </button>
          <span className="pagination-info">
            Page {pagination.currentPage} of {pagination.totalPages}
          </span>
          <button 
            className="pagination-btn"
            onClick={() => onPageChange(pagination.currentPage + 1)}
            disabled={pagination.currentPage >= pagination.totalPages}
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
};

export default TicketList;
