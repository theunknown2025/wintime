# SARLAU Step Six Implementation

## Overview
This implementation creates a duplicate of `sarl_step_six.tsx` specifically for SARLAU (SARL Associé Unique) forms. The SARLAU step six component handles non-associate managers for single-associate SARL companies.

## Files Created

### 1. Component: `src/components/user/demandes/nouvelle-demande/steps/sarlau_step_six.tsx`
- **Purpose**: User interface for managing non-associate managers in SARLAU forms
- **Features**:
  - Yes/No question for having non-associate managers
  - Dynamic form for multiple managers
  - Personal information collection (name, nationality, birth details, identity documents)
  - File uploads for identity documents and address justification
  - Type of management selection (conjointe/disjointe) when multiple managers exist
  - Data persistence and loading
  - Form validation and error handling

### 2. Service: `src/services/sarlauGeranceService.ts`
- **Purpose**: Backend service for SARLAU gerance data management
- **Features**:
  - CRUD operations for SARLAU gerance data
  - File upload management to SARLAU-specific storage buckets
  - Data transformation between UI and database formats
  - Error handling and validation

### 3. Database Migration: `database_migrations/create_sarlau_gerance_tables.sql`
- **Tables Created**:
  - `sarlau_gerance_associe`: Main table for SARLAU management data
  - `sarlau_gerance_gerants`: Individual manager details
- **Storage Buckets**:
  - `sarlau-gerance-identity`: For identity document files
  - `sarlau-gerance-adress`: For address justification files
- **Security**: Row Level Security (RLS) policies and proper access controls

## Key Differences from SARL Step Six

### Storage Buckets
- **SARL**: `sarl-gerance-identity`, `sarl-gerance-adress`
- **SARLAU**: `sarlau-gerance-identity`, `sarlau-gerance-adress`

### Database Tables
- **SARL**: `sarl_gerance`, `sarl_gerance_gerants`
- **SARLAU**: `sarlau_gerance_associe`, `sarlau_gerance_gerants`

### Service Functions
- **SARL**: `saveSarlGerance`, `getSarlGeranceByDemandeId`, `deleteSarlGerance`
- **SARLAU**: `saveSarlauGerance`, `getSarlauGeranceByDemandeId`, `deleteSarlauGerance`

### Component Integration
- SARLAU step six is specifically rendered when:
  - `formData.formeJuridique` = "SARL"
  - `formData.structure` = "seul"

## Integration in NouvelleDemande.tsx

### Import Added
```typescript
import SarlauStepSix from './steps/sarlau_step_six';
```

### Wrapper Component
```typescript
const SarlauStepSixWrapper: React.FC<...> = ({ ... }) => {
  // Handles demande initialization and loading states
  // Renders SarlauStepSix component
};
```

### Step Six Logic Update
```typescript
case 6:
  // ... existing SAS logic ...
  } else if (formeJuridiqueStep6 === 'SARL' && structureStep6 === 'seul') {
    // SARLAU (SARL with single associate)
    return (
      <SarlauStepSixWrapper
        // ... props ...
      />
    );
  } else {
    // SARL with multiple associates
    // ... existing SARL logic ...
  }
```

## Features

### Form Management
- **Dynamic Manager Count**: Users can specify the number of non-associate managers
- **Accordion UI**: Each manager has their own expandable section
- **Real-time Validation**: Form validation with visual feedback
- **Auto-save**: Data is automatically saved as users input information

### File Management
- **Secure Upload**: Files are uploaded to dedicated SARLAU storage buckets
- **File Types**: Supports PNG, JPG, and PDF files
- **Size Limits**: Configurable file size limits (typically 10MB)
- **File Preview**: Users can view uploaded files

### Management Type Selection
- **Conditional Display**: Only shown when there are 2+ total managers
- **Options**: 
  - **Conjointe**: Requires agreement of all co-managers for company decisions
  - **Disjointe**: Each co-manager can act independently for the company

### Data Persistence
- **Database Storage**: All form data is stored in dedicated SARLAU tables
- **File Storage**: Documents are stored in separate storage buckets
- **State Management**: Form state is preserved across page refreshes
- **Error Recovery**: Graceful handling of save/load errors

## Usage

### For SARLAU Forms
When a user creates a SARL with structure "seul" (single associate), the system will:

1. **Step 5**: Use `SarlauStepFive` for associate information
2. **Step 6**: Use `SarlauStepSix` for non-associate managers (this implementation)
3. **Data Storage**: Save to SARLAU-specific tables and buckets
4. **UI Indicators**: Display "SARLAU" in component headers and save buttons

### Database Setup
Run the SQL migration script in your Supabase dashboard:
```sql
-- Execute database_migrations/create_sarlau_gerance_tables.sql
```

### Storage Bucket Setup
The migration script will create the necessary storage buckets with appropriate policies.

## Error Handling

### Service Level
- File upload errors with retry logic
- Database operation error handling
- Proper error message propagation

### Component Level
- Loading states during save operations
- User-friendly error messages via toast notifications
- Form validation with field-specific error indicators

### User Experience
- Clear visual feedback for all operations
- Graceful degradation on errors
- Ability to retry failed operations

## Security Features

### Database Security
- Row Level Security (RLS) enabled on all tables
- Users can only access their own demande data
- Foreign key constraints for data integrity

### File Security
- Storage bucket policies restrict access to authenticated users
- File type validation and size limits
- Secure file URL generation

### Data Validation
- Input sanitization and validation
- Type checking on all form inputs
- Required field validation

## Maintenance

### Adding New Fields
1. Update the `SarlauGerantNonAssocie` interface
2. Add corresponding database columns
3. Update the form UI in `sarlau_step_six.tsx`
4. Update the service functions for data mapping

### Modifying File Upload
1. Update bucket configuration in the service
2. Modify file validation rules
3. Update UI components for file handling

This implementation provides a complete, secure, and user-friendly solution for managing SARLAU non-associate managers while maintaining consistency with the existing codebase architecture. 