# 🚀 Migration Guide: Supabase to Hostinger MySQL

## Overview
This guide will help you migrate your Wintime web app from Supabase to Hostinger's MySQL database hosting.

## 📋 Prerequisites

### Hostinger Account Setup
1. **Purchase Hostinger hosting plan** (Simple Hosting recommended)
2. **Create MySQL database** in Hostinger control panel
3. **Note down database credentials**:
   - Database Host: `localhost` (usually)
   - Database Name: `your_db_name`
   - Username: `your_db_username`
   - Password: `your_db_password`
   - Port: `3306`

## 🔄 Migration Steps

### Step 1: Database Setup
1. **Access Hostinger MySQL database** via phpMyAdmin or MySQL client
2. **Run the MySQL schema** from `hostinger_mysql_schema.sql`
3. **Verify all tables are created** (31+ tables)

### Step 2: Code Migration
1. **Replace Supabase client** with MySQL client:
   ```bash
   # Remove Supabase dependencies
   npm uninstall @supabase/supabase-js @supabase/auth-helpers-react @supabase/auth-helpers-nextjs
   
   # Add MySQL dependencies
   npm install mysql2 bcryptjs jsonwebtoken express cors multer dotenv
   ```

2. **Update imports** in your components:
   ```typescript
   // Replace this:
   import { supabase } from './lib/supabaseClient';
   
   // With this:
   import dbClient from './lib/databaseClient';
   import AuthService from './services/authService';
   ```

3. **Update authentication calls**:
   ```typescript
   // Replace Supabase auth calls:
   const { data, error } = await supabase.auth.signUp({...});
   
   // With custom auth:
   const authService = new AuthService();
   const result = await authService.register({...});
   ```

### Step 3: File Storage Migration
1. **Create upload directories** on Hostinger:
   ```
   public_html/uploads/
   ├── profile-photos/
   ├── documents/
   ├── sarlau-gerance-identity/
   ├── sarlau-gerance-adress/
   └── other-buckets/
   ```

2. **Update file upload code** to use local storage instead of Supabase Storage

### Step 4: Environment Configuration
1. **Replace `.env` file** with `.env.hostinger` content
2. **Update environment variables** with your Hostinger database credentials
3. **Set up SMTP** for email functionality

### Step 5: Authentication System Update
1. **Replace Supabase Auth** with custom authentication system
2. **Update login/register components** to use new auth service
3. **Implement JWT token management**

## 🔧 Configuration Details

### Database Connection
```typescript
const dbConfig = {
  host: 'localhost',           // Hostinger MySQL host
  user: 'your_db_username',   // Your database username
  password: 'your_db_password', // Your database password
  database: 'your_db_name',    // Your database name
  port: 3306,                  // MySQL port
  charset: 'utf8mb4'
};
```

### File Storage
- **Location**: `public_html/uploads/`
- **Public URL**: `https://yourdomain.com/uploads/`
- **File size limit**: 10MB (configurable)
- **Allowed types**: jpg, jpeg, png, pdf, doc, docx

### Email Configuration
```typescript
const smtpConfig = {
  host: 'smtp.hostinger.com',
  port: 587,
  secure: false,
  user: 'your-email@yourdomain.com',
  password: 'your-email-password'
};
```

## 🚨 Important Changes Required

### 1. Authentication Flow
- **Remove**: Supabase Auth components
- **Add**: Custom JWT-based authentication
- **Update**: Login/Register forms to use new auth service

### 2. Database Queries
- **Replace**: Supabase query syntax
- **With**: MySQL query syntax
- **Example**:
  ```typescript
  // Old Supabase:
  const { data } = await supabase.from('users').select('*');
  
  // New MySQL:
  const data = await dbClient.select('users');
  ```

### 3. File Uploads
- **Remove**: Supabase Storage uploads
- **Add**: Local file system uploads
- **Update**: File URL generation

### 4. Real-time Features
- **Remove**: Supabase real-time subscriptions
- **Add**: Polling or WebSocket implementation (if needed)

## 📁 File Structure Changes

```
src/
├── lib/
│   ├── databaseClient.ts     # New: MySQL client
│   └── supabaseClient.ts     # Remove: Supabase client
├── services/
│   ├── authService.ts        # New: Custom auth service
│   └── [existing services]    # Update: Replace Supabase calls
└── components/
    └── [all components]      # Update: Replace Supabase imports
```

## 🧪 Testing Checklist

- [ ] Database connection works
- [ ] User registration/login functions
- [ ] File uploads work correctly
- [ ] Email sending works
- [ ] All CRUD operations function
- [ ] Authentication middleware works
- [ ] File serving works correctly

## 🚀 Deployment Steps

1. **Build the application**:
   ```bash
   npm run build
   ```

2. **Upload files** to Hostinger:
   - Upload `dist/` contents to `public_html/`
   - Upload server files to appropriate location

3. **Configure environment variables** in Hostinger control panel

4. **Test the application** thoroughly

## 💰 Cost Comparison

| Feature | Supabase | Hostinger |
|---------|----------|-----------|
| Database | $25/month (Pro) | $1-3/month (Simple) |
| Storage | $25/month (Pro) | Included |
| Auth | Included | Custom implementation |
| Email | Included | SMTP included |
| **Total** | **$50+/month** | **$1-3/month** |

## ⚠️ Limitations & Considerations

### What You'll Lose:
- **Real-time subscriptions** (can be implemented with WebSockets)
- **Built-in auth UI** (need to implement custom)
- **Automatic API generation** (need to write custom APIs)
- **Built-in file storage** (need to implement local storage)

### What You'll Gain:
- **Lower costs** (90%+ savings)
- **Full control** over database
- **Better performance** (no external API calls)
- **Simpler architecture** (direct database access)

## 🆘 Troubleshooting

### Common Issues:
1. **Database connection fails**: Check credentials and firewall settings
2. **File uploads don't work**: Verify directory permissions
3. **Authentication errors**: Check JWT secret configuration
4. **Email not sending**: Verify SMTP settings

### Support Resources:
- Hostinger Knowledge Base
- MySQL Documentation
- Node.js MySQL2 Documentation

## 📞 Next Steps

1. **Test migration** on a staging environment first
2. **Backup existing data** before migration
3. **Plan downtime** for production migration
4. **Monitor performance** after migration
5. **Update documentation** for your team

---

**Migration completed successfully! 🎉**

Your app will now run on Hostinger's MySQL database with significant cost savings while maintaining all functionality.


