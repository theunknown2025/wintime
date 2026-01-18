# ProgressHandler Component

## Overview

The `ProgressHandler` component calculates and displays the progress of a demande (request) through the company creation process. It provides a visual progress bar with percentage and step completion details.

## Features

- **Real-time Progress Calculation**: Fetches data from multiple database tables to determine step completion
- **Visual Progress Bar**: Shows progress with a blue progress bar
- **Percentage Display**: Shows exact completion percentage
- **Step Counter**: Displays completed steps vs total steps
- **Detailed View**: Optional detailed breakdown of each step's completion status
- **Loading States**: Handles loading and error states gracefully

## Props

```typescript
interface ProgressHandlerProps {
  demandeId: string;        // The ID of the demande to track
  className?: string;        // Optional CSS classes
  showDetails?: boolean;     // Whether to show detailed step breakdown
}
```

## Step Flow

The component tracks progress through 10 steps based on the nouvelle demande progress bar:

1. **🔍 Présentation** - Always considered completed if demande exists
2. **🏛 Forme Juridique** - Completed when `forme_juridique` is set
3. **📍 Informations Création** - Completed when `city` and `timeframe` are set
4. **🎯 Secteur Activité** - Completed when data exists in `secteur_activite` table
5. **📄 Documents Création** - Completed when data exists in `document_creation` table
6. **👥 Actionnaires/Associés** - Completed based on forme juridique:
   - SARL: Checks `sarl_associe_personne_physique` and `sarl_associe_personne_morale`
   - SAS: Checks `sas_personne_physique` and `sas_personne_morale`
   - SARLAU: Checks `sarlau_associe`
   - SASAU: Checks `sasau_actionnaire`
7. **👤 Gérance** - Completed based on forme juridique:
   - SARL: Checks `sarl_gerance`
   - SAS: Checks `sas_gerance`
   - SASAU: Checks `sasau_gerance`
8. **📝 Éléments Complémentaires** - Completed when data exists in `comp_elements` table
9. **💳 Paiement** - Completed when payment step is reached
10. **✅ Récapitulatif** - Completed when status is 'submitted' or beyond

## Usage

### Basic Usage
```tsx
<ProgressHandler demandeId="demande-uuid" />
```

### With Custom Styling
```tsx
<ProgressHandler 
  demandeId="demande-uuid" 
  className="my-custom-class" 
/>
```

### With Detailed View
```tsx
<ProgressHandler 
  demandeId="demande-uuid" 
  showDetails={true} 
/>
```

## Database Dependencies

The component queries the following tables:
- `demandes` - Main demande data
- `secteur_activite` - Business sector information
- `document_creation` - Document creation data
- `sarl_associe_personne_physique` - SARL physical associates
- `sarl_associe_personne_morale` - SARL legal entity associates
- `sas_personne_physique_actionnaires` - SAS physical shareholders
- `sas_personne_morale_actionnaires` - SAS legal entity shareholders
- `sarlau_associe` - SARLAU associate
- `sasau_actionnaire` - SASAU shareholder
- `sarl_gerance` - SARL management
- `sas_gerance` - SAS management
- `sasau_gerance` - SASAU management
- `sarlau_gerance_associe` - SARLAU management
- `comp_elements` - Complementary elements

## Performance Considerations

- Uses `limit(1)` queries to minimize data transfer
- Only fetches `id` fields when checking for existence
- Implements loading states to provide user feedback
- Caches progress data in component state

## Error Handling

- Gracefully handles database connection errors
- Shows user-friendly error messages
- Falls back to loading state on errors
- Logs detailed errors to console for debugging

## Styling

The component uses Tailwind CSS classes and provides:
- Responsive design
- Smooth transitions
- Consistent color scheme (blue theme)
- Accessible color contrasts
- Loading animations 