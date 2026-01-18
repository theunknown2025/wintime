// Redaction Type Constants
export const REDACTION_TYPES = {
  EMAIL: 'Email',
  DOCUMENT: 'Document'
} as const;

export type RedactionType = typeof REDACTION_TYPES[keyof typeof REDACTION_TYPES];

// Creation Steps Constants
export const CREATION_STEPS = {
  DENOMINATION: 1,
  DOCUMENTS_JURIDIQUE: 2,
  ENREGISTREMENT_FISCALE: 3,
  IMMATRICULATION: 4,
  PUBLICATION_LEGALES: 5,
  FINALISATION: 6
} as const;

export type CreationStep = typeof CREATION_STEPS[keyof typeof CREATION_STEPS];

// Step Labels for Display
export const CREATION_STEP_LABELS: Record<number, string> = {
  [CREATION_STEPS.DENOMINATION]: 'Dénomination',
  [CREATION_STEPS.DOCUMENTS_JURIDIQUE]: 'Documents Juridique',
  [CREATION_STEPS.ENREGISTREMENT_FISCALE]: 'Enregistrement Fiscale',
  [CREATION_STEPS.IMMATRICULATION]: 'Immatriculation',
  [CREATION_STEPS.PUBLICATION_LEGALES]: 'Publication Légales',
  [CREATION_STEPS.FINALISATION]: 'Finalisation'
};

// Helper function to get step label by number
export const getCreationStepLabel = (step: number): string => {
  return CREATION_STEP_LABELS[step] || 'Unknown Step';
};

// Helper function to get all redaction types for dropdown
export const getRedactionTypeOptions = () => [
  { value: REDACTION_TYPES.EMAIL, label: 'Email' },
  { value: REDACTION_TYPES.DOCUMENT, label: 'Document' }
];

// Helper function to get all creation steps for dropdown
export const getCreationStepOptions = () => 
  Object.entries(CREATION_STEP_LABELS).map(([value, label]) => ({
    value: parseInt(value),
    label
  }));

// Validation functions
export const isValidRedactionType = (type: string): type is RedactionType => {
  return Object.values(REDACTION_TYPES).includes(type as RedactionType);
};

export const isValidCreationStep = (step: number): step is CreationStep => {
  return Object.values(CREATION_STEPS).includes(step as CreationStep);
}; 