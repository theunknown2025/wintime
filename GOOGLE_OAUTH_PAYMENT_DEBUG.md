# 🔍 Debug: Google OAuth Users Payment Status Issue

## 🎯 **Problem Description**
Google OAuth users' demandes are not showing payment status in the admin ListDemandes component.

## 🛠️ **Debug Steps Added**

### **1. Enhanced Logging**
I've added comprehensive logging to help identify the issue:

```javascript
// In ListDemandes.tsx fetchDemandes():
1. Debug log showing ALL demandes in database
2. Debug log showing demandes with edited_by != null
3. Debug log showing demandes with edited_by = null  
4. Debug log for each demande's payment info
```

### **2. Improved User Lookup**
The system now:
- ✅ Tries to find user by ID first (standard approach)
- ✅ Falls back to placeholder if user not found
- ✅ Shows "Utilisateur Introuvable" instead of crashing

## 🔍 **How to Debug**

### **Step 1: Check Console Logs**
1. Open the admin ListDemandes page
2. Open browser Developer Tools (F12)
3. Go to Console tab
4. Look for these logs:
   ```
   DEBUG: All demandes in database: [...]
   DEBUG: Demandes with edited_by not null: [...]
   DEBUG: Demandes with edited_by null: [...]
   Fetched demandes with user data: [...]
   Demande {id}: payment_status={status}, payment_method={method}, payment_amount={amount}, user_email={email}
   ```

### **Step 2: Identify the Issue**
Based on the logs, determine:
- ❓ **Are Google OAuth demandes in the database?**
- ❓ **Do they have `edited_by = null`?**
- ❓ **Do they have payment_status/payment_method filled?**
- ❓ **Are user_ids matching between demandes and users tables?**

## 🧩 **Possible Issues & Solutions**

### **Issue 1: Demandes Not Visible Due to edited_by Filter**
**Symptom:** Google OAuth demandes have `edited_by != null`
**Cause:** Some process is setting edited_by field for OAuth users
**Solution:** 
```sql
-- Check if Google OAuth demandes have edited_by set
SELECT id, user_id, edited_by, payment_status, created_at 
FROM demandes 
WHERE user_id IN (
  SELECT id FROM auth.users WHERE raw_app_meta_data->>'provider' = 'google'
);

-- Reset edited_by if needed
UPDATE demandes 
SET edited_by = NULL 
WHERE user_id IN (
  SELECT id FROM auth.users WHERE raw_app_meta_data->>'provider' = 'google'
);
```

### **Issue 2: User ID Mismatch**
**Symptom:** User shows as "Utilisateur Introuvable"
**Cause:** Google OAuth users have different IDs between auth.users and users table
**Solution:**
```sql
-- Find mismatched users
SELECT 
  d.id as demande_id,
  d.user_id as demande_user_id,
  au.email as auth_email,
  u.email as custom_email
FROM demandes d
LEFT JOIN auth.users au ON d.user_id = au.id
LEFT JOIN users u ON d.user_id = u.id
WHERE au.email IS NOT NULL AND u.email IS NULL;

-- Sync user profiles if needed
-- (This would be done programmatically)
```

### **Issue 3: Payment Status Not Updated**
**Symptom:** payment_status is null despite payment completion
**Cause:** Payment webhook not updating demandes table for OAuth users
**Check:**
```sql
-- Check payment transactions vs demandes payment status
SELECT 
  pt.demande_id,
  pt.status as transaction_status,
  d.payment_status as demande_payment_status,
  d.user_id
FROM payment_transactions pt
JOIN demandes d ON pt.demande_id = d.id
WHERE pt.status = 'completed' AND d.payment_status != 'completed';
```

### **Issue 4: Google OAuth Users Not Creating Demandes**
**Symptom:** No demandes at all for Google OAuth users
**Cause:** User creation/authentication flow not working properly
**Check:**
```sql
-- Find Google OAuth users without demandes
SELECT 
  au.id,
  au.email,
  au.created_at as auth_created,
  u.created_at as profile_created
FROM auth.users au
LEFT JOIN users u ON au.id = u.id
LEFT JOIN demandes d ON au.id = d.user_id
WHERE au.raw_app_meta_data->>'provider' = 'google'
  AND d.id IS NULL;
```

## 🚀 **Quick Fixes**

### **Fix 1: Reset edited_by for OAuth Users**
```sql
UPDATE demandes 
SET edited_by = NULL 
WHERE user_id IN (
  SELECT id FROM auth.users 
  WHERE raw_app_meta_data->>'provider' = 'google'
);
```

### **Fix 2: Manual Payment Status Update**
```sql
-- If payment was completed but status not updated
UPDATE demandes 
SET payment_status = 'completed',
    payment_method = 'card'
WHERE id IN (
  SELECT DISTINCT demande_id 
  FROM payment_transactions 
  WHERE status = 'completed'
) AND payment_status IS NULL;
```

## 📊 **Testing**

After applying fixes, test:
1. ✅ Google OAuth user can see their demandes in user dashboard
2. ✅ Admin can see Google OAuth user demandes in ListDemandes
3. ✅ Payment status shows correctly for completed payments
4. ✅ User information displays properly (not "Utilisateur Introuvable")

## 🔄 **Next Steps**

1. **Check console logs** to identify the specific issue
2. **Run SQL queries** to understand data state
3. **Apply appropriate fix** based on findings
4. **Remove debug logging** once issue is resolved
5. **Test end-to-end flow** with new Google OAuth users

## 📝 **Notes**

- Debug logging has been added temporarily
- Remove debug logs after issue is identified and fixed
- The hybrid auth system should handle both legacy and OAuth users seamlessly
- Payment status update happens in PaymentStatusService.ts

---

**🎯 Goal:** All users (legacy, new, and Google OAuth) should show their demandes with correct payment status in the admin interface.**
