import React from 'react';
import useProgressUpdate from './useProgressUpdate';

interface StepProgressWrapperProps {
  demandeId: string;
  currentStep: string;
  children: React.ReactNode;
  onSave?: (data?: any) => void;
}

/**
 * Wrapper component that automatically handles progress updates
 * Use this to wrap your step components
 */
const StepProgressWrapper: React.FC<StepProgressWrapperProps> = ({
  demandeId,
  currentStep,
  children,
  onSave
}) => {
  const { updateProgress } = useProgressUpdate({ demandeId, currentStep });

  const handleSaveWithProgress = async (data?: any) => {
    // Update progress when save is called
    await updateProgress(data);
    
    // Call the original onSave if provided
    if (onSave) {
      onSave(data);
    }
  };

  // Clone children and pass the enhanced save function
  const enhancedChildren = React.Children.map(children, (child) => {
    if (React.isValidElement(child)) {
      return React.cloneElement(child, {
        onSave: handleSaveWithProgress,
        // Pass through all other props
        ...child.props
      });
    }
    return child;
  });

  return <>{enhancedChildren}</>;
};

export default StepProgressWrapper; 