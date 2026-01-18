import React, { useState, useEffect } from 'react';
import { supabase } from '../../../utils/supabaseClient';
import StatusSavingHandler, { DemandeProgress } from './StatusSavingHandler';

interface ProgressHandlerProps {
  demandeId: string;
  className?: string;
  showDetails?: boolean;
}

interface ProgressData {
  currentStep: number;
  totalSteps: number;
  completedSteps: number;
  percentage: number;
  stepDetails: DemandeProgress['steps'];
}

const ProgressHandler: React.FC<ProgressHandlerProps> = ({ demandeId, className = '', showDetails = false }) => {
  const [progressData, setProgressData] = useState<ProgressData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (demandeId) {
      fetchProgress(true); // Always force refresh to ensure accurate data
    }
  }, [demandeId]);

  const fetchProgress = async (forceRefresh: boolean = false) => {
    try {
      setLoading(true);
      setError(null);

      let progress = null;
      
      if (forceRefresh) {
        // Force refresh by re-initializing progress
        await StatusSavingHandler.refreshProgress(demandeId);
        progress = await StatusSavingHandler.getDemandeProgress(demandeId);
      } else {
        // Use StatusSavingHandler to get progress
        progress = await StatusSavingHandler.getDemandeProgress(demandeId);
      }
      
      if (!progress) {
        // Initialize progress if it doesn't exist
        await StatusSavingHandler.initializeProgress(demandeId);
        const newProgress = await StatusSavingHandler.getDemandeProgress(demandeId);
        if (newProgress) {
          setProgressData({
            currentStep: newProgress.completed_steps + 1,
            totalSteps: newProgress.total_steps,
            completedSteps: newProgress.completed_steps,
            percentage: newProgress.percentage,
            stepDetails: newProgress.steps
          });
        }
      } else {
        setProgressData({
          currentStep: progress.completed_steps + 1,
          totalSteps: progress.total_steps,
          completedSteps: progress.completed_steps,
          percentage: progress.percentage,
          stepDetails: progress.steps
        });
      }
    } catch (error) {
      console.error('Error fetching progress:', error);
      setError('Erreur lors du calcul de la progression');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className={`flex items-center space-x-3 ${className}`}>
        <div className="flex-1 bg-gray-200 rounded-full h-2">
          <div className="bg-gray-300 h-2 rounded-full animate-pulse" style={{ width: '30%' }} />
        </div>
        <div className="text-sm text-gray-500 min-w-[3rem] text-right">
          ...
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`text-red-500 text-sm ${className}`}>
        {error}
      </div>
    );
  }

  if (!progressData) {
    return (
      <div className={`text-gray-500 text-sm ${className}`}>
        Aucune donnée de progression
      </div>
    );
  }

  return (
    <div className={`${className}`}>
      <div className="flex items-center space-x-3">
        {/* Progress Bar */}
        <div className="flex-1 bg-gray-200 rounded-full h-2">
          <div
            className="bg-blue-600 h-2 rounded-full transition-all duration-300 ease-in-out"
            style={{ width: `${progressData.percentage}%` }}
          />
        </div>
        
        {/* Percentage */}
        <div className="text-sm font-medium text-gray-700 min-w-[3rem] text-right">
          {progressData.percentage}%
        </div>
        
        {/* Step indicator */}
        <div className="text-xs text-gray-500">
          {progressData.completedSteps}/{progressData.totalSteps} étapes
        </div>
      </div>

      {/* Detailed view */}
      {showDetails && (
        <div className="mt-3 space-y-2">
          <div className="text-xs font-medium text-gray-600 mb-2">
            Détail des étapes:
          </div>
          <div className="grid grid-cols-2 gap-2">
            {progressData.stepDetails.map((step, index) => (
              <div key={index} className="flex items-center space-x-2">
                <div className={`w-2 h-2 rounded-full ${
                  step.is_completed ? 'bg-green-500' : 'bg-gray-300'
                }`} />
                <span className="text-xs text-gray-600 capitalize">
                  {step.step_name.replace(/_/g, ' ')}
                </span>
                {step.is_completed && (
                  <span className="text-xs text-green-600">✓</span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default ProgressHandler; 