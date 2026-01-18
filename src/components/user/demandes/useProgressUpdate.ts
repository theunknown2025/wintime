import { useCallback } from 'react';
import StatusSavingHandler from './StatusSavingHandler';

interface UseProgressUpdateProps {
  demandeId: string;
  currentStep: string;
}

export const useProgressUpdate = ({ demandeId, currentStep }: UseProgressUpdateProps) => {
  const updateProgress = useCallback(async () => {
    try {
      const success = await StatusSavingHandler.updateStepProgress(
        demandeId,
        currentStep,
        true
      );

      if (success) {
        console.log(`Progress updated for step: ${currentStep}`);
        return true;
      } else {
        console.error(`Failed to update progress for step: ${currentStep}`);
        return false;
      }
    } catch (error) {
      console.error('Error updating progress:', error);
      return false;
    }
  }, [demandeId, currentStep]);

  const markMultipleStepsCompleted = useCallback(async (stepNames: string[]) => {
    try {
      const success = await StatusSavingHandler.markStepsCompleted(
        demandeId,
        stepNames
      );

      if (success) {
        console.log(`Progress updated for steps: ${stepNames.join(', ')}`);
        return true;
      } else {
        console.error(`Failed to update progress for steps: ${stepNames.join(', ')}`);
        return false;
      }
    } catch (error) {
      console.error('Error updating multiple steps progress:', error);
      return false;
    }
  }, [demandeId]);

  const resetProgress = useCallback(async () => {
    try {
      const success = await StatusSavingHandler.resetProgress(demandeId);
      
      if (success) {
        console.log('Progress reset successfully');
        return true;
      } else {
        console.error('Failed to reset progress');
        return false;
      }
    } catch (error) {
      console.error('Error resetting progress:', error);
      return false;
    }
  }, [demandeId]);

  return {
    updateProgress,
    markMultipleStepsCompleted,
    resetProgress
  };
};

export default useProgressUpdate; 