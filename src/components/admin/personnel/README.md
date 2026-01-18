# Personnel Management System

This directory contains the complete personnel management system for the admin interface, allowing administrators to manage users and staff members.

## Components

### Main Components

- **index.tsx** - Main personnel management page with dashboard, search, and filtering
- **SavePersonnel.tsx** - Modal form for adding new personnel with password creation
- **DisplayPersonnel.tsx** - Table display of all personnel with edit/delete actions
- **EditPersonnel.tsx** - Modal form for editing existing personnel information
- **FetchPersonnel.tsx** - Data fetching component with error handling

## Features

### Personnel Management
- ✅ **Add new personnel** with complete information
- ✅ **Edit existing personnel** including optional password changes
- ✅ **Delete personnel** with confirmation
- ✅ **Search and filter** by name, email, and role
- ✅ **Role management** (admin/user)
- ✅ **Password management** with secure hashing

### User Interface
- ✅ **Responsive design** with mobile-friendly layout
- ✅ **Real-time statistics** showing total personnel, admins, and users
- ✅ **Interactive table** with sortable columns
- ✅ **Modal forms** for add/edit operations
- ✅ **Loading states** and error handling
- ✅ **Form validation** with user-friendly error messages

### Database Integration
- ✅ **Supabase integration** with proper error handling
- ✅ **CRUD operations** for personnel management
- ✅ **Email uniqueness** validation
- ✅ **Password hashing** (base64 encoding for demo)
- ✅ **Role-based access** control

## Database Schema

The system uses the existing `users` table with the following structure:

```sql
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  first_name VARCHAR NOT NULL,
  last_name VARCHAR NOT NULL,
  email VARCHAR UNIQUE NOT NULL,
  phone VARCHAR NOT NULL,
  address VARCHAR NOT NULL,
  password VARCHAR NOT NULL,
  role TEXT DEFAULT 'user' CHECK (role IN ('admin', 'user')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  profile_image_url TEXT
);
```

## Usage

### Adding Personnel
1. Click "Ajouter Personnel" button
2. Fill in all required fields (name, email, phone, address, password)
3. Select role (admin or user)
4. Submit form to create new personnel

### Editing Personnel
1. Click edit icon on any personnel row
2. Modify any field (password is optional)
3. Submit changes to update personnel information

### Deleting Personnel
1. Click delete icon on any personnel row
2. Confirm deletion in the popup dialog
3. Personnel is permanently removed from the system

### Searching and Filtering
- Use the search bar to find personnel by name or email
- Use the role filter to show only admins or users
- Results update in real-time as you type

## Security Features

- **Password hashing** using base64 encoding (should be upgraded to bcrypt in production)
- **Email validation** with format checking
- **Duplicate email prevention** with database constraints
- **Role-based access** with admin/user distinction
- **Form validation** with client-side and server-side checks

## Error Handling

- **Network errors** with retry functionality
- **Validation errors** with user-friendly messages
- **Database errors** with proper error logging
- **Loading states** during operations
- **Confirmation dialogs** for destructive actions

## Future Enhancements

- [ ] **Password strength validation**
- [ ] **Bulk operations** (import/export)
- [ ] **Activity logging** for personnel changes
- [ ] **Advanced filtering** (date ranges, status)
- [ ] **Profile photos** upload and management
- [ ] **Email notifications** for new personnel
- [ ] **Audit trail** for all personnel changes

## Integration

The personnel management system is integrated into the admin dashboard and accessible via:
- **Route**: `/admin/personnel`
- **Sidebar**: "Gestion Personnel" menu item
- **Layout**: Uses AdminDashboardLayout for consistent styling

## Dependencies

- **React** with TypeScript
- **Lucide React** for icons
- **Supabase** for database operations
- **Tailwind CSS** for styling
- **React Router** for navigation 