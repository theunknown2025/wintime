import { useCallback } from 'react';
import StatusSavingHandler from '../StatusSavingHandler';
import { getProgressStepName, getCompletedStepsUpTo } from './StepProgressMapper';

interface UseNouvelleDemandeProgressProps {
  demandeId: string | null;
  currentStep: number;
}

export const useNouvelleDemandeProgress = ({ demandeId, currentStep }: UseNouvelleDemandeProgressProps) => {
  const updateProgress = useCallback(async () => {
    if (!demandeId) {
      console.warn('No demande ID available for progress update');
      return false;
    }

    try {
      const stepName = getProgressStepName(currentStep);
      console.log(`Updating progress for demande ${demandeId}, step ${currentStep} (${stepName})`);
      
      const success = await StatusSavingHandler.updateStepProgress(
        demandeId,
        stepName,
        true
      );

      if (success) {
        console.log(`✅ Progress updated successfully for step ${currentStep} (${stepName})`);
        return true;
      } else {
        console.error(`❌ Failed to update progress for step ${currentStep}`);
        return false;
      }
    } catch (error) {
      console.error('Error updating progress:', error);
      return false;
    }
  }, [demandeId, currentStep]);

  const updateProgressUpTo = useCallback(async (stepIndex: number) => {
    if (!demandeId) {
      console.warn('No demande ID available for progress update');
      return false;
    }

    try {
      const completedSteps = getCompletedStepsUpTo(stepIndex);
      const success = await StatusSavingHandler.markStepsCompleted(
        demandeId,
        completedSteps
      );

      if (success) {
        console.log(`Progress updated up to step ${stepIndex}`);
        return true;
      } else {
        console.error(`Failed to update progress up to step ${stepIndex}`);
        return false;
      }
    } catch (error) {
      console.error('Error updating progress:', error);
      return false;
    }
  }, [demandeId]);

  return {
    updateProgress,
    updateProgressUpTo
  };
}; 