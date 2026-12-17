# TODO List

**Rule**:

- Each item must include: concise description, complete issue details, and root cause analysis.
- Before adding an item make sure to check the related files and functions to understand how the project actually works and then add new item to the list

## Issues & Improvements

### 1. Invoice Receipt Download - Incorrect Time Display
- **Status**: Not Started
- **Issue**: 
- **Root Cause**: 
- **Files Involved**: 

---

## Support Ticket System Implementation

### 2. Database Models - Ticket and TicketMessage Models
- **Status**: Not Started
- **Description**: Create MongoDB models for tickets and messages with proper schema design
- **Requirements**:
  - `Ticket` model: userId, subject, status (open/closed/archived), priority, createdAt, updatedAt, closedAt, archivedAt, lastMessageAt
  - `TicketMessage` model: ticketId, senderId, senderRole, content, createdAt, isSystemMessage
  - Status flow: open → closed → revival period → archived (no new messages allowed)
  - Indexes for efficient querying (userId, status, createdAt)
  - Input sanitization: max message length limit (configurable), XSS prevention
  - Validation: strip dangerous HTML/scripts, limit special characters
- **Files Involved**:
  - `backend/models/Ticket.js` (new)
  - `backend/models/TicketMessage.js` (new)

### 3. SystemSettings - Support Ticket Configuration
- **Status**: Not Started
- **Description**: Add owner-configurable settings for the support ticket system
- **Requirements**:
  - `supportMinBalance`: Minimum USD balance required to create new tickets (default: 0)
  - `supportMaxTicketsPerMonth`: Maximum new tickets a user can create per month (default: 10)
  - `supportTicketRevivalDays`: Days before closed ticket becomes archived (default: 3)
  - `supportMaxMessageLength`: Maximum characters per message (default: 2000)
  - `supportEnabled`: Global toggle for support system (default: true)
  - All settings only editable by owner in System Settings tab
- **Files Involved**:
  - `backend/models/SystemSettings.js` (update)
  - `backend/controllers/systemSettingsController.js` (update if exists)
  - `frontend/src/components/Dashboard/SystemSettings/SystemSettings.js` (update)

### 4. Backend API - Ticket CRUD Operations
- **Status**: Not Started
- **Description**: Create Express routes and controllers for ticket management
- **Requirements**:
  - `GET /api/support/tickets` - List tickets (users see own, admins/owner see all or assigned)
  - `GET /api/support/tickets/:id` - Get single ticket with messages
  - `POST /api/support/tickets` - Create ticket (check balance, monthly limit)
  - `PUT /api/support/tickets/:id/close` - Close ticket (admin/owner only)
  - `DELETE /api/support/tickets/:id` - Delete ticket and all messages (owner only)
  - `POST /api/support/tickets/:id/messages` - Send message (check if archived)
  - `GET /api/support/unread-count` - Get unread message count for notification badge
  - Active admins can create tickets for any user
  - Input sanitization on all text inputs before saving
  - Rate limiting on message creation
- **Files Involved**:
  - `backend/routes/support.js` (new)
  - `backend/controllers/supportController.js` (new)
  - `backend/server.js` (update to register routes)

### 5. Backend - Ticket Status Processing & Auto-Archive
- **Status**: Not Started
- **Description**: Implement ticket lifecycle management and status transitions
- **Requirements**:
  - On ticket fetch: recalculate and update status based on time elapsed
  - Closed tickets with no messages for `supportTicketRevivalDays` → archived
  - Archived tickets: reject new messages from both users and admins
  - Revival: if message sent during revival period, ticket reopens
  - Process status on every tab load (similar to auth validation pattern)
  - Batch processing for efficiency when loading ticket lists
- **Files Involved**:
  - `backend/controllers/supportController.js`
  - `backend/models/Ticket.js` (static methods)

### 6. Backend - Access Control & Validation
- **Status**: Not Started
- **Description**: Implement proper authorization and input validation for support system
- **Requirements**:
  - Users: can only view/message own tickets, cannot delete any tickets
  - Active Admins: can view all tickets, close tickets, create tickets for any user
  - Owner: full access including delete tickets
  - Balance check before ticket creation (compare with `supportMinBalance`)
  - Monthly ticket limit check (count tickets created this month)
  - Message length validation (reject if exceeds `supportMaxMessageLength`)
  - XSS sanitization: escape HTML entities, strip script tags
  - SQL/NoSQL injection prevention (already handled by Mongoose but validate inputs)
- **Files Involved**:
  - `backend/middleware/supportAuth.js` (new)
  - `backend/controllers/supportController.js`

### 7. Notification System - Support Ticket Notifications
- **Status**: Not Started
- **Description**: Integrate support tickets with existing notification system
- **Requirements**:
  - Add notification codes: `TICKET_NEW_MESSAGE`, `TICKET_CLOSED`, `TICKET_CREATED`
  - Separate notification count for support messages (shown on Support tab icon)
  - System notifications (existing) remain in system notification dropdown
  - Support notifications shown as badge on Support sidebar item
  - Mark messages as read when user views the ticket
  - Real-time unread count update on tab switch
- **Files Involved**:
  - `backend/models/Notification.js` (update NOTIFICATION_CODES)
  - `backend/controllers/notificationController.js` (update)
  - `backend/controllers/supportController.js`

### 8. Frontend - Support Tab Component Structure
- **Status**: Not Started
- **Description**: Create the main Support tab component with ticket list and chat interface
- **Requirements**:
  - New sidebar item "Support" with message icon and unread badge
  - Ticket list view: show all user's tickets with status, last message preview
  - Chat view: messenger-style interface for selected ticket
  - Responsive design: list on left, chat on right (or stacked on mobile)
  - Glass morphism styling consistent with existing dashboard
  - Loading states and error handling
- **Files Involved**:
  - `frontend/src/components/Dashboard/Support/` (new directory)
  - `frontend/src/components/Dashboard/Support/Support.js` (main component)
  - `frontend/src/components/Dashboard/Support/Support.css`
  - `frontend/src/components/Dashboard/Support/TicketList.js`
  - `frontend/src/components/Dashboard/Support/TicketChat.js`
  - `frontend/src/components/Dashboard/Sidebar.js` (update)

### 9. Frontend - Ticket List Component
- **Status**: Not Started
- **Description**: Create ticket list with filtering, sorting, and status indicators
- **Requirements**:
  - Display: subject, status badge, last message time, unread indicator
  - Filter by status: All, Open, Closed, Archived
  - Sort by: newest, oldest, last activity
  - Search by subject/content
  - Pagination with configurable items per page
  - "New Ticket" button (disabled if balance/limit restrictions apply)
  - Show restriction message if user cannot create tickets
  - For admins: show user info, filter by user
- **Files Involved**:
  - `frontend/src/components/Dashboard/Support/TicketList.js`
  - `frontend/src/components/Dashboard/Support/TicketList.css`
  - `frontend/src/components/Dashboard/Support/TicketListItem.js`

### 10. Frontend - Ticket Chat Component (Messenger Interface)
- **Status**: Not Started
- **Description**: Create messenger-style chat interface for ticket conversations
- **Requirements**:
  - Message bubbles: user messages on right, admin/owner on left
  - Different styling for system messages
  - Show sender name, role badge, timestamp
  - Auto-scroll to latest message
  - Message input with character counter (show limit)
  - Send button disabled when: archived, empty message, over limit
  - Refresh button to fetch new messages (like balance refresh)
  - Auto-refresh when tab is active (configurable interval)
  - Show ticket status header with close button (for admins)
  - Show "Ticket Archived" banner when archived
- **Files Involved**:
  - `frontend/src/components/Dashboard/Support/TicketChat.js`
  - `frontend/src/components/Dashboard/Support/TicketChat.css`
  - `frontend/src/components/Dashboard/Support/MessageBubble.js`
  - `frontend/src/components/Dashboard/Support/MessageInput.js`

### 11. Frontend - Create Ticket Modal
- **Status**: Not Started
- **Description**: Modal for creating new support tickets
- **Requirements**:
  - Subject input with character limit
  - Initial message textarea with character counter
  - Priority selector (optional, for admins)
  - For admins: user selector dropdown to create ticket for specific user
  - Validation: required fields, length limits
  - Show error if balance too low or monthly limit reached
  - Success notification on creation
- **Files Involved**:
  - `frontend/src/components/Dashboard/Support/CreateTicketModal.js`
  - `frontend/src/components/Dashboard/Support/CreateTicketModal.css`

### 12. Frontend - Admin Support View
- **Status**: Not Started
- **Description**: Enhanced support view for admins and owner
- **Requirements**:
  - View all tickets from all users
  - Filter by user, status, date range
  - Quick actions: close ticket, assign to self
  - User info display in ticket header
  - Create ticket for any user functionality
  - Owner-only: delete ticket button with confirmation
  - Bulk actions for multiple tickets (optional)
- **Files Involved**:
  - `frontend/src/components/Dashboard/Support/AdminTicketList.js`
  - `frontend/src/components/Dashboard/Support/AdminTicketList.css`

### 13. Frontend - Support Settings in System Settings
- **Status**: Not Started
- **Description**: Add support configuration section to System Settings (owner only)
- **Requirements**:
  - Minimum balance input with USD formatting
  - Max tickets per month input
  - Revival period (days) input
  - Max message length input
  - Enable/disable support toggle
  - Validation for all inputs
  - Save/discard buttons
- **Files Involved**:
  - `frontend/src/components/Dashboard/SystemSettings/SupportSettings.js` (new)
  - `frontend/src/components/Dashboard/SystemSettings/SystemSettings.js` (update)

### 14. Frontend - Dashboard Integration
- **Status**: Not Started
- **Description**: Integrate Support tab into main Dashboard component
- **Requirements**:
  - Add Support case to tab rendering switch
  - Add route `/dashboard/support`
  - Fetch unread count on dashboard load
  - Update unread count on tab switch
  - Process ticket statuses on Support tab load
- **Files Involved**:
  - `frontend/src/components/Dashboard/Dashboard.js` (update)
  - `frontend/src/App.js` or router config (update if needed)

### 15. Frontend - Sidebar Support Badge
- **Status**: Not Started
- **Description**: Add unread message badge to Support sidebar item
- **Requirements**:
  - Numeric badge showing unread message count
  - Badge styling consistent with notification badge
  - Update count via API call on tab switch
  - Hide badge when count is 0
  - Different from system notification count
- **Files Involved**:
  - `frontend/src/components/Dashboard/Sidebar.js` (update)
  - `frontend/src/components/Dashboard/Sidebar.css` (update)

### 16. Frontend - Auto-Refresh Mechanism
- **Status**: Not Started
- **Description**: Implement auto-refresh for chat messages when user is in Support tab
- **Requirements**:
  - Poll for new messages every 10-30 seconds when in chat view
  - Manual refresh button (similar to balance refresh)
  - Stop polling when tab is not active
  - Visual indicator when refreshing
  - Optimistic updates for sent messages
- **Files Involved**:
  - `frontend/src/components/Dashboard/Support/TicketChat.js`
  - `frontend/src/hooks/useAutoRefresh.js` (new, reusable hook)

### 17. Backend - Database Initialization Update
- **Status**: Not Started
- **Description**: Update init-db.js to include sample tickets for testing
- **Requirements**:
  - Create sample tickets for test users
  - Include tickets in various states (open, closed, archived)
  - Add sample messages with different senders
  - Include system messages examples
- **Files Involved**:
  - `backend/init-db.js` (update)

### 18. Testing - Support System Tests
- **Status**: Not Started
- **Description**: Create comprehensive tests for the support ticket system
- **Requirements**:
  - Backend API tests: CRUD operations, authorization, validation
  - Test balance restrictions
  - Test monthly limit enforcement
  - Test ticket lifecycle (open → closed → archived)
  - Test message length limits
  - Test XSS sanitization
  - Frontend component tests (if applicable)
- **Files Involved**:
  - `tests/backend/support.test.js` (new)
  - `tests/integration/support.integration.test.js` (new)

### 19. Documentation Update
- **Status**: Not Started
- **Description**: Update project documentation with support system details
- **Requirements**:
  - Update functionality-tree.md with Support section
  - Add API endpoints documentation
  - Document configuration options
  - Add testing instructions
- **Files Involved**:
  - `docs/functionality-tree.md` (update)
  - `README.md` (update routes table)

### 20. Security Hardening - Input Sanitization
- **Status**: Not Started
- **Description**: Implement comprehensive input sanitization for all support inputs
- **Requirements**:
  - Create sanitization utility functions
  - Sanitize on input (frontend) and before save (backend)
  - Strip HTML tags, escape special characters
  - Prevent XSS, injection attacks
  - Validate message content type
  - Rate limiting on message submission
  - Log suspicious activity
- **Files Involved**:
  - `backend/utils/sanitize.js` (new)
  - `frontend/src/utils/sanitize.js` (new)
  - `backend/middleware/rateLimiter.js` (update or new) 