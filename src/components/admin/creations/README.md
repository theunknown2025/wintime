# Creation Steps Components

This directory contains all the components for managing the 6-step company creation process. Each step is implemented as a separate component that handles file uploads, form data, and email notifications.

## Overview

The creation process follows this workflow:

1. **Dénomination** (Step 1) - Company name and negative certificate
2. **Documents Juridique** (Step 2) - Legal documents and statutes
3. **Enregistrement Fiscale** (Step 3) - Tax registration documents
4. **Immatriculation** (Step 4) - Registration and Kbis extract
5. **Publications Légales** (Step 5) - Legal publication announcements
6. **Finalisation** (Step 6) - Final administrative documents

## Components

### Step 3: CreationEnregistrementFiscale
- **Files**: Quittance, Contrat de domiciliation/bail enregistré
- **Database Table**: `enregistrement_fiscale`
- **Storage Path**: `{demandeId}/enregistrement_fiscale/`

### Step 4: CreationImmatriculation
- **Files**: Extrait Kbis (optional)
- **Form Data**: Date de dépôt, Numéro d'immatriculation
- **Database Table**: `immatriculation`
- **Storage Path**: `{demandeId}/immatriculation/`

### Step 5: CreationPublicationsLegales
- **Files**: Annonce journal d'annonces légales, Annonce bulletin officiel
- **Form Data**: Journal/bulletin numbers and publication dates
- **Database Table**: `publications_legales`
- **Storage Path**: `{demandeId}/publications_legales/`

### Step 6: CreationFinalisation
- **Files**: 
  - Modèle J
  - Attestation d'inscription à la TP
  - Bulletin de notification de l'identifiant fiscal
  - Affiliation à la CNSS
- **Form Data**: Numéro TP, Identifiant fiscal, Numéro CNSS, Date de finalisation
- **Database Table**: `finalisation`
- **Storage Path**: `{demandeId}/finalisation/`

## Database Schema

Each step has its corresponding table with the following common structure:
- `id` (UUID, Primary Key)
- `demande_id` (UUID, Foreign Key to demandes table)
- File path and URL columns for each document
- Form data columns specific to each step
- `created_at`, `updated_at` timestamps
- `edited_by` (UUID, references users table)

## File Management

### Storage Configuration
- **Bucket**: `creation-documents`
- **File Types**: PDF only
- **Size Limit**: 5MB per file
- **Public Access**: Enabled for document sharing

### File Naming Convention
```
{demandeId}/{step_name}/{document_type}.{extension}
```

Examples:
- `123e4567-e89b-12d3-a456-426614174000/enregistrement_fiscale/quittance.pdf`
- `123e4567-e89b-12d3-a456-426614174000/finalisation/modele_j.pdf`

## Email Notifications

Each component includes email functionality using EmailJS:
- **Service**: Sends completion notifications to users
- **Templates**: Step-specific email templates
- **Content**: Includes file download links and step summary

## Features

### Common Features (All Components)
- File upload validation (PDF only, 5MB max)
- Form data persistence
- Email notifications
- Error handling and user feedback
- Loading states during operations
- Existing data fetching and display

### Specific Features by Step

#### Step 3 (Enregistrement Fiscale)
- Dual file upload: Quittance + Contrat
- Email includes both document links

#### Step 4 (Immatriculation)
- Date picker for deposit date
- Optional registration number field
- Optional Kbis extract upload

#### Step 5 (Publications Légales)
- Dual publication tracking (Journal + Bulletin)
- Publication dates and numbers
- Separate file uploads for each publication

#### Step 6 (Finalisation)
- Four document types
- Administrative identifiers (TP, Fiscal, CNSS)
- Completion date tracking
- Comprehensive final email notification

## Usage

```typescript
import { 
  CreationEnregistrementFiscale,
  CreationImmatriculation,
  CreationPublicationsLegales,
  CreationFinalisation 
} from '@/components/admin/creations';

// In your component
<CreationEnregistrementFiscale
  demandeId={demandeId}
  onSave={() => console.log('Step saved')}
  onBack={() => console.log('Go back')}
/>
```

## Integration with MCP

All components are integrated with the Supabase MCP server for:
- Real-time database operations
- File storage management
- Data validation and constraints
- Performance monitoring through indexes

## Error Handling

- File validation (type, size)
- Database error handling
- Email service error handling
- User-friendly error messages
- Graceful fallbacks for missing data 