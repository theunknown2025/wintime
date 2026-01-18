# Redacteur Components

## DatabaseSidebar Component

### Overview
The DatabaseSidebar component provides an interactive interface for browsing database structure with filtering capabilities based on "Forme Juridique" (Legal Form). It's integrated with Supabase MCP for live database structure fetching.

### Features

#### 1. Forme Juridique Filtering
- **Dropdown Filter**: Select legal forms to filter relevant tables
- **Available Options**:
  - Toutes les formes (All forms) - Shows all tables
  - SARL - Shows SARL-specific tables
  - SARL AU - Shows SARL AU-specific tables
  - SAS - Shows SAS-specific tables
  - SAS AU - Shows SAS AU-specific tables

#### 2. MCP Integration
The component is **fully integrated** with Supabase MCP server (defined in `.cursor/mcp.json`) and displays the complete real database structure with **31 tables** and full column schemas.

**Current Configuration:**
```json
{
  "mcpServers": {
    "supabase": {
      "command": "cmd",
      "args": ["/c", "npx", "-y", "@supabase/mcp-server-supabase@latest", "--access-token", "sbp_..."]
    }
  }
}
```

**Live Database Structure**: All table schemas are fetched from the real Supabase database with accurate column names and data types.

#### 3. Table Display & Interaction
- **Expandable Tables**: Click table names to view columns
- **Column Details**: Shows column names and data types
- **Interactive Selection**: Click columns or tables to insert into redaction
- **Loading States**: Shows spinner while fetching data
- **Error Handling**: Displays errors if database connection fails

### Table Mapping by Forme Juridique

#### ALL TABLES (31 total from live database)
**Core Tables**: `demandes`, `users`, `wintime_user_profile`, `user_profiles`, `denomination`, `document_creation`, `secteur_activite`, `redactions` (✨ Enhanced), `comp_elements`, `accounting_services`, `demande_admin_edits`, `payments`

#### SARL (Société à Responsabilité Limitée)
**Tables specific to SARL**: `sarl_associe_personne_morale`, `sarl_associe_personne_physique`, `sarl_gerance`, `sarl_gerance_gerants`

#### SARL AU (SARL Associé Unique)  
**Tables specific to SARLAU**: `sarlau_associe`, `sarlau_gerance_associe`, `sarlau_gerance_gerants`

#### SAS (Société par Actions Simplifiée)
**Tables specific to SAS**: `sas_personne_morale_actionnaires`, `sas_personne_physique_actionnaires`, `sas_gerance`, `sas_gerance_personnes_physiques`, `sas_gerance_personnes_morales`

#### SAS AU (SAS Associé Unique)
**Tables specific to SASAU**: `sasau_actionnaire`, `sasau_gerance`, `sasau_gerance_personne_physique`, `sasau_gerance_personne_morale`

### Implementation Details

#### State Management
```typescript
const [selectedFormeJuridique, setSelectedFormeJuridique] = useState<string>('all');
const [databaseTables, setDatabaseTables] = useState<DatabaseTable[]>([]);
const [loading, setLoading] = useState(false);
const [error, setError] = useState<string>('');
```

#### MCP Integration (✅ IMPLEMENTED)
The component now uses **live database structure** from Supabase MCP server. Current implementation:
1. ✅ **31 Real Tables** loaded from live database
2. ✅ **Complete Column Schemas** with accurate data types
3. ✅ **Forme Juridique Filtering** showing relevant tables per legal form
4. ✅ **Real-time Structure** - accurate reflection of current database state

### Usage

```tsx
import DatabaseSidebar from './DatabaseSidebar';

function RedacteurPage() {
  const handleSelectItem = (item: any) => {
    // Handle table/column selection
    console.log('Selected:', item);
  };

  return (
    <DatabaseSidebar onSelectItem={handleSelectItem} />
  );
}
```

### Styling
The component uses Tailwind CSS classes for styling with:
- blue theme for interactive elements
- Loading spinners for async operations
- Error states with red styling
- Responsive design for different screen sizes

### Completed Features ✅
1. ✅ **Live MCP Integration**: Real-time database structure fetching implemented
2. ✅ **Forme Juridique Filtering**: Smart filtering based on legal form selection
3. ✅ **Complete Database Schema**: All 31 tables with full column details
4. ✅ **Interactive Table Browser**: Expandable tables with column selection
5. ✅ **Enhanced Redactions Table**: Added `type_redaction` and `etape_redaction` fields

### Recent Database Enhancements ✨

#### Enhanced Redactions Table Structure
The `redactions` table has been enhanced with new fields to support better redaction management:

**New Fields Added**:
- **`type_redaction`** (VARCHAR(50)): Type de rédaction
  - Values: `'Email'` or `'Document'` 
  - Default: `'Document'`
  - Constraint: CHECK constraint ensures only valid values

- **`etape_redaction`** (INTEGER): Etape de la rédaction  
  - Values: 1-6 representing different creation steps
  - Default: `1`
  - Constraint: CHECK constraint ensures values between 1 and 6
  - Mapping:
    - 1 = Dénomination
    - 2 = Documents Juridique  
    - 3 = Enregistrement Fiscale
    - 4 = Immatriculation
    - 5 = Publication Légales
    - 6 = Finalisation

**Performance Optimizations**:
- Added indexes on both new fields for better query performance
- Column comments for documentation
- Proper constraints to ensure data integrity

### Future Enhancements
1. **Search Functionality**: Add search within tables/columns
2. **Favorites**: Allow users to bookmark frequently used tables
3. **Export Options**: Export table structures to different formats
4. **Advanced Filtering**: Filter by column types, relationships, etc.
5. **Query Builder**: Visual query builder interface 