import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  FiArrowLeft, FiSend, FiLock, FiAlertCircle,
  FiUser, FiShield, FiClock, FiX, FiTrash2,
  FiFileText, FiPackage, FiExternalLink
} from 'react-icons/fi';
import { formatDistanceToNow, format } from 'date-fns';
import { useAuth } from '../../../context/AuthContext';
import RefreshButton from '../../common/RefreshButton';
import './TicketChat.css';

const TicketChat = ({ ticket: initialTicket, onBack, isAdmin, accessStatus, onMessagesRead }) => {
  const { user, token } = useAuth();
  const navigate = useNavigate();
  const [ticket, setTicket] = useState(initialTicket);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [settings, setSettings] = useState({ maxMessageLength: 2000 });
  const messagesEndRef = useRef(null);
  const lastMessageTime = useRef(null);
  const pollIntervalRef = useRef(null);
  const inputRef = useRef(null);

  const isOwner = user?.roles?.includes('owner');
  const canSendMessage = ticket?.status !== 'archived' && 
    (isAdmin || accessStatus?.canCreateTicket);

  // Auto-resize textarea
  const autoResizeTextarea = useCallback(() => {
    if (inputRef.current) {
      inputRef.current.style.height = 'auto';
      inputRef.current.style.height = Math.min(inputRef.current.scrollHeight, 120) + 'px';
    }
  }, []);

  // Handle message change with auto-resize
  const handleMessageChange = useCallback((e) => {
    setNewMessage(e.target.value);
    autoResizeTextarea();
  }, [autoResizeTextarea]);

  // Scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Fetch ticket with messages
  const fetchTicket = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/support/tickets/${initialTicket._id}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        setTicket(data.ticket);
        setMessages(data.messages);
        setSettings(data.settings || { maxMessageLength: 2000 });
        if (data.messages.length > 0) {
          lastMessageTime.current = data.messages[data.messages.length - 1].createdAt;
        }
        setError(null);
        // Notify parent that messages were read
        if (onMessagesRead) onMessagesRead();
      } else {
        const errorData = await response.json();
        setError(errorData.error || 'Failed to load ticket');
      }
    } catch (err) {
      setError('Failed to connect to server');
      console.error('Error fetching ticket:', err);
    } finally {
      setLoading(false);
    }
  }, [initialTicket._id, token]);

  // Fetch new messages (polling)
  const fetchNewMessages = useCallback(async () => {
    if (!lastMessageTime.current) return;

    try {
      const response = await fetch(
        `/api/support/tickets/${initialTicket._id}/messages/new?since=${lastMessageTime.current}`,
        { headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        } }
      );

      if (response.ok) {
        const data = await response.json();
        if (data.messages && data.messages.length > 0) {
          setMessages(prev => [...prev, ...data.messages]);
          lastMessageTime.current = data.messages[data.messages.length - 1].createdAt;
          scrollToBottom();
        }
        // Update ticket status if changed
        if (data.ticketStatus && data.ticketStatus !== ticket?.status) {
          setTicket(prev => ({ ...prev, status: data.ticketStatus }));
        }
        // Notify parent that messages were read
        if (onMessagesRead) onMessagesRead();
      }
    } catch (err) {
      console.error('Error polling messages:', err);
    }
  }, [initialTicket._id, token, ticket?.status, onMessagesRead]);

  // Initial load
  useEffect(() => {
    fetchTicket();
  }, [fetchTicket]);

  // Scroll to bottom when messages change
  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Auto-focus input when chat loads
  useEffect(() => {
    if (!loading && canSendMessage && inputRef.current) {
      inputRef.current.focus();
    }
  }, [loading, canSendMessage]);

  // Set up polling
  useEffect(() => {
    pollIntervalRef.current = setInterval(fetchNewMessages, 15000); // Poll every 15 seconds
    return () => {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
      }
    };
  }, [fetchNewMessages]);

  // Handle refresh - returns true/false for RefreshButton status
  const handleRefresh = useCallback(async () => {
    try {
      await fetchNewMessages();
      return true;
    } catch {
      return false;
    }
  }, [fetchNewMessages]);

  // Handle send message
  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || sending || !canSendMessage) return;

    try {
      setSending(true);
      const response = await fetch(`/api/support/tickets/${ticket._id}/messages`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ content: newMessage.trim() })
      });

      if (response.ok) {
        const data = await response.json();
        setMessages(prev => [...prev, data.ticketMessage]);
        lastMessageTime.current = data.ticketMessage.createdAt;
        setNewMessage('');
        // Update ticket status if it was closed and now reopened
        if (ticket.status === 'closed') {
          setTicket(prev => ({ ...prev, status: 'open' }));
        }
      } else {
        const errorData = await response.json();
        setError(errorData.error || 'Failed to send message');
      }
    } catch (err) {
      setError('Failed to send message');
      console.error('Error sending message:', err);
    } finally {
      setSending(false);
    }
  };

  // Handle close ticket
  const handleCloseTicket = async () => {
    try {
      const response = await fetch(`/api/support/tickets/${ticket._id}/close`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        setTicket(data.ticket);
        // Refresh to get system message
        await fetchTicket();
      } else {
        const errorData = await response.json();
        setError(errorData.error || 'Failed to close ticket');
      }
    } catch (err) {
      setError('Failed to close ticket');
      console.error('Error closing ticket:', err);
    }
  };

  // Handle delete ticket
  const handleDeleteTicket = async () => {
    try {
      const response = await fetch(`/api/support/tickets/${ticket._id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        onBack();
      } else {
        const errorData = await response.json();
        setError(errorData.error || 'Failed to delete ticket');
      }
    } catch (err) {
      setError('Failed to delete ticket');
      console.error('Error deleting ticket:', err);
    }
    setShowDeleteConfirm(false);
  };

  // Get sender display info
  const getSenderInfo = (message) => {
    if (message.isSystemMessage) {
      return { name: 'System', role: 'system', icon: <FiShield size={16} /> };
    }
    
    const sender = message.senderId;
    const name = sender?.displayName || sender?.email || 'Unknown';
    const role = message.senderRole;
    
    let icon = <FiUser size={16} />;
    if (role === 'owner' || role === 'admin') {
      icon = <FiShield size={16} />;
    }
    
    return { name, role, icon };
  };

  // Format message time
  const formatMessageTime = (date) => {
    try {
      const d = new Date(date);
      const now = new Date();
      const diffDays = Math.floor((now - d) / (1000 * 60 * 60 * 24));
      
      if (diffDays === 0) {
        return format(d, 'h:mm a');
      } else if (diffDays < 7) {
        return format(d, 'EEE h:mm a');
      } else {
        return format(d, 'MMM d, h:mm a');
      }
    } catch {
      return 'Unknown';
    }
  };

  // Check if message is from current user
  const isOwnMessage = (message) => {
    if (message.isSystemMessage) return false;
    return message.senderId?._id === user?._id;
  };

  if (loading) {
    return (
      <div className="ticket-chat-container">
        <div className="ticket-chat-loading">
          <div className="loading-spinner"></div>
          <span>Loading conversation...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="ticket-chat-container">
      {/* Header */}
      <div className="ticket-chat-header">
        <button className="btn-back" onClick={onBack} title="Back to tickets">
          <FiArrowLeft size={20} />
          <span>Back</span>
        </button>
        
        <div className="ticket-chat-info">
          <h2>{ticket?.subject}</h2>
          <div className="ticket-chat-meta">
            <span className={`ticket-status-badge ${ticket?.status}`}>
              {ticket?.status}
            </span>
            {ticket?.category && (
              <span className={`ticket-category-badge category-${ticket.category}`}>
                {ticket.category === 'technical' && 'Technical'}
                {ticket.category === 'financial' && 'Financial'}
                {ticket.category === 'services' && 'Services'}
                {ticket.category === 'administration' && 'Administration'}
                {ticket.category === 'other' && 'Other'}
              </span>
            )}
            {isAdmin && ticket?.userId && (
              <span className="ticket-user-info">
                <FiUser size={14} />
                {ticket.userId.displayName || ticket.userId.email}
              </span>
            )}
          </div>
        </div>

        <div className="ticket-chat-actions">
          <RefreshButton 
            onRefresh={handleRefresh}
            size={18}
            title="Refresh messages"
            className="btn-refresh-chat"
          />
          
          {isAdmin && ticket?.status === 'open' && (
            <button 
              className="btn-close-ticket"
              onClick={handleCloseTicket}
              title="Close ticket"
            >
              <FiLock size={18} />
              <span>Close</span>
            </button>
          )}
          
          {isOwner && (
            <button 
              className="btn-delete-ticket"
              onClick={() => setShowDeleteConfirm(true)}
              title="Delete ticket"
            >
              <FiTrash2 size={18} />
            </button>
          )}
        </div>
      </div>

      {/* Status Banner */}
      {ticket?.status === 'archived' && (
        <div className="ticket-archived-banner">
          <FiLock size={16} />
          <span>This ticket is archived. No new messages can be sent.</span>
        </div>
      )}
      
      {ticket?.status === 'closed' && (
        <div className="ticket-closed-banner">
          <FiClock size={16} />
          <span>
            This ticket is closed. Send a message to reopen it, or it will be archived after the revival period.
          </span>
        </div>
      )}

      {/* Error Banner */}
      {error && (
        <div className="ticket-error-banner">
          <FiAlertCircle size={16} />
          <span>{error}</span>
          <button onClick={() => setError(null)}><FiX size={14} /></button>
        </div>
      )}

      {/* Tagged Invoice/Subscription Info - Support multiple items */}
      {(ticket?.taggedInvoiceIds?.length > 0 || ticket?.taggedSubscriptionIds?.length > 0 || 
        ticket?.taggedInvoiceId || ticket?.taggedSubscriptionId) && (
        <div className="ticket-tagged-info">
          <div className="tagged-info-header">
            <span>Related Items</span>
          </div>
          <div className="tagged-info-items">
            {/* Multiple invoices */}
            {ticket?.taggedInvoiceIds?.length > 0 ? (
              ticket.taggedInvoiceIds.map((invoiceId, index) => (
                <button 
                  key={`invoice-${invoiceId}`}
                  className="tagged-item invoice"
                  onClick={() => {
                    const ticketUserId = ticket.userId?._id || ticket.userId;
                    const isOtherUser = isAdmin && ticketUserId && ticketUserId !== user._id;
                    const url = isOtherUser 
                      ? `/dashboard/payments?invoice=${invoiceId}&userId=${ticketUserId}`
                      : `/dashboard/payments?invoice=${invoiceId}`;
                    navigate(url);
                  }}
                  title="View invoice details"
                >
                  <FiFileText size={16} />
                  <span className="tagged-item-label">Invoice</span>
                  <span className="tagged-item-value">
                    {ticket.taggedInvoiceNumbers?.[index] || 'View Invoice'}
                  </span>
                  <FiExternalLink size={14} className="tagged-item-link" />
                </button>
              ))
            ) : ticket?.taggedInvoiceId && (
              /* Legacy single invoice fallback */
              <button 
                className="tagged-item invoice"
                onClick={() => {
                  const ticketUserId = ticket.userId?._id || ticket.userId;
                  const isOtherUser = isAdmin && ticketUserId && ticketUserId !== user._id;
                  const url = isOtherUser 
                    ? `/dashboard/payments?invoice=${ticket.taggedInvoiceId}&userId=${ticketUserId}`
                    : `/dashboard/payments?invoice=${ticket.taggedInvoiceId}`;
                  navigate(url);
                }}
                title="View invoice details"
              >
                <FiFileText size={16} />
                <span className="tagged-item-label">Invoice</span>
                <span className="tagged-item-value">{ticket.taggedInvoiceNumber || 'View Invoice'}</span>
                <FiExternalLink size={14} className="tagged-item-link" />
              </button>
            )}
            {/* Multiple subscriptions */}
            {ticket?.taggedSubscriptionIds?.length > 0 ? (
              ticket.taggedSubscriptionIds.map((subscriptionId, index) => (
                <button 
                  key={`subscription-${subscriptionId}`}
                  className="tagged-item subscription"
                  onClick={() => {
                    const ticketUserId = ticket.userId?._id || ticket.userId;
                    const isOtherUser = isAdmin && ticketUserId && ticketUserId !== user._id;
                    const url = isOtherUser 
                      ? `/dashboard/subscriptions?subscription=${subscriptionId}&userId=${ticketUserId}`
                      : `/dashboard/subscriptions?subscription=${subscriptionId}`;
                    navigate(url);
                  }}
                  title="View subscription details"
                >
                  <FiPackage size={16} />
                  <span className="tagged-item-label">Subscription</span>
                  <span className="tagged-item-value">
                    {ticket.taggedProductNames?.[index] || 'View Subscription'}
                  </span>
                  <FiExternalLink size={14} className="tagged-item-link" />
                </button>
              ))
            ) : ticket?.taggedSubscriptionId && (
              /* Legacy single subscription fallback */
              <button 
                className="tagged-item subscription"
                onClick={() => {
                  const ticketUserId = ticket.userId?._id || ticket.userId;
                  const isOtherUser = isAdmin && ticketUserId && ticketUserId !== user._id;
                  const url = isOtherUser 
                    ? `/dashboard/subscriptions?subscription=${ticket.taggedSubscriptionId}&userId=${ticketUserId}`
                    : `/dashboard/subscriptions?subscription=${ticket.taggedSubscriptionId}`;
                  navigate(url);
                }}
                title="View subscription details"
              >
                <FiPackage size={16} />
                <span className="tagged-item-label">Subscription</span>
                <span className="tagged-item-value">{ticket.taggedProductName || 'View Subscription'}</span>
                <FiExternalLink size={14} className="tagged-item-link" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Messages */}
      <div className="ticket-chat-messages">
        {messages.map((message) => {
          const senderInfo = getSenderInfo(message);
          const isOwn = isOwnMessage(message);
          
          return (
            <div 
              key={message._id}
              className={`message-wrapper ${isOwn ? 'own' : ''} ${message.isSystemMessage ? 'system' : ''}`}
            >
              {!message.isSystemMessage && (
                <div className="message-avatar">
                  {senderInfo.icon}
                </div>
              )}
              
              <div className="message-content">
                {!message.isSystemMessage && (
                  <div className="message-header">
                    <span className="message-sender">{senderInfo.name}</span>
                    <span className={`message-role ${senderInfo.role}`}>
                      {senderInfo.role}
                    </span>
                    <span className="message-time">
                      {formatMessageTime(message.createdAt)}
                    </span>
                  </div>
                )}
                
                <div className={`message-bubble ${senderInfo.role}`}>
                  {message.content}
                </div>
                
                {message.isSystemMessage && (
                  <span className="message-time system-time">
                    {formatMessageTime(message.createdAt)}
                  </span>
                )}
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* Message Input - Modern Sticky Design */}
      <form className="ticket-chat-input" onSubmit={handleSendMessage}>
        <div className={`input-wrapper ${sending ? 'sending' : ''}`}>
          <div className="input-content">
            <textarea
              ref={inputRef}
              value={newMessage}
              onChange={handleMessageChange}
              placeholder={
                ticket?.status === 'archived' 
                  ? 'This ticket is archived'
                  : canSendMessage 
                    ? 'Type your message... (Shift+Enter for new line)'
                    : 'You cannot send messages'
              }
              disabled={!canSendMessage || sending}
              rows={1}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSendMessage(e);
                }
              }}
            />
            <span className={`char-count ${newMessage.length > settings.maxMessageLength ? 'over' : ''}`}>
              {newMessage.length}/{settings.maxMessageLength}
            </span>
          </div>
          <button 
            type="submit"
            disabled={!newMessage.trim() || sending || !canSendMessage || newMessage.length > settings.maxMessageLength}
            className="btn-send"
          >
            {sending ? (
              <div className="sending-spinner"></div>
            ) : (
              <FiSend size={18} />
            )}
          </button>
        </div>
      </form>

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="delete-confirm-overlay">
          <div className="delete-confirm-modal">
            <h3>Delete Ticket?</h3>
            <p>This will permanently delete this ticket and all its messages. This action cannot be undone.</p>
            <div className="delete-confirm-actions">
              <button className="btn-cancel" onClick={() => setShowDeleteConfirm(false)}>
                Cancel
              </button>
              <button className="btn-delete" onClick={handleDeleteTicket}>
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TicketChat;
