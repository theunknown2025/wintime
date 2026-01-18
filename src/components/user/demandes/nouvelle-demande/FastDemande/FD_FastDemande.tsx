import React, { useState, useEffect, useRef } from 'react';
import { User } from '../../../../../utils/userService';
import { createNewDemande, getDemandeById, DemandeStep1 } from '../../../../../services/demandeService';
import FD_ProgressBar from './FD_ProgressBar';
import FD_StepOne from './FD_StepOne';
import FD_StepTwo from './FD_StepTwo';
import FD_StepThree from './FD_StepThree';
import FD_StepFour from './FD_StepFour';
import FD_StepFive from './FD_StepFive';
import FD_StepSix from './FD_StepSix';
import { toast } from 'sonner';

interface FD_FastDemandeProps {
  user: User;
  onBackToList?: () => void;
  demandeId?: string | null;
  onComplete?: () => void;
}

const FD_FastDemande: React.FC<FD_FastDemandeProps> = ({
  user,
  onBackToList,
  demandeId: initialDemandeId,
  onComplete
}) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [demandeId, setDemandeId] = useState<string | null>(initialDemandeId || null);
  const [formData, setFormData] = useState({
    formeJuridique: '',
    structure: 'seul',
    city: '',
    secteur: '',
    autreSecteur: '',
    description: '',
    documents: {} as { [key: string]: File | null },
    paymentMethod: undefined as 'card' | 'transfer' | undefined,
    paymentStatus: undefined as string | undefined
  });
  const [loading, setLoading] = useState(true);
  const [initialized, setInitialized] = useState(false);
  const initializationRef = useRef(false); // Use ref to prevent duplicate calls even in Strict Mode

  const steps = [
    { title: 'Forme Juridique', description: 'Sélection de la forme juridique' },
    { title: 'Informations', description: 'Informations de création' },
    { title: 'Secteur', description: 'Secteur d\'activité' },
    { title: 'Documents', description: 'Documents de création' },
    { title: 'Paiement', description: 'Paiement' },
    { title: 'Soumission', description: 'Soumission' }
  ];

  // Initialize demande - run when user.id or initialDemandeId changes
  useEffect(() => {
    // Create a stable key to track if we've initialized for this specific demandeId
    const currentDemandeIdKey = initialDemandeId || demandeId;
    
    // Reset initialization if demandeId changes (for edit/continue scenarios)
    if (currentDemandeIdKey && currentDemandeIdKey !== demandeId) {
      console.log('🟡 [FD_FastDemande] demandeId changed, resetting initialization');
      initializationRef.current = false;
      setInitialized(false);
      // Update demandeId state immediately
      setDemandeId(currentDemandeIdKey);
    }

    // Prevent multiple initializations using ref (works even in React Strict Mode)
    if (initializationRef.current) {
      console.log('🟡 [FD_FastDemande] Initialization already in progress, skipping');
      return;
    }

    const initializeDemande = async () => {
      // Mark as in progress immediately
      initializationRef.current = true;
      
      try {
        setLoading(true);
        setInitialized(true);
        
        // Always prefer initialDemandeId prop (from URL) over state
        // This ensures we use the most up-to-date value
        const targetDemandeId = initialDemandeId || demandeId;
        
        if (!targetDemandeId) {
          // Create new demande (fast type) only if no ID is provided at all
          console.log('🟡 [FD_FastDemande] No demandeId - Creating new fast demande');
          const { demande, error } = await createNewDemande(user.id, 'fast');
          
          if (error || !demande) {
            initializationRef.current = false; // Reset on error to allow retry
            setInitialized(false);
            throw new Error(error?.message || 'Erreur lors de la création de la demande');
          }
          
          console.log('✅ [FD_FastDemande] Created new demande:', demande.id);
          setDemandeId(demande.id);
        } else {
          // Load existing demande (for edit or continue)
          console.log('🟡 [FD_FastDemande] Loading existing demande:', targetDemandeId);
          const { demande, error } = await getDemandeById(targetDemandeId);
          
          if (error || !demande) {
            console.error('Error loading demande:', error);
            initializationRef.current = false; // Reset on error
            setInitialized(false);
            toast.error('Impossible de charger la demande');
            setLoading(false);
            return;
          } else {
            console.log('✅ [FD_FastDemande] Loaded existing demande:', demande.id, 'Status:', demande.status);
            // Always update demandeId state to match loaded demande
            setDemandeId(demande.id);
            // Populate form data from existing demande
            setFormData(prev => ({
              ...prev,
              formeJuridique: demande.forme_juridique || '',
              city: demande.city || ''
            }));
          }
        }
      } catch (error) {
        console.error('Error initializing demande:', error);
        toast.error('Erreur lors de l\'initialisation de la demande');
        initializationRef.current = false; // Allow retry on error
        setInitialized(false);
      } finally {
        setLoading(false);
      }
    };

    if (user.id) {
      initializeDemande();
    } else {
      initializationRef.current = false;
    }
  }, [user.id, initialDemandeId]); // Only depend on initialDemandeId, not demandeId state to avoid loops

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handlePrevious = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleSave = () => {
    // Auto-save is handled in individual step components
  };

  const handleCancel = () => {
    if (window.confirm('Êtes-vous sûr de vouloir annuler cette demande ?')) {
      onBackToList?.();
    }
  };

  const handleComplete = () => {
    toast.success('Demande rapide soumise avec succès !');
    onComplete?.();
    onBackToList?.();
  };

  const renderStep = () => {
    if (!demandeId) {
      return (
        <div className="flex justify-center items-center p-8">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
        </div>
      );
    }

    switch (currentStep) {
      case 0:
        return (
          <FD_StepOne
            formData={formData}
            setFormData={setFormData}
            onNext={handleNext}
            onPrevious={currentStep > 0 ? handlePrevious : undefined}
            onSave={handleSave}
            onCancel={handleCancel}
            user={user}
            demandeId={demandeId}
          />
        );
      case 1:
        return (
          <FD_StepTwo
            formData={formData}
            setFormData={setFormData}
            onNext={handleNext}
            onPrevious={handlePrevious}
            onSave={handleSave}
            onCancel={handleCancel}
            user={user}
            demandeId={demandeId}
          />
        );
      case 2:
        return (
          <FD_StepThree
            onNext={handleNext}
            onPrevious={handlePrevious}
            onSave={handleSave}
            onComplete={handleComplete}
            onCancel={handleCancel}
            user={user}
            demandeId={demandeId}
          />
        );
      case 3:
        return (
          <FD_StepFour
            formData={formData}
            setFormData={setFormData}
            onNext={handleNext}
            onPrevious={handlePrevious}
            onSave={handleSave}
            onCancel={handleCancel}
            user={user}
            demandeId={demandeId}
          />
        );
      case 4:
        return (
          <FD_StepFive
            formData={formData}
            setFormData={setFormData}
            onNext={handleNext}
            onPrevious={handlePrevious}
            onSave={handleSave}
            onCancel={handleCancel}
            user={user}
            demandeId={demandeId}
            formeJuridique={formData.formeJuridique}
            city={formData.city}
          />
        );
      case 5:
        return (
          <FD_StepSix
            formData={formData}
            onPrevious={handlePrevious}
            onCancel={handleCancel}
            user={user}
            demandeId={demandeId}
            onComplete={handleComplete}
          />
        );
      default:
        return null;
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center p-8">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Demande Rapide</h1>
            <p className="text-sm text-gray-500 mt-1">Processus simplifié - 5 minutes</p>
          </div>
          {onBackToList && (
            <button
              onClick={onBackToList}
              className="inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
            >
              Retour à la liste
            </button>
          )}
        </div>
      </div>

      <FD_ProgressBar steps={steps} currentStep={currentStep} />
      
      <div className="mt-8">
        {renderStep()}
      </div>
    </div>
  );
};

export default FD_FastDemande;

