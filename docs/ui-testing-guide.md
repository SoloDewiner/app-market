# UI Testing Guide

This guide provides comprehensive instructions for UI testing using Chrome DevTools MCP (Model Context Protocol) for browser-based testing.

## Table of Contents

1. [Testing with Chrome DevTools MCP](#testing-with-chrome-devtools-mcp)
2. [Application UI Structure](#application-ui-structure)
3. [Navigation Guide](#navigation-guide)
4. [Testing Workflows](#testing-workflows)
5. [Common UI Elements](#common-ui-elements)
6. [Debugging Tips](#debugging-tips)

## Testing with Chrome DevTools MCP

We use Chrome DevTools MCP for interactive browser testing. This allows real-time interaction with the application and debugging.

### Prerequisites

- Chrome DevTools MCP server running
- Application running at `http://shop.example.com`
- Docker containers up and running

### Starting a Test Session

1. Ensure all services are running:
   ```bash
   docker-compose up -d
   ```

2. Access the application at `http://shop.example.com`

3. Use Chrome DevTools MCP tools to interact with the browser

## Application UI Structure

### Main Endpoints

- **Home Page**: `http://shop.example.com/`
- **Sign In**: Click "Sign In" button on home page (opens modal)
- **Dashboard**: `http://shop.example.com/dashboard/overview` (after login)
- **Products**: `http://shop.example.com/dashboard/products`
- **Account**: `http://shop.example.com/dashboard/account`
- **Payments**: `http://shop.example.com/dashboard/payments`

### Layout Components

1. **Navigation Bar** (Top)
   - Logo (left side)
   - Theme toggle (right side)
   - Sign In button (when logged out)
   - User profile (when logged in)

2. **Sidebar** (Left, collapsible)
   - Dashboard
   - Products
   - Users (Admin/Owner)
   - Admins (Owner only)
   - Account
   - Payments & Invoices
   - System Monitor (Owner only)
   - Settings (Owner only)
   - Logout (bottom)

3. **Main Content Area** (Center/Right)
   - Dynamic content based on selected section

## Navigation Guide

### Logging In

1. **Navigate to home page**: `http://shop.example.com`
2. **Click "Sign In" button** in the top navigation bar
3. **Authentication modal opens** with URL changing to `/signin`
4. **Enter credentials**:
   - Email input: `input#email`
   - Password input: `input#password`
5. **Click submit button**: `.auth-submit-btn`
6. **Wait for redirect** to dashboard

### Using the Sidebar

**IMPORTANT**: Always close the sidebar after navigating to a new tab to ensure the content is fully visible!

1. **Expand sidebar** (if collapsed):
   - Click the hamburger menu icon or sidebar toggle button
   - Sidebar slides out from the left

2. **Navigate to sections**:
   - **Dashboard**: Click "Dashboard" item
   - **Products**: Click "Products" item
   - **Users**: Click "Users" item (Admin/Owner only)
   - **Admins**: Click "Admins" item (Owner only)
   - **Account**: Click "Account" item
   - **Payments & Invoices**: Click "Payments & Invoices" item
   - **System Monitor**: Click "System Monitor" item (Owner only)
   - **Settings**: Click "Settings" item (Owner only)

3. **⚠️ CRITICAL: Close sidebar after navigation**:
   - **ALWAYS** click the toggle button again after selecting a tab
   - This ensures the main content area is fully visible
   - The sidebar can overlap content when expanded
   - **Best Practice**: Open sidebar → Click tab → Close sidebar

### Tab Navigation Best Practices

**Standard Navigation Flow**:
```
1. Click sidebar toggle to open sidebar
2. Click desired tab/section
3. ⚠️ IMMEDIATELY click sidebar toggle to close sidebar
4. View and interact with tab content
```

**Example: Navigating to Payments**:
```
Step 1: Click hamburger menu (sidebar opens)
Step 2: Click "Payments & Invoices"
Step 3: Click hamburger menu again (sidebar closes) ← CRITICAL STEP
Step 4: Now you can see the full payments interface
```

**Why This Matters**:
- Expanded sidebar can hide important content
- Some buttons and forms may be obscured
- Tables and data grids need full width to display properly
- Better user experience with unobstructed view

### Account Management

1. **Navigate to Account section** via sidebar
2. **Sub-tabs available**:
   - **Profile**: Click "Profile" tab
   - **Security**: Click "Security" tab
   - **Preferences**: Click "Preferences" tab

### Product Management

1. **Navigate to Products** via sidebar
2. **View modes**:
   - **Tile View**: Click tile view icon (grid)
   - **List View**: Click list view icon (rows)
3. **Actions**:
   - **Create Product**: Click "+ New Product" button
   - **Edit Product**: Click edit icon on product card/row
   - **View Details**: Click on product card/row
   - **Delete Product**: Click delete icon

### Payments & Invoices

1. **Navigate to Payments** via sidebar
2. **View balance** at the top
3. **Add funds**:
   - Enter amount in the input field
   - Click "Add Funds" button
   - Confirm invoice creation in modal
4. **View invoices**:
   - Table shows all invoices with status
   - Click eye icon to view details
   - Click dollar icon to pay pending invoices
   - Click download icon for receipts

## Testing Workflows

### Test: User Login Flow

1. Navigate to `http://shop.example.com`
2. Click "Sign In" button
3. Enter email: `owner@gmail.com`
4. Enter password: `test1234`
5. Click submit
6. Verify redirect to `/dashboard/overview`
7. Verify user profile appears in top-right
8. Verify sidebar shows appropriate menu items
9. **⚠️ Close sidebar** to view dashboard content

### Test: Create Product

1. Login as owner or admin
2. Open sidebar (click hamburger menu)
3. Click "Products" in sidebar
4. **⚠️ Close sidebar** (click hamburger menu again)
5. Click "+ New Product" button
6. Fill in product details:
   - Name: Enter product name
   - Username: Enter unique identifier
   - Description: Enter description
   - Product Type: Select from dropdown
   - Status: Select status
7. Upload product icon (optional)
8. Add tags (optional)
9. Configure delivery settings based on product type
10. Click "Save Product"
11. Verify product appears in product list

### Test: Add Funds

1. Login as any user
2. Open sidebar (click hamburger menu)
3. Click "Payments & Invoices" in sidebar
4. **⚠️ Close sidebar** (click hamburger menu again)
5. View current balance
6. Enter amount (e.g., $50)
7. Click "Add Funds"
8. Review fee breakdown in modal
9. Click "Create Invoice"
10. Verify invoice appears in table with "pending" status
11. Click dollar icon to pay invoice
12. Verify redirect to payment page

### Test: Invoice Expiration

1. Login as owner
2. Open sidebar (click hamburger menu)
3. Navigate to Payments section
4. **⚠️ Close sidebar** (click hamburger menu again)
5. Check for old invoices (>3 days)
6. Refresh the page
7. Verify old invoices show as "expired"
8. Try to create new invoice
9. Verify maximum pending invoice limit is respected

## Common UI Elements

### Buttons

- **Primary buttons**: Blue background, white text
- **Secondary buttons**: Gray background
- **Danger buttons**: Red background (delete actions)
- **Icon buttons**: Small circular buttons with icons

### Forms

- **Text inputs**: Standard input fields with labels
- **Dropdowns**: Select elements with options
- **Checkboxes**: Toggle switches or checkboxes
- **File uploads**: Click to upload or drag-and-drop

### Modals

- **Authentication modal**: Login/register forms
- **Confirmation modals**: Confirm actions (delete, create invoice)
- **Details modals**: View detailed information
- **Close button**: X icon in top-right corner

### Tables

- **Sortable columns**: Click column header to sort
- **Action buttons**: Icons in last column
- **Status badges**: Colored badges showing status
- **Pagination**: Navigate between pages (if applicable)

### Status Badges

- **Active**: Green badge
- **Inactive**: Gray badge
- **Pending**: Yellow/orange badge
- **Completed**: Blue badge
- **Expired**: Red badge
- **Cancelled**: Dark gray badge

## Debugging Tips

### Taking Snapshots

Use the snapshot tool to capture the current page state:
- Shows all interactive elements
- Displays element IDs and classes
- Helps identify correct selectors

### Common Issues

1. **Element not found**:
   - Take a snapshot to see available elements
   - Check if element is in a modal or dropdown
   - Verify element is visible (not hidden)

2. **Click not working**:
   - Wait for page to fully load
   - Check if element is covered by another element
   - Try clicking parent element

3. **Form submission fails**:
   - Verify all required fields are filled
   - Check for validation errors
   - Ensure correct input types

4. **Navigation issues**:
   - Check current URL
   - Verify user is logged in
   - Check user role/permissions

### Best Practices

1. **Wait for elements**: Always wait for elements to be visible before interacting
2. **Use specific selectors**: Prefer IDs over classes when available
3. **Verify state changes**: Check that actions produce expected results
4. **Test different roles**: Test with owner, admin, and user accounts
5. **Clean up test data**: Remove test products, invoices, etc. after testing

### Test Accounts

- **Owner**: `owner@gmail.com` / `test1234`
- **Admin**: `e1@gmail.com`, `e2@gmail.com` / `test1234`
- **Users**: `e4@gmail.com` through `e10@gmail.com` / `test1234`

## Glassy Effect UI Standard

All UI elements must follow the "Glassy Effect" standard for consistent, modern appearance.

### Core CSS Properties
```css
/* Standard Glassy Effect */
background: rgba(255, 255, 255, 0.05);
backdrop-filter: blur(10px);
-webkit-backdrop-filter: blur(10px);
border: 1px solid rgba(255, 255, 255, 0.1);
border-radius: 8px;
```

### Light Mode Adjustments
For light mode, use slightly more opaque backgrounds to maintain readability while preserving translucency:
```css
[data-theme="light"] .element {
  background: rgba(255, 255, 255, 0.4);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  border-color: rgba(0, 0, 0, 0.08);
}
```

### Elements Requiring Glassy Effect
- **Tables**: Wrapper, headers, body sections
- **Cards**: Stat cards, info cards, product cards
- **Modals**: Modal content, detail items, sections
- **Input Areas**: Chat inputs, form containers
- **Navigation**: Pagination, tabs, filter bars

### Testing Glassy Effect
When testing UI changes:
1. Verify elements have translucent backgrounds
2. Check that page gradient shows through elements
3. Test in both light and dark modes
4. Ensure backdrop blur is visible

## Updating This Guide

This guide should be updated when:
- New UI features are added
- Navigation structure changes
- New testing workflows are established
- Common issues are discovered
- Glassy effect standards change

Keep this guide current to ensure effective UI testing!
