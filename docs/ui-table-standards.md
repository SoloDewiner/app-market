# UI Table Standards & Pagination Guide

## Overview

This document provides detailed standards for implementing tables and pagination across the App Market application. All tables must follow these exact specifications to ensure consistency and maintainability.

## Reference Implementation

The **User Management Table** is the reference implementation located at:
- Component: `/frontend/src/components/Dashboard/UserManagement/UserList.js`
- Styles: `/frontend/src/components/Dashboard/UserManagement/UserList.css`

**ALL tables must exactly match this styling and behavior.**

## Table Styling Standards

### CSS Transparency Values (Exact Numbers Required)

#### Dark Mode (Primary Standard)
```css
/* Table Wrapper - Container */
.table-wrapper {
  background: rgba(255, 255, 255, 0.05);  /* 5% opacity */
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.1);
}

/* Table Header - Title Row */
.table thead {
  background: rgba(255, 255, 255, 0.08);  /* 8% opacity */
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
}

.table th {
  background: rgba(255, 255, 255, 0.08);  /* 8% opacity - SAME as thead */
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
}

/* Table Body */
.table tbody {
  background: rgba(255, 255, 255, 0.02);  /* 2% opacity */
}

.table tbody tr {
  background: rgba(0, 0, 0, 0);  /* Transparent by default */
}

.table tbody tr:hover {
  background: rgba(255, 255, 255, 0.08);  /* 8% opacity on hover */
}
```

#### Light Mode (Must Match Dark Mode)
```css
/* Light Mode - Use SAME values as dark mode */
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

### Common Mistakes to Avoid

1. **NEVER use these values in light mode**:
   - `rgba(255, 255, 255, 0.25)` for headers (too opaque)
   - `rgba(255, 255, 255, 0.4)` for headers (way too opaque)
   - `rgba(255, 255, 255, 0.9)` or `0.98` (solid white)

2. **ALWAYS use these values**:
   - Wrapper: `0.05` (5% opacity)
   - Header/Title: `0.08` (8% opacity)
   - Body: `0.02` (2% opacity)
   - Hover: `0.08` (8% opacity)

3. **Blur values must be**:
   - Wrapper: `blur(10px)`
   - Header: `blur(8px)`

## Pagination Standards

### Required Component
Use the common Pagination component: `/frontend/src/components/common/Pagination/`

### Implementation Pattern
```javascript
// State management
const [currentPage, setCurrentPage] = useState(1);
const [itemsPerPage, setItemsPerPage] = useState(10);

// Paginated data
const paginatedData = data.slice(
  (currentPage - 1) * itemsPerPage,
  currentPage * itemsPerPage
);

// Always render pagination (even if data.length <= itemsPerPage)
<Pagination
  currentPage={currentPage}
  totalPages={Math.ceil(data.length / itemsPerPage)}
  onPageChange={setCurrentPage}
  totalItems={data.length}
  itemsPerPage={itemsPerPage}
  onItemsPerPageChange={setItemsPerPage}  // REQUIRED to prevent errors
/>
```

### Pagination Rules

1. **Always show pagination** when there is at least 1 item
2. **Never conditionally hide** pagination based on item count
3. **Must pass onItemsPerPageChange** to prevent runtime errors
4. **Client-side pagination** for now (array slicing)
5. **Cookie persistence** is automatic

## Implementation Checklist

### For New Tables

- [ ] Copy exact CSS values from UserList.css
- [ ] Use `rgba(255, 255, 255, 0.05)` for wrapper background
- [ ] Use `rgba(255, 255, 255, 0.08)` for header background
- [ ] Use `rgba(255, 255, 255, 0.02)` for body background
- [ ] Set `border-radius: 8px` on wrapper
- [ ] Set `blur(10px)` on wrapper, `blur(8px)` on header
- [ ] Add pagination using common Pagination component
- [ ] Always render pagination (no conditional hiding)

### For Existing Tables

- [ ] Compare computed styles with User Management table
- [ ] Update light theme styles to match dark theme values
- [ ] Remove any `0.25`, `0.4`, `0.9`, or `0.98` opacity values
- [ ] Ensure pagination is always visible
- [ ] Test in both light and dark themes

## Testing Guide

### Browser Testing Steps
1. Navigate to User Management table (reference)
2. Take note of visual appearance
3. Navigate to table being tested
4. Compare visual appearance side-by-side
5. Use browser dev tools to check computed styles
6. Verify pagination controls are present

### Computed Style Verification
```javascript
// In browser console
const wrapper = document.querySelector('.table-wrapper');
const thead = document.querySelector('.table thead');
const th = document.querySelector('.table th');

console.log('Wrapper:', window.getComputedStyle(wrapper).backgroundColor);
console.log('Thead:', window.getComputedStyle(thead).backgroundColor);
console.log('TH:', window.getComputedStyle(th).backgroundColor);
```

Expected values should be:
- Wrapper: `rgba(255, 255, 255, 0.05)`
- Thead: `rgba(255, 255, 255, 0.08)`
- TH: `rgba(255, 255, 255, 0.08)`

## Files Successfully Standardized

1. **User Management Table** (`UserList.css`) - Reference standard
2. **User Detail View Tables** (`UserDetailView.css/.js`):
   - Subscriptions table
   - Invoices table  
   - Activity table
3. **Payments Table** (`Payments.css`)
4. **Common Table Component** (`common/Table/Table.css`)

## Future Tables to Standardize

When adding new tables:
- Admin Management tables
- Analytics tables
- Reports tables
- Any other data tables

Always reference the User Management table as the gold standard.
