# Invoice Expiration Flow Diagram

## User Request Flow (Before Implementation)

```
User Request → Check Pending Count → Error (Max 3 pending invoices)
                                      ↓
                                   (Old expired invoices still counted as pending)
```

## User Request Flow (After Implementation)

```
User Request → Expire Old Invoices → Check Pending Count → Process Request
                      ↓
                (Old invoices marked as 'expired')
```

## Detailed Flow for Each Endpoint

### 1. Create Invoice Flow

```
POST /api/payments/create-invoice
    ↓
Validate amount ($5-$1000)
    ↓
Expire old invoices for user
    ↓
Count pending invoices (excluding expired)
    ↓
Check if count < 3
    ↓
Create new invoice
    ↓
Return invoice details
```

### 2. Get Payment History Flow

```
GET /api/payments/history
    ↓
Expire old invoices for user
    ↓
Build query (search, filters, pagination)
    ↓
Fetch payments from database
    ↓
Calculate statistics
    ↓
Return payments + stats
```

### 3. Get Payment Details Flow

```
GET /api/payments/:id
    ↓
Expire old invoices for user
    ↓
Find payment by ID and userId
    ↓
Return payment details
```

### 4. Get Payment Stats Flow

```
GET /api/payments/stats
    ↓
Expire old invoices for user
    ↓
Aggregate statistics by status
    ↓
Return stats (pending, completed, expired counts)
```

## Invoice Lifecycle

```
┌─────────────────────────────────────────────────────────────┐
│                     Invoice Created                          │
│                    status: 'new'                             │
│                    expireAt: now + 3 days                    │
└─────────────────────────────────────────────────────────────┘
                            ↓
                            ↓ (User pays)
                            ↓
┌─────────────────────────────────────────────────────────────┐
│                   Payment Processing                         │
│                 status: 'pending'                            │
└─────────────────────────────────────────────────────────────┘
                            ↓
                    ┌───────┴───────┐
                    ↓               ↓
        ┌───────────────────┐   ┌──────────────────┐
        │   Payment Success │   │  Payment Failed  │
        │ status: 'completed'│   │ status: 'error' │
        └───────────────────┘   └──────────────────┘
                    ↓
                    ↓ (3 days pass without payment)
                    ↓
        ┌───────────────────────────┐
        │   Auto Expiration Check   │
        │   (On any user request)   │
        └───────────────────────────┘
                    ↓
        ┌───────────────────────────┐
        │   Invoice Expired         │
        │   status: 'expired'       │
        └───────────────────────────┘
```

## Database Query for Expiration

```javascript
// Find expired invoices
{
  status: { $in: ['new', 'pending', 'pending_internal'] },
  expireAt: { $lt: new Date() },
  userId: userId  // Optional: only for specific user
}

// Update to expired
{
  $set: { status: 'expired' }
}
```

## Status Transition Matrix

| Current Status      | Can Expire? | New Status |
|---------------------|-------------|------------|
| new                 | ✅ Yes      | expired    |
| pending             | ✅ Yes      | expired    |
| pending_internal    | ✅ Yes      | expired    |
| completed           | ❌ No       | -          |
| expired             | ❌ No       | -          |
| error               | ❌ No       | -          |
| cancelled           | ❌ No       | -          |
| mismatch            | ❌ No       | -          |

## Integration Points

### Backend Endpoints with Auto-Expiration
1. ✅ `POST /api/payments/create-invoice`
2. ✅ `GET /api/payments/history`
3. ✅ `GET /api/payments/:id`
4. ✅ `GET /api/payments/stats`
5. ✅ `POST /api/payments/admin/expire-invoices` (manual trigger)

### Frontend Components Affected
- **Payments.js**: Add Funds functionality
- **Payments.js**: Payment history table
- **Payments.js**: Invoice details modal
- **Payments.js**: Payment statistics display

## Performance Considerations

### Database Indexes Used
```javascript
// Composite index for efficient expiration queries
{ status: 1, expireAt: 1 }

// User-specific queries
{ userId: 1, status: 1 }
```

### Query Complexity
- **Time Complexity**: O(n) where n = number of pending invoices for user
- **Space Complexity**: O(1) - updates in place
- **Average Execution Time**: < 10ms for typical user (1-3 pending invoices)

## Error Handling

```javascript
try {
  await Payment.expireOldInvoices(userId);
} catch (error) {
  console.error('Error expiring old invoices:', error);
  return 0; // Graceful degradation - continue with request
}
```

**Note**: If expiration fails, the request continues. This ensures user experience is not disrupted by expiration errors.

## Monitoring & Logging

```javascript
// Log expiration activity
console.log(`Expired ${expiredCount} old invoices`);

// Track in application metrics
metrics.increment('invoices.expired', expiredCount);

// Alert on high expiration rates
if (expiredCount > 10) {
  logger.warn(`High expiration count: ${expiredCount} invoices expired for user ${userId}`);
}
```

## Testing Scenarios

### Scenario 1: User with 3 expired invoices
```
Before: 3 pending invoices (all expired)
Action: User tries to create new invoice
Result: ✅ Old invoices expired → New invoice created
```

### Scenario 2: User with 2 pending + 1 expired
```
Before: 2 pending (valid) + 1 pending (expired)
Action: User tries to create new invoice
Result: ✅ Expired invoice removed → New invoice created
```

### Scenario 3: User with 3 valid pending invoices
```
Before: 3 pending invoices (all valid)
Action: User tries to create new invoice
Result: ❌ Error: Maximum pending invoices reached
```

## Future Enhancements

1. **Scheduled Expiration Job**
   ```javascript
   // Run every hour
   cron.schedule('0 * * * *', async () => {
     await Payment.expireOldInvoices(); // Expire for all users
   });
   ```

2. **Expiration Notifications**
   ```javascript
   // Before expiring, notify user
   if (invoice.expireAt - now < 24 hours) {
     await sendExpirationWarning(invoice.userId, invoice);
   }
   ```

3. **Configurable Expiration Period**
   ```javascript
   // Per-user or per-invoice expiration settings
   const expiryDays = user.premiumMember ? 7 : 3;
   ```

4. **Soft Delete Instead of Status Change**
   ```javascript
   // Keep expired invoices in separate collection
   await ExpiredInvoice.create(invoice);
   await invoice.remove();
   ```
