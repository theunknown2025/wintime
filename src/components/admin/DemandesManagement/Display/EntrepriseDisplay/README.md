# EntrepriseDisplay Components

This folder contains specialized fetcher components for displaying enterprise demande information based on legal form (forme juridique) and structure.

## Components Overview

### Core Components

- **`VersionEntreprise.tsx`** - Main container component that organizes all sections in accordions
- **`ClientInfoFetcher.tsx`** - Fetches and displays client information from users table
- **`SecteurActiviteFetcher.tsx`** - Fetches sector activity information
- **`DocumentCreationFetcher.tsx`** - Fetches document creation data with file handling
- **`ActionnairesFetcher.tsx`** - Fetches shareholders/associates based on legal form
- **`GeranceFetcher.tsx`** - Fetches management information based on legal form  
- **`ComplementaryElementsFetcher.tsx`** - Fetches complementary elements and accounting services

## Legal Form Support

### Supported Legal Forms:
- **SARL** (Société à Responsabilité Limitée)
- **SARLAU** (SARL à Associé Unique)
- **SAS** (Société par Actions Simplifiée)
- **SASAU** (SAS à Associé Unique)

### Data Fetching Logic:

#### Actionnaires/Associés:
- **SARLAU (seul)**: `getSarlauAssocieByDemandeId` → single associate
- **SASAU (seul)**: `getSasauActionnaireByDemandeId` → single shareholder
- **SARL (plusieurs)**: `getSarlAssocies` → multiple associates
- **SAS (plusieurs)**: `getSasAssocies` → multiple shareholders

#### Gérance:
- **SARL/SARLAU**: `getSarlGeranceByDemandeId` → SARL management
- **SAS/SASAU**: `getSasGeranceByDemandeId` → SAS management

## Features

### Smart Data Display:
- Automatically detects legal form and structure
- Shows appropriate fields based on company type
- Handles both single and multiple stakeholder scenarios
- Displays detailed information for all persons (physical and moral)

### File Handling:
- Document viewing capabilities
- File download functionality
- Secure file access through fileUploadService

### Error Handling:
- Loading states for all components
- Error display with user-friendly messages
- Graceful fallbacks for missing data

### Responsive Design:
- Collapsible accordion sections
- Clean, organized information display
- Consistent styling across all components

## Usage

```tsx
import VersionEntreprise from './Display/EntrepriseDisplay/VersionEntreprise';

<VersionEntreprise 
  demande={demandeDetails}
  accordionValue={accordionValue}
  onAccordionValueChange={setAccordionValue}
/>
```

## Data Structure

Each fetcher component expects a `demandeId` and relevant parameters based on the legal form and structure of the company being displayed.

All components are designed to handle:
- Loading states
- Error states  
- Empty data scenarios
- Dynamic legal form variations 