# Admin Dashboard

This folder contains the main interactive dashboard components for the administrative interface.

## Structure

```
Dashboard/
├── index.tsx              # Main dashboard component with tabs
├── MainOverview.tsx       # Overview statistics and quick actions
├── DemandesDashboard.tsx  # Interactive demandes management
├── CreationsDashboard.tsx # Interactive creations management
└── README.md             # This file
```

## Features

### Main Dashboard (index.tsx)
- **Tabbed interface** with three main sections:
  - Vue d'ensemble (Overview)
  - Demandes (Requests)
  - Créations (Creations)
- **Responsive design** with mobile-friendly layout
- **Integrated navigation** within admin layout

### MainOverview.tsx
- **Real-time statistics** from Supabase database
- **Interactive stat cards** showing:
  - Total demandes
  - Demandes en cours (in progress)
  - Demandes terminées (completed)
  - Total créations
  - Nouvelles demandes (weekly)
  - Créations récentes (monthly)
- **Recent activity feed** with latest demandes
- **Quick action buttons** for common tasks
- **Loading states** and error handling

### DemandesDashboard.tsx
- **Interactive table** with sortable columns
- **Search functionality** by forme juridique, city, or ID
- **Status filtering** (draft, in_progress, completed, cancelled)
- **Real-time status updates** with database sync
- **Detailed modal view** for each demande
- **Responsive design** with mobile table scrolling
- **Status badges** with color coding
- **Action buttons** (view, edit, status change)

### CreationsDashboard.tsx
- **Interactive table** with document creations
- **Search functionality** across multiple fields
- **Location type filtering** (domiciliation, bail commercial)
- **Completion status tracking** with progress indicators
- **Detailed modal view** with comprehensive information
- **Company names management** (up to 3 options)
- **File tracking** (certificates, domiciliation, bail files)
- **Related demande information** with foreign key relationships

## Database Integration

All components integrate with Supabase database using:
- **Real-time queries** with proper error handling
- **Optimistic updates** for status changes
- **Foreign key relationships** between demandes and document_creation
- **Row Level Security (RLS)** compliance
- **Proper data fetching** with loading states

## Key Features

### Interactive Elements
- **Sortable columns** (click headers to sort)
- **Search filters** with real-time results
- **Status dropdowns** for quick updates
- **Modal dialogs** for detailed views
- **Responsive tables** with horizontal scrolling on mobile

### Data Visualization
- **Color-coded status badges** for easy recognition
- **Progress indicators** for completion tracking
- **Statistics cards** with icons and trends
- **Recent activity** with timestamps

### User Experience
- **Loading spinners** during data fetch
- **Empty states** with helpful messages
- **Hover effects** and transitions
- **Accessible button tooltips**
- **Mobile-responsive design**

## Usage

Import and use in the admin routes:

```tsx
import Dashboard from '@/components/admin/Dashboard';

// In your route component
<Dashboard user={user} onLogout={handleLogout} />
```

The dashboard automatically handles:
- Data fetching from Supabase
- State management
- User permissions
- Error handling
- Loading states

## Database Schema

The dashboard expects these tables:
- `demandes` - Main request table
- `document_creation` - Document creation details
- `wintime_user_profile` - User information

With proper foreign key relationships and RLS policies configured. 