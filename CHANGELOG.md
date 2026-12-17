# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.16.0] - 2025-12-07

### Fixed
- **Table Transparency Standardization**: Fixed inconsistent glassy effect across all tables
  - Updated User Detail View tables to match User Management table transparency exactly
  - Fixed light theme values from `0.25`/`0.4` to correct `0.05`/`0.08` opacity
  - Removed double glassy effect causing reduced transparency
- **Pagination Implementation**: Added consistent pagination to all User Detail View tables
  - Subscriptions tab now has pagination controls
  - Activity tab now has pagination controls  
  - Invoices tab pagination confirmed working
  - Pagination always shows (even with < itemsPerPage) for consistency
- **Documentation Updates**: Added comprehensive table standards documentation
  - Created `/docs/ui-table-standards.md` with detailed specifications
  - Updated README.md with exact CSS values and rules
  - Updated development plan with UI standardization requirements
  - Documented all files successfully standardized
- **Project Cleanup**: Removed duplicate test files and improved organization
  - Removed duplicate `backend/__tests__/` directory (kept `tests/backend/`)
  - Added troubleshooting notes for table and pagination issues

### Changed
- **Table Styling**: All tables now use exact same transparency values as User Management table
  - Dark mode: wrapper `0.05`, header `0.08`, body `0.02`, hover `0.08`
  - Light mode: uses same values as dark mode (no more `0.25`/`0.4`)
  - Blur values: wrapper `10px`, header `8px`
  - Border radius: always `8px`

## [0.15.0] - 2025-12-05

### Added
- **Support Ticket System**: Complete support ticket functionality with create, view, reply, and close capabilities
  - New `Ticket` and `TicketMessage` models for ticket management
  - `supportController.js` with full CRUD operations and message handling
  - Support routes with role-based access control
  - Frontend Support tab with ticket list, chat interface, and admin management
  - Real-time ticket status updates and message threading
- **Admin Activity Tracking**: Comprehensive admin action logging system
  - New `AdminActivity` model for tracking administrative actions
  - Activity view page showing admin actions with filtering by action type
  - Activity modal for quick activity overview in admin list
- **User Detail View**: Enhanced user information display for admins
  - Detailed user profile view with tabs for Overview, Subscriptions, Invoices, and Activity
  - Quick stats cards showing balance, active subscriptions, invoices, and total spent
  - Integrated tables for user's subscriptions and invoices
- **Reusable UI Components**: New common components for consistency
  - `RefreshButton` component with loading state and animations
  - `SearchableSelectModal` for searchable dropdown selections
  - `UserInfoModal` for displaying user details in modals
- **Balance History Chart**: Dashboard overview now includes interactive balance history visualization
  - Period selector (7D, 30D, 90D) for different time ranges
  - Smooth curve rendering with hover tooltips
  - Responsive design fitting container width
- **Notification Templates**: Centralized notification message templates for consistent messaging
- **Support Settings Section**: System settings now include support ticket configuration options

### Changed
- **Glassy Effect Standardization**: Unified glassmorphism styling across all dashboard components
  - Added gradient backgrounds to dashboard content for visible glass effect
  - Standardized transparency values: dark mode (0.05), light mode (0.25)
  - Updated all cards, tables, modals, and filters with consistent backdrop blur
  - Documented glassy effect standard in README for future reference
- **Dashboard Layout**: Improved responsive design and component organization
  - Enhanced sidebar with support ticket navigation
  - Better tab navigation with URL parameter persistence
- **Pagination Component**: Improved button sizing and text fitting
  - Increased min-width to 70px for better text display
  - Enhanced styling for both light and dark modes
- **Balance Chart Dimensions**: Reduced height (220px) and optimized width to fit container
- **Invoice Details Modal**: Reduced width to 500px for better proportions
- **Subscription Management**: Enhanced with better table styling and glassy effects
- **Admin Management**: Improved activity tracking and user access controls
- **User Management**: Enhanced with detailed user view and better filtering

### Fixed
- **Light Mode Transparency**: Fixed cards and sections appearing opaque in light mode
- **Pagination Button Text**: Fixed "Previous" and "Next" text not fitting in buttons
- **Balance Display**: Improved balance card styling in user detail view
- **Table Consistency**: Unified table styling across User Detail View tabs
- **Filter Card Styling**: Fixed filter cards in Admin Activity page for light mode
- **Modal Backgrounds**: Fixed Buy Subscription and Invoice modals to show glassy effect

### Documentation
- **README.md**: Added comprehensive glassy effect documentation with CSS examples
- **UI Testing Guide**: Updated with glassy effect testing procedures

### Removed
- **Deprecated Test Files**: Removed `2fa-copy.test.js` and empty `2fa.test.js` from tests/api

## [0.14.0] - 2025-11-27

### Added
- **Notification Cleanup System**: Backend now automatically cleans up notifications older than 5 days to maintain database performance
- **Enhanced Modal Layouts**: Refactored multiple modals to use split view layouts for better information organization
- **Product Landing Page Enhancements**: Added Videos, User Reviews, and Image Gallery sections with animations
- **Improved Glassmorphism Effects**: Increased modal opacity across all subscription and payment modals for better visibility

### Changed
- **Buy Subscription Modal Step 3**: Refactored to split view with subscription details on left and balance impact on right
- **Invoice Details Modal**: Converted to split view layout showing transaction info and financial details side by side
- **Admin Dashboard Activity Timeline**: Improved layout with wider grid columns and better text truncation
- **Cancel Subscription Modal**: Increased minimum height to prevent resizing issues
- **Product List Hover Effects**: Enhanced hover states in Buy Subscription modal for better user feedback
- **Test Organization**: Consolidated all tests into unified `tests/` directory structure with frontend/backend separation

### Fixed
- **Notification Read Persistence**: Fixed token usage in DashboardHeader to ensure notifications stay marked as read
- **Modal Layout Issues**: Resolved text cutting and wrapping problems in admin dashboard recent activity timeline
- **UI Responsiveness**: Fixed various modal layouts to display properly across different screen sizes

### Documentation
- **README.md**: Updated testing section to reflect new unified test directory structure
- **Test Structure**: Documented new organization with tests/frontend, tests/backend, tests/integration, tests/unit

## [0.13.0] - 2025-11-26

### Added
- **Products Showcase Page**: Complete static products showcase at `/products` with search, filtering, and modal details
- **Product Export Feature**: Owners can export products as JSON for showcase display via Export button in Product Management
- **Tag-Based Filtering**: Click product tags to filter products by that tag in Product Management
- **Subscription Users Popup**: Hover over subscription counts in Product Details to view active subscribers
- **Enhanced Plan Management UI**: Improved tiled card layout with better styling and animations
- **Admin Overview Improvements**: Fixed layout issues, increased card sizes for larger values, and made buttons functional with navigation

### Changed
- **Theme System**: Products showcase now properly inherits theme variables from landing page
- **Export Backend Route**: Fixed route ordering to place export endpoint before parameterized catch-all routes
- **AdminDashboard Layout**: Increased stat card min-height and improved responsive design for larger revenue values
- **Product Management**: Added clickable tags with hover effects for better UX
- **CSS Architecture**: Consolidated theme variables and improved consistency across components

### Fixed
- **Export Button Error**: Resolved "failed to export product" by reordering backend routes
- **Theme Inheritance**: Fixed Products showcase page to use proper theme colors and transitions
- **Admin Overview Buttons**: Made navigation buttons functional (View Analytics, View All, Manage Products)
- **Layout Overflow**: Fixed Admin Overview cards to properly accommodate larger numbers
- **Modal Theme**: Ensured product modals respect light/dark theme transitions

### Documentation
- **Products Showcase**: Added documentation for product export workflow and showcase integration
- **Theme Variables**: Documented proper usage of landing-page CSS variables for consistency

## [0.12.0] - 2025-10-31

### Added
- **URL-Based Pagination**: All dashboard tables now sync pagination state (page, limit, search, filters) to URL query parameters
- **Persistent Pagination Preferences**: Cookie-based storage for items-per-page selection across all tables (survives page refresh)
- **SubscriptionUsersPopup Component**: New reusable tooltip component for displaying active subscribers with scrollable list
- **Scrollable Subscriber Tooltips**: Tooltips automatically scroll when displaying more than 3 subscribers
- **Dashboard Overview Enhancements**: Added balance chart visualization and improved metrics display
- **Admin Activity Logging**: New AdminLog model and logging utilities for tracking administrative actions
- **Cancellation Fee System**: Implemented 10% cancellation fee calculation utilities
- **Test Data Improvements**: Enhanced database initialization with payment records for test users

### Changed
- **Hint Tooltip System**: Refactored to use React portals with fixed positioning and proper z-index hierarchy (99999)
- **Subscription Count Accuracy**: Backend now counts only unique active subscribers (excludes trial, cancelled, expired, suspended)
- **Product Management**: Enhanced with URL parameter persistence for page, limit, search, and filter states
- **User Management**: Updated to persist pagination and search state via URL and cookies
- **Admin Management**: Enhanced with URL-based state management and cookie persistence
- **Payments Tab**: Improved with URL parameter sync for pagination and search
- **Orders Tab**: Added URL-based pagination state management
- **Subscriptions Tab**: Fixed useSearchParams error and implemented proper URL state management
- **Tooltip Positioning**: Improved subscription popup positioning to align precisely with trigger elements
- **Database Initialization**: Enhanced with comprehensive test subscriptions and payment records

### Fixed
- **Hint Tooltips Not Appearing**: Resolved stacking context issues by using fixed positioning and React portals
- **Subscription Tooltip Scrolling**: Fixed max-height constraints to enable scrolling with 4+ subscribers
- **Pagination Reset on Refresh**: All tables now maintain selected items-per-page and current page after refresh
- **URL State Synchronization**: Fixed issue where pagination state wasn't reflected in browser URL
- **useSearchParams Import Error**: Replaced with useLocation/useNavigate for manual URL management in Subscriptions
- **Subscriber Count Display**: Corrected to show only active subscribers, excluding inactive statuses

### Removed
- **Deprecated Test Files**: Removed old test scripts (clipboard-test.html, debug-2fa.js, test-2fa-setup.js, etc.)
- **Backup Files**: Cleaned up *.old.* files from frontend components
- **Unused Test Directories**: Removed tests/backup/ and tests/backend/ directories

### Documentation
- **README.md**: Added debugging tips for pagination, tooltips, and subscription counts
- **.gitignore**: Updated to exclude backup files (*.old.*, *.backup.*) and deprecated test directories

## [0.11.1] - 2025-10-31

### Fixed
- **Balance Refresh**: Fixed 403 error in balance refresh by updating authentication flow
- **Dynamic Balance Calculation**: Removed static `balanceUSD` field in favor of dynamic calculation from payments and subscriptions
- **UI Consistency**: Updated refresh button styling to match eye icon behavior in both light and dark modes
- **Immediate Balance Updates**: Ensured balance updates immediately after subscription purchase/cancellation without page refresh
- **Refund Calculation**: Fixed refund amount display in cancellation confirmation to show correct amount after 10% fee

### Changed
- **API Endpoints**: Updated frontend to use `/api/payments/balance` for all balance-related operations
- **Auth Context**: Enhanced AuthContext to support direct balance updates
- **Error Handling**: Improved error messages and logging for balance-related operations

## [0.11.0] - 2025-10-30

### Added
- **Complete Subscription Management System**: Full-featured subscription functionality with product browsing, plan selection, and automated billing
- **Subscription Tab**: New dashboard tab displaying active, trial, cancelled, and expired subscriptions with comprehensive filtering and sorting
- **Buy Subscription Modal**: Interactive product browser with search, plan selection, and real-time balance validation
- **Subscription Backend APIs**: Complete REST API for subscription management including list, create, cancel, and summary endpoints
- **Product & Plan Integration**: Seamless integration with existing product and plan models for subscription offerings
- **Balance Deduction System**: Automated balance management for subscription purchases with transaction recording
- **Subscription Analytics**: Real-time metrics for monthly/yearly spend, active subscriptions, and billing forecasts
- **Subscription Details Modal**: Comprehensive view of subscription details including usage metrics, billing history, and cancellation options
- **Trial Subscription Support**: Full support for trial periods with automatic conversion to paid subscriptions

### Changed
- **Payment Model**: Extended to support subscription-related transactions with proper metadata tracking
- **User Balance Calculation**: Enhanced to account for subscription charges and deductions
- **Database Initialization**: Updated to create test subscriptions for demonstration purposes
- **Backend Routes**: Added comprehensive subscription routing with authentication middleware

### Fixed
- **Transaction Consistency**: Implemented MongoDB transactions for atomic subscription creation and balance deduction
- **Authentication Middleware**: Fixed user ID handling to work correctly with subscription endpoints

## [0.10.0] - 2025-10-28

### Added
- **User Info Modal**: Comprehensive user information modal with detailed profile display, role management, and activity history
- **Invoice Expiration System**: Automated invoice expiration functionality with configurable expiration times and status management
- **Enhanced User Management**: Improved admin promotion workflow that automatically activates user access when promoting inactive users to admin
- **Payment Status Management**: Advanced payment status tracking with expiration handling and automated cleanup
- **Cookie-based Preferences**: Persistent user preferences for pagination settings across dashboard components
- **Enhanced Database Initialization**: Comprehensive test data creation with improved user roles, subscriptions, and invoice generation

### Changed
- **User Management Interface**: Redesigned user list with improved styling, better responsive design, and enhanced user information display
- **Admin Role Promotion**: Fixed admin promotion to properly activate user access permissions when promoting inactive users
- **Payment Controller**: Refactored payment processing with better error handling and status management
- **Product Management UI**: Enhanced styling and layout improvements across product and plan management components
- **System Monitor**: Improved container status display and log viewing functionality
- **Glassmorphism Styling**: Refined visual effects across dashboard components for better theme consistency

### Fixed
- **Admin Promotion Bug**: Resolved issue where promoting inactive users to admin didn't activate their user access permissions
- **User Role Visibility**: Fixed admin users being able to see other admins in user management (admins now only see regular users)
- **Payment Status Updates**: Corrected payment status transitions and expiration handling
- **UI Responsiveness**: Fixed layout issues in product management and user management components
- **Cookie Persistence**: Resolved issues with user preference storage and retrieval

### Documentation
- **README.md**: Streamlined documentation with reference to comprehensive docs directory
- **UI Testing Guide**: Updated testing procedures and guidelines for new features
- **Database Initialization**: Enhanced documentation for test data setup and verification

### Removed
- **Playwright Config**: Consolidated testing configuration under unified tests directory structure

## [0.9.5] - 2025-10-14

### Changed
- **Account Management Layout**: Profile view and edit panels now align data left-to-right with responsive flex wrapping for consistent readability.
- **System Monitor Styling**: Removed dark overlay that obscured dashboard background and refreshed dark theme refresh button glassmorphism.
- **Header Balance Badge**: Reduced padding, typography, and shadow for a slimmer pill that lines up with other header controls.

### Fixed
- **Payments Invoice Guidance**: Clarified pending invoice flow copy to instruct users to pay later via "Pay Invoice" instead of expecting auto-redirect.
- **System Settings Inputs**: Replaced numeric inputs with shared `NumberInput` component across security/maintenance fields, enforcing bounds and improved UX.
- **Compact Number Input Styling**: Harmonized light-mode glassmorphism, button gradients, and hold-to-increment behavior; applied to Payments add-funds and System Settings.

### Documentation
- `README.md` updated with manual verification notes for the 0.9.5 UI polish and testing coverage.

## [0.9.4] - 2025-10-14

### Added
- **Payments Receipts**: Backend `paymentController.downloadReceipt()` now generates branded PDF receipts using PDFKit, replacing the previous JSON download.
- **Pending Invoice Actions**: Introduced dedicated "Pay Invoice" controls in both the payments table and invoice modal for invoices in pending states.

### Changed
- **Payments Tab Layout**: Summary metrics, balance, and add-funds controls now share the compact `TabHeader` layout; glassmorphism styling refined for light/dark parity.
- **Modal Experience**: Payments overlay dims the entire dashboard, ensuring consistent focus across themes while keeping content interactive post-dismissal.
- **Action Buttons**: Payments table action buttons restyled for clarity in light mode with unified hover animations and gradient emphasis for pay actions.

### Fixed
- **Invoice Stats & Refresh**: Creating invoices updates dashboard statistics and balances immediately without hitting Plisio until payment, preventing configuration errors.

### Documentation
- `README.md` updated with manual verification notes covering Payments tab refinements and PDF receipt generation for version 0.9.4.

## [0.9.3] - 2025-10-13

### Added
- **Dashboard Tabs**: Implemented fully featured Orders, Payments, Subscriptions, and Admin Overview tabs with shared `TabHeader` component integration.
- **Reports Library**: Added new Reports tab showcasing quick metrics, report listings, and download/generation controls.

### Changed
- **Analytics Dashboard**: Refreshed header with reusable `TabHeader`, added refresh/export controls, and improved styling.
- **Dashboard Routing**: Updated `Dashboard.js` to route to the new tab components.

### Documentation
- `README.md` updated with manual verification notes for the new dashboard experiences and testing reminder.

## [0.9.2] - 2025-10-12

### Added
- **Regex Sanitization Utility**: Introduced `backend/utils/sanitizeRegex.js` to safely escape user-provided search input shared by user/admin APIs.

### Fixed
- **User/Admin Search Stability**: Updated `/api/auth/users` and `/api/auth/admins` queries to handle backslashes and other special characters without throwing server errors.
- **Dashboard Search Inputs**: Normalized search term handling in `UserManagement.js` and `AdminManagement.js` to ensure predictable encoding for special characters.
- **Authentication Route Integrity**: Restored missing braces in password update route to keep backend server booting correctly after refactor.

## [0.9.1] - 2025-10-12

### Added
- **Balance Privacy Feature**: Added complete balance privacy toggle functionality across the application
- **BalancePrivacyToggle Component**: New reusable component for show/hide balance with smooth animations
- **Enhanced BalanceBadge**: Updated with inline privacy toggle and improved glassmorphism styling for dark mode
- **useBalancePrivacy Hook**: Custom hook for managing balance privacy state with localStorage persistence
- **Landing Page Authentication Validation**: Added token validation on landing page load to clean up stale user data

### Changed
- **Balance Badge Styling**: Redesigned with modern glassmorphism effects, improved dark mode support, and better typography
- **Balance Privacy UI**: Complete privacy protection - displays `••••••` when hidden, impossible to infer balance amount
- **Component Architecture**: Enhanced BalanceBadge with header/value row layout and integrated privacy controls
- **Animation System**: Improved toggle animations with Framer Motion for smoother user interactions

### Fixed
- **Dark Mode Balance Badge**: Fixed light background issue in dark theme with proper glassmorphism styling
- **Theme Consistency**: Ensured balance privacy toggle matches overall application theme and styling patterns
- **Accessibility**: Added proper ARIA labels and keyboard navigation for balance privacy controls

## [0.9.0] - 2025-10-12

### Added
- Enhanced modal transparency reduction in dark mode for better visibility and accessibility
- Improved results counter styling and layout positioning across AdminManagement and UserManagement
- New GlassmorphismOverrides.css for consistent glassmorphism effects
- Added BalanceBadge component for visual balance indicators
- Enhanced Pagination component with improved styling and functionality
- New styles directory for centralized styling utilities
- Added backend routes for users.js for comprehensive user management
- Backend test helpers for improved testing infrastructure

### Changed
- **Modal Styling**: Significantly reduced transparency in dark mode for delete verification modals and search dropdowns
- **Results Counter Layout**: Repositioned results counter to be inline with search containers for better UX
- **UI Enhancements**: Improved styling across multiple dashboard components with better contrast and readability
- **Navigation**: Enhanced sidebar and navigation components with improved animations and hover effects
- **Particles Background**: Major updates to particle system with better performance and visual effects
- **Auth Context**: Improved authentication state management and session handling
- **System Settings**: Enhanced maintenance settings section with better UI controls
- **Dashboard Components**: Updated header, overview, and analytics components with modern styling

### Fixed
- Modal overlay opacity issues in dark mode causing poor visibility
- Results counter positioning that previously took up excessive vertical space
- UI consistency issues across different dashboard sections
- Glassmorphism effects that were too prominent in dark mode
- Component styling inconsistencies and responsive design issues

## [0.8.2] - 2025-09-29

### Added
- Introduced profile icon selection for users, allowing choice between predefined icons or uploaded pictures.
- New backend API endpoint `/api/profile-icons` to list available predefined icons and emojis.
- Updated `User` model to include `selectedIcon` (for emojis) and `selectedIconId` (for file-based icons).
- Modified user profile endpoints (`/profile`, `/validate`, `/users`, `/admins`) to return `selectedIcon`, `selectedIconId`, and `selectedIconUrl`.
- Backend `/profile` update endpoint now handles `selectedIcon` and `selectedIconId` validation and updates, clearing profile pictures if an icon is chosen.
- `init-db.js` now assigns default icons to the owner and selected test users.
- New CSS for icon grid and icon items in `AccountManagement.css`.
- New `Avatar` component for displaying user avatars based on `profilePicture`, `selectedIcon`, or `selectedIconId`.

### Changed
- `AccountManagement` component updated to fetch and display profile icons, and allow selection/deselection.
- `User` model now includes `selectedIcon` and `selectedIconId` fields.
- `auth.js` middleware updated to include `getProfileIconFiles`, `isValidSelectedIcon`, `isValidSelectedIconId`, and `getIconUrlById` utilities.
- `ProfileSection` component updated to integrate new `Avatar` component and profile icon selection UI.
- `UserList` and `AdminList` components updated to display user avatars using the `Avatar` component.
- `DashboardHeader` updated to display the user's avatar.
- Frontend `package.json` updated with `proxy` setting to simplify API requests.

## [0.8.1] - 2025-09-27

### Added
- Implemented manual 2FA setup option by displaying the secret key.
- Added clipboard functionality for 2FA QR code and secret key for easier setup.
- Enhanced 2FA setup error logging in the backend.
- Added new styling for QR code container, copy buttons, and manual setup section.

### Changed
- Backend `/2fa/setup` endpoint now returns the base32 secret key in addition to the QR code.
- Frontend `AccountManagement` component now handles and passes the 2FA secret to `SecuritySection`.
- Refactored `SecuritySection` to include state for copy button feedback and `handleCopySecret` function for clipboard operations.

## [0.8.0] - 2025-09-26

### Added
- Middleware to serve static files from `backend/public` and a new `upload` route for handling file uploads (backend).
- `multer` dependency added to `backend/package.json` for file upload handling.
- New tiled layout and UI improvements across Product Management and Product Details in the frontend, including new components, icons, and styles.
- Delete confirmation modal and improved action confirmation/loading states in Product and Plan management UIs.
- Analytics component updates with 7-day fixed range, segmented pie chart hovers, and improved stats overview.
- Playwright test organization consolidated under unified `tests/` directory with new running modes (headed, headless, persistent session) and scripts.
- Troubleshooting guidance in `README.md` for subdomain accessibility issues.
- Nginx `/health` endpoint routed to backend health check.

### Changed
- Product management routing updated to support nested routes via `/product-management/*`.
- Product Management component enhanced with URL-based routing, state for `selectedProductUsername`, `viewMode` persistence in `localStorage`, refresh button, and improved navigation handlers.
- Plan Management updated to support a tiled layout with comprehensive styling updates.
- Product Details updated for improved layout, analytics overview, plan sections, error handling for product icon, and tiled/list view toggles.
- Frontend styling updates across multiple components for better UX, responsiveness, animations, and hover effects.
- Backend models and initialization:
  - `Product.js`: disallow underscores in name regex; `productType` and `pricingModel` no longer required; generate unique username on save.
  - `init-db.js`: removed icon emojis from `TEST_PRODUCTS` entries.
  - `SystemSettings.js`: removed password requirement fields; simplified user data limits.
- Nginx `server_name` updated to `shop.example.com` and added `/health` proxy to backend.
- Playwright configuration updated:
  - Test directory path changed to `./tests/e2e`.
  - Video recording disabled (`off`).
  - Added persistent Chromium session profile and dedicated headless/headed configurations.
- Test suites and setup refactored to remove redundant DB connections in `beforeAll` and to use targeted cleanup instead of dropping databases.
- `.gitignore` updated to exclude Playwright reports/results, cache directories, and legacy frontend test directories.
- Repository scripts updated to include new Playwright and API test commands and descriptions.

### Fixed
- Ensured proper database connection cleanup in tests by closing Mongoose connections where applicable (`product.test.js`, `productPlan.test.js`, `productSubscription.test.js`).
- Improved test reliability by clearing users with `User.deleteMany({})` and standardizing auth token acquisition in setup hooks.
- Updated System Settings API tests to reflect removal of password policy fields and added validation for `displayNameMaxLength` and `emailMaxLength` boundaries.

### Removed
- Legacy test utilities and scripts: `test-auth.js`, `test-communication.js`, `test-endpoints.js`, and the Puppeteer-based frontend system monitor test script.
- `PasswordRequirementsSection` component and all password policy fields from the frontend System Settings UI and tests.
- `proxy` key from `frontend/package.json`; added `react-easy-crop` and `react-image-crop` dependencies for image cropping in Product Form.

### Documentation
- `README.md` updated to reflect:
  - Unified Playwright test structure and commands under `tests/`.
  - Running modes (headed, headless, persistent) and troubleshooting for subdomain accessibility.
  - Health check endpoints and testing workflows.
- `.gitignore` updated to exclude Playwright artifacts and legacy frontend reports.


## [0.7.0] - 2025-09-11

### Added
- Product management features: create, edit, view, duplicate, and delete products.
- Product plan management: create, edit, reorder, and delete product plans with features and pricing.
- Product details view with improved styling, responsive design, and animations.
- Backend API endpoints for product and product plan management.
- Frontend UI for product and product plan management, including tile and list views.
- Frontend UI for displaying product details.
- New E2E tests with Playwright for product management, product plans, and product details.

### Changed
- Updated README.md to reflect new product management features and updated Playwright testing guidelines.
- Integrated product management and product plans into the dashboard navigation.

### Fixed
- Various UI alignment and styling issues in product management components.

## [0.6.1] - 2025-09-11

### Changed
- Refactored authentication and registration flows to handle setting authentication state after countdown for improved user experience.
- Adjusted 2FA disable modal and user management modal maximum height for better UI display.
- Modified `AuthModal` to close before navigating to the dashboard on successful authentication.

## [0.6.0] - 2025-09-11

### Added
- Two-factor authentication (2FA) functionality for enhanced account security.
- System Settings management for owner users, including password complexity, security, and user registration settings.
- Maintenance mode functionality, allowing owners to restrict access for non-admin users.
- Backend API endpoints for 2FA setup, verification, and disabling.
- Backend API endpoints for system settings retrieval and updates.
- Frontend UI for 2FA setup, verification, and disabling in Account Management.
- Frontend UI for System Settings management in the Dashboard.
- User analytics and system analytics endpoints for administrative monitoring.
- Database size endpoint for system monitoring.
- Enhanced password validation to enforce complexity requirements (uppercase, lowercase, number, special character).
- `qrcode` and `speakeasy` dependencies for 2FA.
- Middleware for maintenance mode handling.
- New E2E tests with Playwright for 2FA, system settings, and maintenance mode.

### Changed
- Updated login and registration flows to integrate 2FA.
- Refactored `AuthContext` to handle 2FA states and session expiration more robustly.
- Improved error handling and notifications across authentication and account management.
- Enhanced UI/UX for various dashboard components, including Account Management, Admin Management, and System Monitor.
- Updated `package.json` dependencies for backend and frontend.
- Modified `README.md` to reflect new features, testing procedures, and development workflows.
- Adjusted `AuthInitializer` to check for auth state before initial validation.

### Fixed
- Various UI alignment and styling issues in authentication and dashboard components.
- Session expiration and redirection logic for a smoother user experience.
- Password validation messages and requirements display.

## [0.5.1] - 2025-09-07

### Added
- ProtectedRoute component to secure dashboard routes.
- Countdown panel for successful registration redirect.

### Changed
- Enhanced register form with success countdown and auto-redirect.
- Improved logout flow to skip session expiration and notification when explicitly signing out from dropdown.
- Updated circular loader styling for better visual feedback.
- Refactored authentication check to also consider local storage.

### Fixed
- Password confirmation field visibility logic in register form.
- Multiple redirect issues after logout, ensuring a clean redirect to the homepage.

## [0.5.0] - 2025-09-07

### Added
- System Monitor dashboard for owners to view real-time system metrics and container status
- Real-time monitoring of CPU, memory, disk usage, and network I/O
- Container status tracking for all services (backend, frontend, database, nginx)
- Live log viewing for all containers with color-coded log levels
- Auto-refresh functionality with configurable intervals
- Tab visibility detection to pause updates when the tab is not active
- New system API endpoints for metrics, container stats, and logs
- AdminRoute component for protecting admin-only routes
- AuthInitializer component for proper authentication initialization
- Validation manager utilities to prevent multiple simultaneous validation requests
- Favicon for the application

### Changed
- Enhanced authentication flow with improved token validation and error handling
- Refactored dashboard components with better organization and navigation
- Improved session management with centralized validation logic
- Enhanced UI/UX across all dashboard components with modern styling
- Updated sidebar navigation with better structure and icons
- Improved form validation and error handling in authentication forms
- Enhanced logging in backend with IP address tracking
- Better responsive design for all dashboard components

### Fixed
- Authentication race conditions and multiple validation requests
- Session expiration handling with proper logout scenarios
- UI consistency issues across different dashboard components
- Navigation and routing issues in the dashboard
- Form validation and error display in authentication forms

## [0.4.0] - 2025-09-07

### Added
- Session expiration countdown modal to improve user experience when sessions expire
- Non-closable modal with 3-second countdown before redirecting to login page
- Centralized session expiration handling in AuthContext

### Changed
- Refactored authentication flow to properly handle session expiration
- Improved redirect logic to prevent conflicts between different components
- Enhanced user feedback when sessions expire

### Fixed
- Session expiration redirect issues that caused immediate redirects without user notification
- Conflicts between Dashboard component and AuthContext session validation
- Multiple redirect paths that bypassed the countdown modal

## [0.3.1] - 2025-09-07

### Added
- Database initialization script to create owner account and test users
- NPM script (`init-db`) to easily run database initialization
- Documentation for database initialization in backend README

### Fixed
- Admin management functionality to properly handle newly added admins
- Data structure consistency between API responses and frontend expectations
- Admin list UI to properly display and manage newly added admins without page refresh
- Modal sizing and scrolling behavior for admin management interface

## [0.3.0] - 2025-09-06

### Added
- Owner account role with special privileges
- Configuration-based owner email assignment
- Environment variable loading for owner email

### Changed
- Modified Docker Compose configuration to load .env file for backend service
- Updated backend service with volume mounts for live code reloading

### Fixed
- User registration logic to correctly assign owner role based on email configuration

## [0.2.1] - 2025-09-06

### Added
- Enhanced sign-out verification feature with confirmation dialog
- Improved user experience with clear confirmation prompt and properly styled buttons

### Fixed
- Sign-out verification buttons now properly fit within the dropdown menu
- Verification state correctly resets when closing or toggling the profile dropdown
- Prevented accidental sign-outs by separating the confirmation action from the initial click

## [0.2.0] - 2025-09-05

### Added
- Complete authentication system with login and registration
- User profile management with roles (user, admin, owner)
- JWT-based authentication with secure token handling
- Protected routes and role-based access control
- Comprehensive UI for authentication forms
- User profile dropdown with sign out functionality
- Automated UI testing framework with Jest and React Testing Library
- Test suites for authentication flows and error handling
- Environment configuration files for backend

### Changed
- Enhanced Docker build process with optimized caching for npm dependencies
- Improved Nginx configuration for better static asset handling
- Updated frontend UI with modern styling and animations
- Enhanced error handling and user feedback in authentication flows
- Improved Dockerfile configurations for both frontend and backend
- Added .dockerignore files to optimize build context

### Fixed
- Authentication modal closing behavior on successful login/registration
- Input field visibility with clear borders in both focused and unfocused states
- Error message display with smooth animations
- MongoDB connection issues with proper environment configuration
- Docker build caching issues for faster rebuilds

## [0.1.1] - 2025-09-05

### Fixed
- Nginx configuration issues with API endpoint routing
- Corrected proxy pass configuration for /api/ endpoints
- Fixed communication between frontend and backend services
- Resolved 404 errors for API endpoints

### Added
- Enhanced test scripts to verify all endpoints
- Improved error handling in test scripts

### Changed
- Updated Nginx configuration to serve both frontend and backend on the same domain (shop.example.com)
- API endpoints are now accessible under `/api/` path on the main domain
- Updated README with new configuration and access instructions
- Simplified host entries requirement to only need shop.example.com

## [0.1.0] - 2025-09-05

### Added
- Initial Docker Compose setup with four services:
  - MongoDB database container
  - Node.js/Express backend API container
  - React frontend container
  - Nginx reverse proxy container
- Domain-based routing configuration:
  - shop.example.com routes to frontend
  - backend.shop.example.com routes to backend API
- Health check endpoints for all services
- Database connectivity with proper authentication
- Inter-service communication through Nginx proxy
- Persistent storage for MongoDB data
- Basic frontend with debug information
- Backend API with database connection debugging
- Test script to verify communication between services
- Development plan documentation

### Changed
- Updated README with project structure and getting started instructions
- Improved Nginx configuration with proper domain handling
- Enhanced backend with health checks and database debugging endpoints
- Enhanced frontend with debug information and health status display

### Fixed
- MongoDB authentication issues
- Port conflicts in docker-compose configuration
