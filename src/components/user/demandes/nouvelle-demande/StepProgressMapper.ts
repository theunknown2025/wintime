// Mapping between step indices and progress step names
export const STEP_TO_PROGRESS_MAP: { [key: number]: string } = {
  0: 'presentation',           // 🔍 Présentation
  1: 'forme_juridique',        // 🏛 Forme juridique
  2: 'information_creation',   // 📍 Informations sur la création
  3: 'secteur_activite',       // 🎯 Secteur d'Activité
  4: 'document_creation',      // 📄 Documents nécessaires
  5: 'actionnaires',           // 👥 Actionnaires / Associés
  6: 'gerance',                // 👤 Gérance
  7: 'elements_complementaires', // 📝 Éléments complémentaires
  8: 'paiement',               // 💳 Paiement
  9: 'recapitulatif'           // ✅ Récapitulatif
};

// Get the progress step name for a given step index
export const getProgressStepName = (stepIndex: number): string => {
  return STEP_TO_PROGRESS_MAP[stepIndex] || 'presentation';
};

// Get all steps that should be marked as completed up to a given step
export const getCompletedStepsUpTo = (stepIndex: number): string[] => {
  const completedSteps: string[] = [];
  
  for (let i = 0; i <= stepIndex; i++) {
    const stepName = STEP_TO_PROGRESS_MAP[i];
    if (stepName && !completedSteps.includes(stepName)) {
      completedSteps.push(stepName);
    }
  }
  
  return completedSteps;
};

// Check if a step should update progress
export const shouldUpdateProgress = (stepIndex: number): boolean => {
  const stepName = STEP_TO_PROGRESS_MAP[stepIndex];
  return stepName !== undefined;
}; 