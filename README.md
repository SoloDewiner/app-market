# App Market

A comprehensive marketplace platform for managing and selling digital products, subscriptions, and services.

> **📚 For complete instructions, detailed API documentation, and comprehensive guides, please refer to the documentation files in the [`docs/`](./docs/) directory.**

## Architecture

MERN stack application with Frontend (React), Backend (Node.js/Express), Database (MongoDB), and Reverse Proxy (Nginx).

## Project Structure

```
app-market/
├── backend/
│   ├── controllers/     # API controllers
│   ├── models/          # MongoDB models
│   ├── routes/          # Express routes
│   ├── middleware/      # Custom middleware
│   ├── services/        # Business logic services
│   └── server.js        # Entry point
├── frontend/
│   └── src/
│       ├── components/  # React components
│       ├── context/     # Context providers
│       └── hooks/       # Custom hooks
├── tests/
│   ├── api/            # API endpoint tests
│   └── integration/    # Integration tests
├── nginx/              # Nginx configuration
└── docker-compose.yml  # Docker orchestration
```

## Getting Started

1. Clone the repository
2. Add to your `/etc/hosts` file: `127.0.0.1 shop.example.com`
3. Run `docker-compose up -d` to start all services
4. Access at http://shop.example.com

## Services & Endpoints

**Services**: Nginx (port 80), Frontend (port 3001 internal), Backend (port 5001 internal), MongoDB (port 27017 internal)

**Health Check**: `/health`, `/api/health`, `/api/debug/db`

**System Monitor** (Owner only): `/api/system/metrics`, `/api/system/containers`, `/api/system/logs`

**Products Showcase**: `/products` - Static showcase page for exported products

## Frontend Routes

### Public Routes
- `/` - Landing page
- `/signin` - Sign in (landing page with auth modal)
- `/signup` - Sign up (landing page with auth modal)
- `/signout` - Sign out
- `/products` - Products showcase page

### Dashboard Routes (Authenticated)
All dashboard routes are prefixed with `/dashboard/`:

| Route | Component | Access |
|-------|-----------|--------|
| `/dashboard/overview` | Dashboard Overview | All users |
| `/dashboard/account` | Account Management | All users |
| `/dashboard/payments` | Payments & Invoices | All users |
| `/dashboard/subscriptions` | Subscriptions | All users |
| `/dashboard/admin-dashboard` | Admin Overview | Admin/Owner |
| `/dashboard/user-management` | User Management | Admin/Owner |
| `/dashboard/admin-management` | Admin Management | Admin/Owner |
| `/dashboard/analytics` | Analytics | Admin/Owner |
| `/dashboard/reports` | Reports | Admin/Owner |
| `/dashboard/product-management` | Product Management | Admin/Owner |
| `/dashboard/system-monitor` | System Monitor | Owner only |
| `/dashboard/system-settings` | System Settings | Owner only |

**Note**: Invalid routes redirect to `/dashboard/overview` (if inside dashboard) or `/` (if outside dashboard)

## User Accounts

### Default Accounts

> Demo seed accounts created by `init-db.js` for local testing only. Do not use these credentials in production.

- **Owner**: `owner@gmail.com` / `test1234` (Full system access)
- **Admins**: `e1@gmail.com`, `e2@gmail.com`, `e3@gmail.com` / `test1234`
- **Users**: `e4@gmail.com` through `e10@gmail.com` / `test1234`

### Role-Based Access
- **Owner**: Full system access including settings and metrics
- **Admin**: Manage users, no system settings access
- **User**: Standard account management only

### Reset Database
```bash
docker-compose exec backend node init-db.js
```

## Testing

### Test Structure
```
tests/
├── frontend/       # Frontend component tests
├── backend/        # Backend API tests
├── integration/    # Integration tests
└── unit/          # Unit tests
```

### Running Tests

**All tests must run inside Docker containers:**

```bash
# Initialize test database
docker-compose exec backend node init-db.js

# Run frontend tests
docker-compose exec frontend npm test

# Run backend tests
docker-compose exec backend npm test

# Run specific test file
docker-compose exec backend npm test -- __tests__/auth.test.js --forceExit
```


### Writing New Tests

1. **Frontend Tests**: Add to `tests/frontend/` directory
2. **Backend Tests**: Add to `tests/backend/` directory  
3. **Integration Tests**: Add to `tests/integration/` directory
4. **Unit Tests**: Add to `tests/unit/` directory
5. **Test Isolation**: Each test should be independent
6. **Cleanup**: Tests should clean up created data



## Development Workflow

### Managing Services

```bash
# Start services
docker-compose up -d

# View logs
docker-compose logs -f [service_name]

# Stop services
docker-compose down

# Stop and remove volumes (WARNING: Deletes data!)
docker-compose down -v
```

### Development Tips

- Important: After changes to backend code, always run `docker-compose restart backend` to make sure the project is updated, then run tests, or browser mcp to test things out

**Code Changes**: Frontend (hot-reload), Backend (nodemon auto-restart)

**Rebuilding**: 
```bash
docker-compose build [service_name]
docker-compose up -d [service_name]
```

**Important**: Avoid using `--no-cache` or `--force` flags unless absolutely necessary - they consume bandwidth and slow down development.

**Dependencies**:
```bash
docker-compose exec [frontend|backend] npm install package-name
```

**Product Management Cards**:
- After tweaking dashboard styles, manually verify the product management grid view to ensure tags and action buttons remain visible within each card. The layout now relies on dedicated `.product-tags` spacing and flex alignment for the action row.

### Debugging

```bash
# Access container shell
docker-compose exec [service_name] sh

# Database access
docker-compose exec db mongosh

# View backend logs
docker-compose logs -f backend

# Check database initialization
docker-compose exec backend node init-db.js

# Clean up Docker resources
docker system prune -a  # WARNING: Removes unused data
```

**Common Issues**:
- **Pagination not persisting**: Check browser cookies for `*ItemsPerPage` entries
- **Tooltips not appearing**: Verify z-index hierarchy and fixed positioning
- **Subscription counts incorrect**: Ensure only active subscriptions are counted



## Code Organization Rules

### File Size Limit
**CRITICAL**: No file should exceed 500 lines of code.

When a file reaches or exceeds 500 lines:
1. **Immediately split** it into smaller, focused modules
2. **Organize** into subdirectories with clear naming
3. **Separate concerns**: Controllers, components, utilities, helpers
4. **Maintain functionality**: Ensure no breaking changes during refactoring

### Modularization Guidelines
- **Backend**: Split large routes into controllers, group related logic
- **Frontend**: Break large components into smaller sub-components
- **Create subdirectories**: `components/`, `utils/`, `helpers/`, `services/`
- **Single Responsibility**: Each file should have one clear purpose

### Example Structure
```
# Before (800 lines)
ProductForm.js

# After (modularized)
ProductForm/
├── ProductForm.js (main orchestrator, <200 lines)
├── components/
│   ├── BasicInfoSection.js
│   ├── ImageUploadSection.js
│   └── DeliveryConfigSection.js
└── utils/
    └── validation.js
```

## Documentation

### Project Documentation (`docs/`)
The `docs/` directory contains detailed documentation about various aspects of the project:

- **Implementation Guides**: Step-by-step implementation details for features
- **Development Workflows**: Best practices and development processes
- **Testing Guides**: How to test different parts of the application
- **Architecture Docs**: System design and architecture decisions
- **Helper References**: Quick reference guides for common tasks

**UI Testing Guide**: See `docs/ui-testing-guide.md` for browser-based testing using Chrome DevTools MCP.

- When user asks for an upgrade or fix for ui changes or issues on the frontend, always check the `docs/ui-testing-guide.md` for browser-based testing using Chrome DevTools MCP, and try to fix the issue using the guide, first use browser mcp and go to related section and take screenshot or view errors and analyze it to understand the issue better.

### Important Notes
- **NO summary files**: Do not create summary markdown files (e.g., `SUMMARY.md`, `IMPLEMENTATION_SUMMARY.md`) unless explicitly requested
- **Keep docs/ organized**: All documentation belongs in the `docs/` directory
- **Update existing docs**: Modify existing documentation rather than creating new summary files

## UI Standardization & Modularity

### Glassy Effect Standard (Glassmorphism with Transparency)
All UI elements, sections, cards, and tables must adhere to the "Glassy Effect" standard. This creates a modern glassmorphism look where:
- **The page background gradient GLOWS THROUGH the elements**
- Elements appear translucent/frosted, not solid white or opaque
- The backdrop blur creates a frosted glass appearance
- The gradient colors from the page background are visible through the cards

#### Core CSS Properties (Dark Mode)
```css
/* Standard Glassy Effect - Dark Mode */
.glassy-element {
  background: rgba(255, 255, 255, 0.05);  /* Very transparent white */
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 8px;
}
```

#### Light Mode Properties (More Transparent)
```css
/* Light Mode - Background must be transparent enough to show gradient */
[data-theme="light"] .glassy-element {
  background: rgba(255, 255, 255, 0.25);  /* 25% opacity, NOT 0.9 or higher */
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border-color: rgba(0, 0, 0, 0.08);
}
```

**IMPORTANT**: In light mode, use `rgba(255, 255, 255, 0.25)` or lower opacity to ensure the page gradient shows through. Values like `0.9` or `0.98` will make elements appear solid white.

#### Table Standard (Reference: UserList.css)
**ALL tables in the application must exactly match the User Management table styling.** This is the reference implementation located at `/frontend/src/components/Dashboard/UserManagement/UserList.css`.

##### Dark Mode Values (Reference Standard)
```css
/* Table Wrapper - Container with glassy effect */
.table-wrapper {
  width: 100%;
  overflow-x: auto !important;
  overflow-y: hidden !important;
  scrollbar-width: thin;
  scrollbar-color: rgba(255, 255, 255, 0.3) transparent;
  -webkit-overflow-scrolling: touch;
  position: relative;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(255, 255, 255, 0.05);  /* 5% opacity */
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
}

/* Table Header - Title Row */
.table thead {
  background: rgba(255, 255, 255, 0.08);  /* 8% opacity */
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
}

.table th {
  padding: 16px 12px;
  text-align: left;
  font-weight: 600;
  color: var(--text-primary);
  font-size: 0.85rem;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  border-bottom: 2px solid rgba(255, 255, 255, 0.1);
  white-space: nowrap;
  background: rgba(255, 255, 255, 0.08);  /* 8% opacity - SAME as thead */
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
}

/* Table Body */
.table tbody {
  background: rgba(255, 255, 255, 0.02);  /* 2% opacity */
}

.table tbody tr {
  transition: var(--transition);
  border-bottom: 1px solid var(--bg-tertiary);
  background: rgba(0, 0, 0, 0);  /* Transparent by default */
}

.table tbody tr:hover {
  background: rgba(255, 255, 255, 0.08);  /* 8% opacity on hover */
}
```

##### Light Mode Values (Must Match Dark Mode Transparency)
```css
/* Light Mode - MUST use same transparency as dark mode */
[data-theme="light"] .table-wrapper {
  background: rgba(255, 255, 255, 0.05);  /* Same as dark mode */
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  border-color: rgba(0, 0, 0, 0.08);
}

[data-theme="light"] .table thead {
  background: rgba(255, 255, 255, 0.08);  /* Same as dark mode */
}

[data-theme="light"] .table th {
  background: rgba(255, 255, 255, 0.08);  /* Same as dark mode */
}

[data-theme="light"] .table tbody {
  background: rgba(255, 255, 255, 0.02);  /* Same as dark mode */
}

[data-theme="light"] .table tbody tr:hover {
  background: rgba(255, 255, 255, 0.08);  /* Same as dark mode */
}
```

##### CRITICAL Transparency Rules
1. **Dark Mode**: 
   - Wrapper: `rgba(255, 255, 255, 0.05)`
   - Header/Title Row: `rgba(255, 255, 255, 0.08)`
   - Body: `rgba(255, 255, 255, 0.02)`
   - Hover: `rgba(255, 255, 255, 0.08)`

2. **Light Mode**: 
   - MUST use exact same opacity values as dark mode
   - NEVER use `0.25`, `0.4`, or higher values for headers
   - NEVER use `0.9` or `0.98` for any element

3. **Blur Values**:
   - Wrapper: `blur(10px)`
   - Header: `blur(8px)`
   - Consistent across both themes

4. **Border Radius**: Always `8px` for wrappers

##### Pagination Standard
**ALL tables must have pagination controls** using the common Pagination component at `/frontend/src/components/common/Pagination/`.

```javascript
// Required props for Pagination component
<Pagination
  currentPage={currentPage}
  totalPages={Math.ceil(totalItems / itemsPerPage)}
  onPageChange={setCurrentPage}
  totalItems={totalItems}
  itemsPerPage={itemsPerPage}
  onItemsPerPageChange={setItemsPerPage}  // REQUIRED to prevent errors
  itemsPerPageOptions={[10, 30, 50, 75, 100]}  // Optional, defaults to this
/>
```

**Pagination Rules**:
1. **Always show pagination** when there is at least 1 item (even if < itemsPerPage)
2. **Use the common Pagination component** - never create custom pagination
3. **Pass onItemsPerPageChange** to prevent runtime errors
4. **Client-side pagination** for now (slice arrays based on page)
5. **Cookie persistence** is handled automatically by the Pagination component

#### Where to Apply Glassy Effect
- **Tables**: All table wrappers, headers, and body sections
- **Cards**: Dashboard cards, stat cards, info cards, product cards
- **Modals**: Modal content, modal sections, detail items
- **Input Areas**: Chat inputs, form containers, filter bars
- **Navigation**: Pagination containers, tab bars, filter sections

#### Files Updated with Glassy Effect & Pagination
- `UserList.css` - **REFERENCE IMPLEMENTATION** for all tables
- `common/Table/Table.css` - Common table styles (standardized)
- `Payments/Payments.css` - Payments table with standardized styling
- `UserDetailView/UserDetailView.css` - User detail tables (subscriptions, invoices, activity)
- `UserDetailView/UserDetailView.js` - Pagination implementation for all user detail tabs
- `AdminManagement/AdminActivityView.css` - Admin activity table
- `Subscriptions/styles/table.css` - Subscriptions table
- `Subscriptions/components/SubscriptionDetailsModal.css` - Modal details
- `Support/TicketChat.css` - Chat input area
- `Subscriptions/styles/modal-step1.css` - Product cards
- `Subscriptions/styles/modal-step2.css` - Plan cards
- `Subscriptions/styles/modal-step3.css` - Balance summary
- `DashboardOverview/BalanceChart.js` - Chart sizing improvements
- `DashboardOverview/BalanceChart.css` - Chart styling
- `ProductManagement/PlanManagement/PlanManagement.js` - UI improvements
- `ProductManagement/PlanManagement/PlanManagement.css` - Plan card styling

#### Tables Successfully Standardized
1. **User Management Table** (`UserList.css`) - Reference standard
2. **User Detail View Tables** (`UserDetailView.css/.js`):
   - Subscriptions table
   - Invoices table  
   - Activity table
3. **Payments Table** (`Payments.css`)
4. **Common Table Component** (`common/Table/Table.css`)

### Component Modularity & Reusability
We follow a strict "Root Component" architecture to ensure maintainability and consistency.

1.  **Root Component**: Create a main, robust, and highly customizable component (e.g., `Pagination`, `Table`, `SearchBox`, `StatusBadge`).
2.  **Implementation**: Use this root component across the application. Do not duplicate logic or styles.
3.  **Extension**: If a specific use case requires variation, extend the root component via props or composition, rather than creating a new, separate component.
4.  **Key Modules**:
    -   **Pagination Module** (`/components/common/Pagination/`): Single source of truth for pagination logic and UI.
    -   **Table Module**: Standardized table structure with sorting, filtering, and glassy styling.
    -   **Notification Module**: Centralized toast/popup system.
    -   **UI Elements**: Buttons, Search Bars, Refresh Buttons, Status Badges.
    -   **Animations**: Standardized animation modules (e.g., Glow effects, transitions).

## Troubleshooting

**Port Conflicts**: `lsof -i :80,3001,5001` then `kill -9 <PID>`

**Database Issues**: `docker-compose down -v && docker-compose up -d`

**Subdomain Issues**: Ensure `/etc/hosts` has `127.0.0.1 shop.example.com`

**Table Transparency Issues**: 
- Check computed styles with browser dev tools
- Reference User Management table for correct values
- See `/docs/ui-table-standards.md` for detailed debugging

**Pagination Issues**:
- Ensure `onItemsPerPageChange` prop is passed to Pagination component
- Check browser cookies for `*ItemsPerPage` entries
- Verify data array is being sliced correctly

**UI Testing**: Use Chrome DevTools MCP for browser-based testing (see `/docs/ui-testing-guide.md`)

## License

MIT see [`LICENSE`](./LICENSE).

## Security

See [`SECURITY.md`](./SECURITY.md) for how to report a vulnerability.
