# App Market - Complete Functionality Tree

This document provides a comprehensive overview of all functionalities, features, endpoints, and components in the App Market project.

## Table of Contents
- [Frontend Components](#frontend-components)
- [Backend API Endpoints](#backend-api-endpoints)
- [Database Models](#database-models)
- [Authentication & Authorization](#authentication--authorization)
- [Features by Tab](#features-by-tab)

---

## Frontend Components

### Dashboard Structure
```
Dashboard/
├── Main Dashboard (Dashboard.js)
│   ├── Tab Navigation
│   ├── Theme Toggle (Light/Dark Mode)
│   ├── User Profile Menu
│   └── Notification System
│
├── User Management Tab
│   ├── UserManagement.js
│   │   ├── User List (UserList.js)
│   │   │   ├── Sortable columns
│   │   │   ├── Search functionality
│   │   │   ├── Pagination
│   │   │   ├── User status toggle
│   │   │   ├── Admin status toggle
│   │   │   ├── Promote/Demote actions
│   │   │   ├── Delete user
│   │   │   └── View User Info (NEW)
│   │   └── UserInfoModal (NEW)
│   │       ├── Overview Tab
│   │       │   ├── Account information
│   │       │   ├── Account balance
│   │       │   └── Quick stats
│   │       ├── Subscriptions Tab
│   │       │   └── Active subscriptions list
│   │       ├── Invoices Tab
│   │       │   ├── Invoice history
│   │       │   └── Pending invoices
│   │       └── Activity Tab
│   │           └── Recent user activity
│
├── Product Management Tab
│   ├── ProductManagement.js
│   │   ├── View Toggle (Tile/List)
│   │   ├── Search & Filters
│   │   │   ├── Search by name/username
│   │   │   ├── Filter by status
│   │   │   ├── Filter by product type
│   │   │   └── Filter by category
│   │   ├── Product Grid (Tile View)
│   │   │   └── Glass effect styling (FIXED)
│   │   ├── Product List (List View)
│   │   └── Actions
│   │       ├── Create new product
│   │       ├── Edit product
│   │       ├── View product details
│   │       └── Manage plans
│   │
│   ├── ProductForm/
│   │   ├── ProductForm.js (IMPROVED)
│   │   │   ├── Basic Information
│   │   │   │   ├── Product name *
│   │   │   │   ├── Username *
│   │   │   │   ├── Description *
│   │   │   │   ├── Product type
│   │   │   │   ├── Category (Optional - UPDATED)
│   │   │   │   ├── Status
│   │   │   │   ├── Pricing model
│   │   │   │   └── Public visibility (Checkbox)
│   │   │   ├── Product Icon (ENHANCED)
│   │   │   │   ├── Image upload with cropper
│   │   │   │   └── URL input support (NEW)
│   │   │   ├── Tags Management
│   │   │   ├── Delivery Configuration (Dynamic based on type)
│   │   │   │   ├── Application: Download URL, Version, Platforms
│   │   │   │   ├── Service/API: Endpoints, Webhooks
│   │   │   │   ├── Physical: Shipping, Dimensions
│   │   │   │   └── Digital Content: Content URL, Type
│   │   │   ├── Usage Limits
│   │   │   ├── Integration Settings
│   │   │   └── SEO Settings
│   │   └── ImageCropper.js
│   │
│   ├── ProductDetails/
│   │   ├── ProductDetails.js (SIMPLIFIED)
│   │   │   └── Always shows Tile View (UPDATED)
│   │   └── ProductDetailsTiled.js
│   │       ├── Product header with icon
│   │       ├── Analytics metrics
│   │       ├── Product information tiles
│   │       ├── Plans overview
│   │       └── Action buttons
│   │
│   └── PlanManagement/
│       ├── PlanManagement.js
│       │   ├── Plans list (tile view)
│       │   ├── Create plan
│       │   ├── Edit plan
│       │   ├── Delete plan
│       │   └── Reorder plans
│       └── PlanForm (Inline Component - IMPROVED)
│           ├── Plan name *
│           ├── Plan ID *
│           ├── Description
│           ├── Pricing (amount, currency, billing cycle)
│           ├── Free trial toggle (Styled Checkbox - NEW)
│           ├── Trial days
│           ├── Status
│           ├── Public visibility (Styled Checkbox - NEW)
│           └── Recommended badge (Styled Checkbox - NEW)
│
├── Payments Tab
│   ├── PaymentManagement.js
│   │   ├── Balance display
│   │   ├── Add funds button
│   │   ├── Payment history
│   │   │   ├── Sortable columns
│   │   │   ├── Status filters
│   │   │   ├── Search
│   │   │   └── Pagination
│   │   └── Payment actions
│   │       ├── View details
│   │       └── Cancel pending
│   └── AddFundsModal.js
│       ├── Amount input
│       ├── Fee calculation
│       ├── QR code display
│       ├── Address copy
│       └── Payment instructions
│
├── System Settings Tab (Owner Only)
│   ├── SystemSettings.js
│   │   ├── Security Settings
│   │   │   ├── Max login attempts
│   │   │   ├── Lockout duration
│   │   │   ├── Session timeout
│   │   │   └── Logout countdown
│   │   ├── User Registration
│   │   │   ├── Enable registration (Styled Checkbox)
│   │   │   └── Require email verification (Styled Checkbox)
│   │   ├── Audit Logging
│   │   │   ├── Enable logging (Styled Checkbox)
│   │   │   └── Retention period
│   │   ├── Two-Factor Authentication
│   │   │   └── Enable 2FA (Styled Checkbox)
│   │   ├── Maintenance Settings
│   │   │   ├── Maintenance mode (Styled Checkbox)
│   │   │   └── Maintenance message
│   │   └── Performance Settings
│   │       ├── API rate limit
│   │       └── Backup frequency
│   └── Save/Discard buttons
│
└── Profile Tab
    ├── Profile.js
    │   ├── Avatar selection
    │   │   ├── Predefined icons
    │   │   ├── Custom icon upload
    │   │   └── Profile picture upload
    │   ├── Display name
    │   ├── Email (read-only)
    │   ├── Password change
    │   └── Two-Factor Authentication
    │       ├── Enable/Disable
    │       ├── QR code setup
    │       └── Backup codes
    └── AvatarSelector.js
```

### Common Components
```
common/
├── AccessRestricted.js - Access denied message
├── Avatar/
│   └── Avatar.js - User avatar display
├── Checkbox/
│   ├── Checkbox.js - Styled checkbox component (Used in forms)
│   └── Checkbox.css - Glass effect styling
├── Hint/
│   └── Hint.js - Tooltip component
├── NumberInput/
│   └── NumberInput.js - Number input with controls
├── Pagination/
│   ├── Pagination.js - Pagination controls
│   └── Pagination.css
└── TabHeader/
    └── TabHeader.js - Tab header component
```

### Authentication Components
```
Auth/
├── Login.js
│   ├── Email/password login
│   ├── 2FA verification
│   └── Remember me
├── Register.js
│   ├── Email registration
│   ├── Password validation
│   └── Display name
└── TwoFactorSetup.js
    ├── QR code display
    ├── Secret key
    └── Verification
```

---

## Backend API Endpoints

### Authentication Endpoints
```
POST   /api/auth/register          - Register new user
POST   /api/auth/login             - Login user
POST   /api/auth/logout            - Logout user
POST   /api/auth/refresh           - Refresh auth token
GET    /api/auth/validate          - Validate token
POST   /api/auth/2fa/setup         - Setup 2FA
POST   /api/auth/2fa/verify        - Verify 2FA code
POST   /api/auth/2fa/disable       - Disable 2FA
```

### User Management Endpoints
```
GET    /api/auth/users             - Get all users (paginated, searchable)
GET    /api/auth/users/:id         - Get user by ID
GET    /api/auth/users/:id/details - Get detailed user info (NEW)
PUT    /api/auth/users/:id         - Update user
PUT    /api/auth/users/:id/status  - Toggle user active status
DELETE /api/auth/users/:id         - Delete user
POST   /api/auth/users/:id/promote - Promote user to admin
POST   /api/auth/users/:id/demote  - Demote admin to user
PUT    /api/auth/admins/:id/status - Toggle admin active status
```

### Product Management Endpoints
```
GET    /api/products               - Get all products (with filters)
GET    /api/products/:id           - Get product by ID
POST   /api/products               - Create new product
PUT    /api/products/:id           - Update product
DELETE /api/products/:id           - Delete product
GET    /api/products/:id/analytics - Get product analytics
```

### Product Plan Endpoints
```
GET    /api/products/:id/plans     - Get plans for product
POST   /api/products/:id/plans     - Create new plan
GET    /api/products/plans/:id     - Get plan by ID
PUT    /api/products/plans/:id     - Update plan
DELETE /api/products/plans/:id     - Delete plan
PUT    /api/products/:id/plans/reorder - Reorder plans
```

### Payment Endpoints
```
GET    /api/payments               - Get user payments (paginated)
POST   /api/payments/create        - Create payment invoice
GET    /api/payments/:id           - Get payment by ID
PUT    /api/payments/:id/cancel    - Cancel pending payment
POST   /api/payments/webhook       - Payment webhook handler
```

### System Settings Endpoints
```
GET    /api/system-settings        - Get system settings (owner only)
PUT    /api/system-settings        - Update system settings (owner only)
```

### Profile Endpoints
```
GET    /api/auth/profile           - Get current user profile
PUT    /api/auth/profile           - Update profile
POST   /api/auth/profile/avatar    - Upload avatar
PUT    /api/auth/profile/password  - Change password
```

---

## Database Models

### User Model
```javascript
{
  email: String (unique, required),
  passwordHash: String (required),
  displayName: String,
  roles: [String] (user, admin, owner),
  isActive: Boolean,
  adminActive: Boolean,
  balanceUSD: Number,
  profilePicture: String,
  selectedIcon: String,
  selectedIconId: String,
  selectedIconUrl: String,
  twoFactorSecret: String,
  twoFactorEnabled: Boolean,
  twoFactorBackupCodes: [String],
  lastLogin: Date,
  loginAttempts: Number,
  lockoutUntil: Date,
  createdAt: Date,
  updatedAt: Date
}
```

### Product Model
```javascript
{
  name: String (required),
  username: String (unique, required),
  description: String (required),
  icon: String (URL),
  productType: String (enum),
  status: String (enum),
  isPublic: Boolean,
  category: String,
  tags: [String],
  pricingModel: String (enum),
  deliveryConfig: {
    downloadUrl: String,
    version: String,
    platform: [String],
    apiEndpoint: String,
    webhookUrl: String,
    redirectUrl: String,
    shippingRequired: Boolean,
    weight: Number,
    dimensions: Object,
    contentUrl: String,
    contentType: String,
    customFields: [Object]
  },
  usageLimits: {
    enabled: Boolean,
    resetPeriod: String,
    limits: [Object]
  },
  integrationSettings: Object,
  seoSettings: Object,
  analytics: Object,
  createdBy: ObjectId,
  createdAt: Date,
  updatedAt: Date
}
```

### ProductPlan Model
```javascript
{
  productId: ObjectId (required),
  name: String (required),
  planId: String (unique, required),
  description: String,
  pricing: {
    amount: Number (required),
    currency: String,
    billingCycle: String,
    trialEnabled: Boolean,
    trialDays: Number
  },
  features: [Object],
  usageLimits: [Object],
  status: String (enum),
  isPublic: Boolean,
  isRecommended: Boolean,
  displayOrder: Number,
  analytics: Object,
  createdBy: ObjectId,
  createdAt: Date,
  updatedAt: Date
}
```

### Payment Model
```javascript
{
  userId: ObjectId (required),
  type: String (enum),
  method: String (enum),
  status: String (enum),
  description: String,
  sourceAmount: Number,
  cryptoAmount: Number,
  cryptoCurrency: String,
  totalAmount: Number,
  feeAmount: Number,
  feePercentage: Number,
  transactionId: String,
  orderNumber: String,
  walletAddress: String,
  qrCode: String,
  expireAt: Date,
  completedAt: Date,
  createdAt: Date,
  updatedAt: Date
}
```

### ProductSubscription Model
```javascript
{
  userId: ObjectId (required),
  productId: ObjectId (required),
  planId: ObjectId (required),
  status: String (enum),
  startDate: Date,
  endDate: Date,
  billing: {
    amount: Number,
    currency: String,
    billingCycle: String
  },
  usage: Object,
  createdAt: Date,
  updatedAt: Date
}
```

### SystemSettings Model
```javascript
{
  displayNameMaxLength: Number,
  emailMaxLength: Number,
  maxLoginAttempts: Number,
  lockoutDuration: Number,
  sessionTimeout: Number,
  logoutCountdown: Number,
  enableUserRegistration: Boolean,
  requireEmailVerification: Boolean,
  enableAuditLogging: Boolean,
  retentionPeriod: Number,
  enableTwoFactorAuth: Boolean,
  maintenanceMode: Boolean,
  maintenanceMessage: String,
  apiRateLimit: Number,
  backupFrequency: String,
  updatedAt: Date,
  updatedBy: ObjectId
}
```

---

## Authentication & Authorization

### Role Hierarchy
```
Owner (Highest)
├── Full system access
├── Manage all users
├── Promote/demote admins
├── Access system settings
├── Delete any user (except owner)
└── View all user details

Admin
├── Manage regular users
├── View user list
├── Toggle user status
├── Delete regular users
├── Cannot modify other admins/owner
└── View info for regular users only

User (Regular)
├── Access own profile
├── Manage own products
├── View own payments
├── Update own settings
└── Cannot access admin features
```

### Protected Routes
- **Owner Only**: System Settings, Admin Management
- **Admin+**: User Management, User Details (for regular users)
- **Authenticated**: Profile, Products, Payments, Dashboard

---

## Features by Tab

### 1. User Management Tab
**Access**: Owner & Admin

**Features**:
- ✅ View all users in paginated table
- ✅ Search users by name/email
- ✅ Sort by any column
- ✅ Toggle user active/inactive status
- ✅ Toggle admin active/inactive status (owner only)
- ✅ Promote user to admin (owner only)
- ✅ Demote admin to user (owner only)
- ✅ Delete users (cannot delete owner)
- ✅ **NEW**: View detailed user info (balance, subscriptions, invoices)
- ✅ **NEW**: User info modal with tabs (Overview, Subscriptions, Invoices, Activity)
- ✅ **NEW**: Owner can view admin info, admins can only view regular users

### 2. Product Management Tab
**Access**: All authenticated users

**Features**:
- ✅ View products in tile or list view
- ✅ **FIXED**: Glass effect in light mode tile view
- ✅ Search products by name/username
- ✅ Filter by status, type, category
- ✅ Create new products
- ✅ **IMPROVED**: Category is now optional
- ✅ **IMPROVED**: Product icon supports URL input
- ✅ Edit existing products
- ✅ **UPDATED**: Product details always show tile view (list view removed)
- ✅ View detailed product analytics
- ✅ Manage product plans
- ✅ **IMPROVED**: Plan form uses styled checkboxes
- ✅ Create/edit/delete plans
- ✅ Reorder plans
- ✅ Set recommended plans

### 3. Payments Tab
**Access**: All authenticated users

**Features**:
- ✅ View account balance
- ✅ Add funds via crypto
- ✅ View payment history
- ✅ Filter by status
- ✅ Search payments
- ✅ View payment details
- ✅ Cancel pending payments
- ✅ QR code for crypto payments
- ✅ Auto-expire old invoices

### 4. System Settings Tab
**Access**: Owner only

**Features**:
- ✅ Configure security settings
- ✅ Manage user registration
- ✅ Configure audit logging
- ✅ Enable/disable 2FA
- ✅ Maintenance mode
- ✅ Performance settings
- ✅ All settings use styled checkboxes
- ✅ Save/discard changes
- ✅ Real-time validation

### 5. Profile Tab
**Access**: All authenticated users

**Features**:
- ✅ Update display name
- ✅ Change password
- ✅ Select avatar (predefined icons)
- ✅ Upload custom icon
- ✅ Upload profile picture
- ✅ Enable/disable 2FA
- ✅ Generate backup codes
- ✅ View account info

---

## UI/UX Features

### Theme System
- ✅ Light/Dark mode toggle
- ✅ Persistent theme preference
- ✅ Glassmorphism effects
- ✅ Smooth transitions
- ✅ Consistent styling across all components

### Glassmorphism Design
- ✅ Glass containers with blur effects
- ✅ Semi-transparent backgrounds
- ✅ Subtle borders
- ✅ Hover effects
- ✅ **FIXED**: Proper glass effect in light mode for product cards

### Styled Components
- ✅ **NEW**: Reusable Checkbox component
- ✅ Glass effect styling
- ✅ Hover animations
- ✅ Consistent across all forms
- ✅ Used in ProductForm, PlanForm, SystemSettings

### Responsive Design
- ✅ Mobile-friendly layouts
- ✅ Adaptive grid systems
- ✅ Touch-friendly controls
- ✅ Responsive tables
- ✅ Modal dialogs

### Notifications
- ✅ Success/error/info messages
- ✅ Auto-dismiss
- ✅ Action buttons
- ✅ Stacking support

---

## Testing & Development

### Database Initialization
**Script**: `backend/init-db.js`

**Creates**:
- ✅ **UPDATED**: 16 total users (1 owner + 15 test users)
- ✅ 3 admins (e1, e2, e3)
- ✅ 1 inactive admin (e3)
- ✅ **UPDATED**: 6 inactive users (e8, e9, e10, e13, e14, e15)
- ✅ **UPDATED**: 8 diverse test products
- ✅ 6 product plans
- ✅ 6 test subscriptions
- ✅ 83 test invoices
- ✅ Various user balances
- ✅ Custom avatar assignments

**Product Types**:
1. Application (Analytics Suite)
2. Service (Cloud Storage)
3. Digital Content (Courses, Theme)
4. API Access (AI API)
5. Website Subscription (Monitoring)
6. Physical Product (Smart Home Hub)
7. Draft Product (Video Course)

### Test Credentials
```
Owner:
- Email: owner@gmail.com
- Password: test1234

Admins:
- e1@gmail.com / test1234 (active admin)
- e2@gmail.com / test1234 (active admin)
- e3@gmail.com / test1234 (inactive admin)

Regular Users:
- e4@gmail.com through e15@gmail.com
- Password: test1234
- e8, e9, e10, e13, e14, e15 are inactive
```

---

## Recent Improvements (This Session)

### 1. Product Management
- ✅ Fixed glass effect for product cards in light mode tile view
- ✅ Made category field optional in ProductForm
- ✅ Added URL input support for product icons
- ✅ Removed list view from ProductDetails (tile view only)
- ✅ Updated PlanForm to use styled Checkbox component

### 2. User Management
- ✅ Created UserInfoModal component
- ✅ Added View Info button for users
- ✅ Implemented user details view with tabs:
  - Overview (account info, balance, stats)
  - Subscriptions (active subscriptions)
  - Invoices (history and pending)
  - Activity (recent actions)
- ✅ Restricted view access (owner can view admins, admins can only view regular users)

### 3. Database & Testing
- ✅ Expanded test products from 3 to 8
- ✅ Increased test users from 10 to 15
- ✅ Added more diverse product types
- ✅ Enhanced product descriptions and icons
- ✅ Updated verification tests

### 4. Documentation
- ✅ Created comprehensive functionality tree
- ✅ Documented all components and endpoints
- ✅ Listed all features by tab
- ✅ Included database models
- ✅ Added authentication hierarchy

---

## File Structure Summary

```
app-market/
├── backend/
│   ├── controllers/
│   │   ├── paymentController.js
│   │   ├── productController.js
│   │   └── productPlanController.js
│   ├── middleware/
│   │   ├── auth.js
│   │   └── maintenance.js
│   ├── models/
│   │   ├── Payment.js
│   │   ├── Product.js
│   │   ├── ProductPlan.js
│   │   ├── ProductSubscription.js
│   │   ├── SystemSettings.js
│   │   └── User.js
│   ├── routes/
│   ├── init-db.js (UPDATED)
│   └── server.js
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Auth/
│   │   │   ├── Dashboard/
│   │   │   │   ├── ProductManagement/ (IMPROVED)
│   │   │   │   ├── UserManagement/ (ENHANCED)
│   │   │   │   │   └── UserInfoModal/ (NEW)
│   │   │   │   ├── SystemSettings/
│   │   │   │   └── Profile/
│   │   │   └── common/
│   │   │       └── Checkbox/ (Used throughout)
│   │   ├── context/
│   │   ├── styles/
│   │   │   └── glassmorphism.css
│   │   └── utils/
│   └── public/
│
├── docs/
│   ├── development-plan-clean.md
│   ├── ui-testing-guide.md
│   └── functionality-tree.md (NEW - THIS FILE)
│
└── README.md
```

---

## Next Steps for Development

### Potential Enhancements
1. **Analytics Dashboard**: Add charts and graphs for product analytics
2. **Subscription Management**: User-facing subscription management
3. **Email Notifications**: Automated email for important events
4. **Advanced Filtering**: More filter options for products and users
5. **Bulk Actions**: Select multiple items for bulk operations
6. **Export Data**: Export users, products, payments to CSV
7. **Activity Logs**: Detailed audit trail for all actions
8. **API Documentation**: Swagger/OpenAPI documentation
9. **Webhooks**: Configurable webhooks for events
10. **Multi-language Support**: Internationalization (i18n)

---

**Last Updated**: October 28, 2025
**Version**: 2.0
**Status**: Production Ready
