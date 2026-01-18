# Progress Tracking System

## Overview

This system provides comprehensive progress tracking for demandes (requests) through the company creation process. It automatically tracks step completion and provides real-time progress updates.

## Components

### 1. StatusSavingHandler
**File**: `StatusSavingHandler.tsx`

A utility class that manages progress tracking in the database.

#### Key Methods:
- `updateStepProgress(demandeId, stepName, isCompleted, dataSaved)`: Updates progress for a specific step
- `getDemandeProgress(demandeId)`: Retrieves progress for a demande
- `initializeProgress(demandeId)`: Initializes progress tracking for a new demande
- `markStepsCompleted(demandeId, stepNames, dataSaved)`: Marks multiple steps as completed
- `resetProgress(demandeId)`: Resets all progress for a demande

#### Usage:
```typescript
import StatusSavingHandler from './StatusSavingHandler';

// Update a single step
await StatusSavingHandler.updateStepProgress('demande-id', 'introduction', true);

// Get progress
const progress = await StatusSavingHandler.getDemandeProgress('demande-id');
```

### 2. ProgressHandler
**File**: `ProgressHandler.tsx`

A React component that displays progress with a visual progress bar and percentage.

#### Props:
- `demandeId`: The ID of the demande
- `className`: Optional CSS classes
- `showDetails`: Whether to show detailed step breakdown

#### Usage:
```typescript
import ProgressHandler from './ProgressHandler';

<ProgressHandler 
  demandeId="demande-id" 
  showDetails={true} 
/>
```

### 3. useProgressUpdate Hook
**File**: `useProgressUpdate.ts`

A custom React hook for updating progress in step components.

#### Usage:
```typescript
import useProgressUpdate from './useProgressUpdate';

const { updateProgress, markMultipleStepsCompleted, resetProgress } = useProgressUpdate({
  demandeId: 'demande-id',
  currentStep: 'introduction'
});

// Update current step
await updateProgress(formData);

// Mark multiple steps
await markMultipleStepsCompleted(['introduction', 'information_creation']);
```

### 4. StepProgressWrapper
**File**: `StepProgressWrapper.tsx`

A wrapper component that automatically handles progress updates for step components.

#### Usage:
```typescript
import StepProgressWrapper from './StepProgressWrapper';

<StepProgressWrapper 
  demandeId="demande-id" 
  currentStep="introduction"
  onSave={(data) => console.log('Saved:', data)}
>
  <StepOne {...stepProps} />
</StepProgressWrapper>
```

## Database Schema

### demande_progress Table
```sql
CREATE TABLE demande_progress (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    demande_id UUID NOT NULL REFERENCES demandes(id) ON DELETE CASCADE,
    
    -- Step columns (True = completed, False = not completed)
    introduction BOOLEAN DEFAULT FALSE,
    information_creation BOOLEAN DEFAULT FALSE,
    document_creation BOOLEAN DEFAULT FALSE,
    secteur_activite BOOLEAN DEFAULT FALSE,
    actionnaires BOOLEAN DEFAULT FALSE,
    gerance BOOLEAN DEFAULT FALSE,
    enregistrement_fiscale BOOLEAN DEFAULT FALSE,
    immatriculation BOOLEAN DEFAULT FALSE,
    publications_legales BOOLEAN DEFAULT FALSE,
    recapitulatif BOOLEAN DEFAULT FALSE,
    
    -- Auto-calculated fields
    total_steps INTEGER DEFAULT 10,
    completed_steps INTEGER DEFAULT 0,
    progress_percentage INTEGER DEFAULT 0,
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    UNIQUE(demande_id)
);
```

## Step Names

The system tracks these steps:
1. `introduction` - Introduction step
2. `information_creation` - Company information
3. `document_creation` - Document creation
4. `secteur_activite` - Business sector
5. `actionnaires` - Shareholders/Partners
6. `gerance` - Management
7. `enregistrement_fiscale` - Tax registration
8. `immatriculation` - Registration
9. `publications_legales` - Legal publications
10. `recapitulatif` - Summary

## Integration Examples

### Example 1: Basic Step Component Integration

```typescript
import React from 'react';
import useProgressUpdate from './useProgressUpdate';

const StepOne: React.FC<StepOneProps> = ({ demandeId, ...props }) => {
  const { updateProgress } = useProgressUpdate({
    demandeId,
    currentStep: 'introduction'
  });

  const handleSave = async (formData: any) => {
    try {
      // Save to database
      await saveToDatabase(formData);
      
      // Update progress
      await updateProgress(formData);
      
      // Show success message
      setSaveSuccess(true);
    } catch (error) {
      console.error('Error saving:', error);
    }
  };

  return (
    <div>
      {/* Your step form */}
      <button onClick={() => handleSave(formData)}>
        Enregistrer
      </button>
    </div>
  );
};
```

### Example 2: Using StepProgressWrapper

```typescript
import StepProgressWrapper from './StepProgressWrapper';

const NouvelleDemande: React.FC = () => {
  return (
    <div>
      <StepProgressWrapper 
        demandeId={currentDemandeId} 
        currentStep="introduction"
      >
        <StepOne {...stepProps} />
      </StepProgressWrapper>
    </div>
  );
};
```

### Example 3: Multiple Steps Completion

```typescript
const { markMultipleStepsCompleted } = useProgressUpdate({
  demandeId,
  currentStep: 'information_creation'
});

const handleCompleteMultipleSteps = async () => {
  await markMultipleStepsCompleted([
    'introduction',
    'information_creation',
    'document_creation'
  ], formData);
};
```

## Progress Display

The progress is automatically displayed in:
1. **ListeDemandes.tsx** - Shows progress for each demande in the list
2. **Modal details** - Shows detailed progress when viewing a demande

## Features

- ✅ Real-time progress tracking
- ✅ Visual progress bar with percentage
- ✅ Detailed step breakdown
- ✅ Automatic progress initialization
- ✅ Multiple step completion support
- ✅ Progress reset functionality
- ✅ Database persistence
- ✅ Error handling
- ✅ Loading states

## Best Practices

1. **Always initialize progress** when creating a new demande
2. **Update progress immediately** when "Enregistrer" is clicked
3. **Use the wrapper component** for automatic progress handling
4. **Handle errors gracefully** in progress updates
5. **Provide user feedback** when progress is updated

## Troubleshooting

### Progress not updating?
- Check if `demandeId` is correct
- Verify the step name matches the predefined list
- Check database connection
- Look for console errors

### Progress bar not showing?
- Ensure `ProgressHandler` is imported and used
- Check if `demandeId` is provided
- Verify the component is mounted

### Database errors?
- Check if `demande_progress` table exists
- Verify foreign key constraints
- Check user permissions 