# Profile Components

This directory contains components for managing user profiles with extended information.

## Components

### ProfileForm
- Main component for editing extended user profile information
- Includes personal details, documents, and contact information
- **Now uses Supabase database** for persistent storage
- Supports profile photo upload to Supabase Storage

### PhotoUpload
- Component for uploading and managing profile photos
- Supports drag & drop and click to upload
- **Integrates with Supabase Storage** for photo storage
- Automatic image optimization and validation

### profileService
- Service class for managing profile data operations
- **Uses Supabase** for database operations instead of localStorage
- Handles CRUD operations for user profiles
- Manages photo upload/deletion in Supabase Storage

## Database Schema

### user_profiles table
```sql
CREATE TABLE user_profiles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  first_name VARCHAR(255),
  last_name VARCHAR(255),
  email VARCHAR(255),
  phone VARCHAR(50),
  birth_date DATE,
  birth_place VARCHAR(255),
  nationality VARCHAR(100),
  id_document_type VARCHAR(50) CHECK (id_document_type IN ('passport', 'id_card', 'driving_license', 'residence_permit')),
  id_document_number VARCHAR(100),
  address TEXT,
  city VARCHAR(255),
  country VARCHAR(100),
  profile_photo TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

### Storage Bucket
- **profile-photos**: Stores user profile images
- Files organized by user ID in folders
- Public read access with authenticated write access
- 5MB file size limit

## Features

### Data Persistence
- ✅ **Database storage** using Supabase PostgreSQL
- ✅ **Row Level Security (RLS)** for data protection
- ✅ **Automatic timestamps** for created_at/updated_at
- ✅ **Image storage** in Supabase Storage bucket

### Validation
- ✅ Required field validation
- ✅ Email format validation
- ✅ File type and size validation for photos
- ✅ Form state management with error handling

### User Experience
- ✅ Real-time form validation
- ✅ Toast notifications for success/error states
- ✅ Loading states during operations
- ✅ Drag & drop photo upload
- ✅ Photo preview and removal

## Usage

```tsx
import ProfileForm from './ProfileForm';

function ProfilePage({ user }: { user: User }) {
  return (
    <div>
      <ProfileForm user={user} />
    </div>
  );
}
```

## Security

- RLS policies ensure users can only access their own profiles
- Photo uploads are restricted to authenticated users
- File type validation prevents malicious uploads
- Automatic cleanup of old photos when updating

## Storage Structure

```
profile-photos/
├── {user_id}/
│   ├── {user_id}_{timestamp}.jpg
│   └── {user_id}_{timestamp}.png
```

## Environment Variables Required

```env
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
``` 