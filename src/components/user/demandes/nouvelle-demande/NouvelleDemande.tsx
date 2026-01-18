import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import DemandeHeader from './DemandeHeader';
import ProgressBar from './ProgressBar';
import StepZero from './steps/StepZero';
import StepOne from './steps/StepOne';
import StepTwo from './steps/StepTwo';
import StepThree from './steps/StepThree';
import SecteurActivite from './steps/SecteurActivite';
import SasStepFive from './steps/sas_step_five';
import SarlStepFive from './steps/sarl_step_five';
import SasauStepFive from './steps/sasau_step_five';
import SarlauStepFive from './steps/sarlau_step_five';
import SarlStepSix from './steps/sarl_step_six';
import SasStepSix from './steps/sas_step_six';
import SasauStepSix from './steps/sasau_step_six';
import SarlauStepSix from './steps/sarlau_step_six';
import Step_seven from './steps/Step_seven';
import Step_eight from './steps/Step_eight';
import Recap from './steps/Recap';
import { User } from '../../../../utils/userService';
import { getUserDemandes, updateDemandeStatus, DemandeStep1, saveStep1 } from '../../../../services/demandeService';
import { getDemandeById } from '../../../../services/demandeService';
import { supabase } from '../../../../utils/supabaseClient';
import { useNouvelleDemandeProgress } from './useNouvelleDemandeProgress';
import { deleteSecteurActivite } from '../../../../services/secteurActiviteService';
import { deleteSarlauAssocie } from '../../../../services/sarlauService';
import { deleteSasauActionnaire } from '../../../../services/sasauService';
import { deleteSarlGerance } from '../../../../services/sarlGeranceService';
import { deleteSasGerance } from '../../../../services/sasGeranceService';
import { useDemandeContext } from '../../../../contexts/DemandeContext';

// Define an interface for the form data
export interface DemandeFormData {
  formeJuridique: string;
  structure: string;
  city: string;
  timeframe: string;
  meetingDate?: Date;
  // Step Three data
  hasCertificate?: boolean;
  certificateFile?: File;
  companyNames: string[];
  locationType?: 'domiciliation' | 'bail';
  domiciliationTrustUs?: boolean;
  domiciliationFile?: File;
  bailAssistance?: boolean;
  bailFile?: File;
  // Step Five data - for tracking gérant status
  isGerant?: boolean;
  // Step Seven data
  complementaryElements?: Array<{
    id: string;
    name: string;
    description: string;
    file?: File;
    filePath?: string;
  }>;
  accountingService?: boolean;
  // Step Eight data - Payment
  paymentMethod?: string;
  paymentAmount?: number;
  paymentStatus?: string;
}

interface NouvelleDemandeProp {
  user: User;
  onBackToList?: () => void;
  newDemandeId?: string | null;
  onDemandeChange?: (demande: DemandeStep1 | null) => void;
  allowAnyUser?: boolean; // If true, allows editing/continuing any demande (for assistants)
}

const NouvelleDemande: React.FC<NouvelleDemandeProp> = ({ user, onBackToList, newDemandeId, onDemandeChange, allowAnyUser = false }) => {
  const location = useLocation();
  
  // Use context for demande management
  const { demandeId: contextDemandeId, demandeData, loading: contextLoading, error: contextError } = useDemandeContext();
  
  // Use context demandeId as the source of truth
  const currentDemandeId = contextDemandeId;
  
  const [currentStep, setCurrentStep] = useState(0);
  const [formData, setFormData] = useState<DemandeFormData>({
    formeJuridique: '',
    structure: '',
    city: '',
    timeframe: '',
    // Step Three data
    companyNames: ['', '', '']
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Populate formData from context demandeData and set appropriate step
  useEffect(() => {
    if (demandeData) {
      console.log('🔄 [NouvelleDemande] Populating formData from context:', demandeData);
      
      // Populate form data
      setFormData(prev => ({
        ...prev,
        formeJuridique: demandeData.forme_juridique || prev.formeJuridique,
        structure: demandeData.structure || prev.structure,
        city: demandeData.city || prev.city,
        timeframe: demandeData.timeframe || prev.timeframe
      }));

      // Determine which step to start from
      const params = new URLSearchParams(location.search);
      const isEditing = params.get('edit');
      const isContinuing = params.get('continue');

      if (isEditing || isContinuing) {
        // When editing or continuing, start at Step 1 (forme juridique)
        console.log('🔄 [NouvelleDemande] Starting at Step 1 (forme juridique)');
        setCurrentStep(1);
      } else if (demandeData.forme_juridique) {
        // If demande has data, determine step based on progress
        let resumeStep = 1;
        
        if (demandeData.city) {
          resumeStep = 2;
          
          if (demandeData.step) {
            const stepNumber = parseInt(demandeData.step);
            if (!isNaN(stepNumber) && stepNumber > 0) {
              resumeStep = stepNumber - 1; // Convert to 0-based index
            }
          }
        }
        
        setCurrentStep(resumeStep);
      }
      
      setLoading(false);
    }
  }, [demandeData, location.search]);

  // Track currentDemandeId changes
  useEffect(() => {
    console.log('🔄 [NouvelleDemande] currentDemandeId from context:', currentDemandeId);
    console.log('🔄 [NouvelleDemande] demandeData from context:', demandeData);
    console.log('🔄 [NouvelleDemande] Current step:', currentStep);
  }, [currentDemandeId, demandeData]);

  // Progress tracking hook
  const { updateProgress, updateProgressUpTo } = useNouvelleDemandeProgress({
    demandeId: currentDemandeId,
    currentStep
  });

  // Function to reset form to initial state
  const resetFormData = () => {
    const resetData: DemandeFormData = {
      formeJuridique: '',
      structure: '',
      city: '',
      timeframe: '',
      companyNames: ['', '', '']
    };
    setFormData(resetData);
    setCurrentStep(0);
    setCurrentDemandeId(null);
    
    // Notify parent component that demande is cleared
    if (onDemandeChange) {
      onDemandeChange(null);
    }
  };

  // DISABLED: Context now handles demande loading
  // This useEffect is no longer needed as DemandeContext manages everything
  /*
  useEffect(() => {
    // Get URL parameters
    const params = new URLSearchParams(location.search);
    const continueDemandeId = params.get('continue');
    const editDemandeId = params.get('edit');
    
    // If we have a newDemandeId, this is a fresh demande - start at step 0
    if (newDemandeId && !continueDemandeId && !editDemandeId) {
      setCurrentDemandeId(newDemandeId);
      resetFormData();
      setLoading(false);
      return;
    }

    // Load specific demande if ID is provided in URL
    const loadExistingDemande = async () => {
      try {
        setLoading(true);
        // Make sure user.id is defined before proceeding
        if (!user.id) {
          setError('Impossible de charger vos demandes: ID utilisateur non défini.');
          setLoading(false);
          return;
        }

        let draftDemande: DemandeStep1 | null = null;

        // Priority 1: If a specific demande ID is provided in the URL (edit or continue), load that one
        if (editDemandeId) {
          // When editing, always load the specific demande ID from the URL
          const { demande, error: fetchError } = await getDemandeById(editDemandeId);
          
          if (fetchError) {
            console.error('Error loading specific demande for editing:', fetchError);
            setError('Impossible de charger la demande spécifiée.');
            return;
          }

          // Verify that this demande belongs to the current user (unless allowAnyUser is true for assistants)
          if (demande && (allowAnyUser || demande.user_id === user.id)) {
            draftDemande = demande;
            // Set the currentDemandeId immediately to prevent it from being overridden
            if (demande.id) {
              setCurrentDemandeId(demande.id);
              console.log('✅ Set currentDemandeId for editing:', demande.id, 'Status:', demande.status);
            }
            console.log('Loaded demande for editing:', editDemandeId, 'Status:', demande.status);
          } else {
            setError('Cette demande ne vous appartient pas.');
            return;
          }
        } else if (continueDemandeId) {
          // When continuing, load the specific demande ID from the URL
          const { demande, error: fetchError } = await getDemandeById(continueDemandeId);
          
          if (fetchError) {
            console.error('Error loading specific demande for continuing:', fetchError);
            setError('Impossible de charger la demande spécifiée.');
            return;
          }

          // Verify that this demande belongs to the current user (unless allowAnyUser is true for assistants)
          if (demande && (allowAnyUser || demande.user_id === user.id)) {
            draftDemande = demande;
            // Set the currentDemandeId immediately to prevent it from being overridden
            if (demande.id) {
              setCurrentDemandeId(demande.id);
              console.log('✅ Set currentDemandeId for continuing:', demande.id, 'Status:', demande.status);
            }
            console.log('Loaded demande for continuing:', continueDemandeId, 'Status:', demande.status);
          } else {
            setError('Cette demande ne vous appartient pas.');
            return;
          }
        } else {
          // For truly new demandes, don't load any existing draft
          // Only load existing drafts if we're not explicitly creating a new one
          if (!newDemandeId) {
            const { demandes, error } = await getUserDemandes(user.id);
            
            if (error) {
              console.error('Error loading existing demandes:', error);
              setError('Impossible de charger vos demandes existantes.');
              return;
            }

             // Find the most recent draft demande
             draftDemande = demandes.find((d: DemandeStep1) => d.status === 'draft') || null;
           }
        }
        
        if (draftDemande) {
          // Set the current demande ID for later use
          if (draftDemande.id) {
            setCurrentDemandeId(draftDemande.id);
          }
          
          // Populate the form with existing data
          const initialFormData: DemandeFormData = {
            formeJuridique: draftDemande.forme_juridique || '',
            structure: draftDemande.structure || '',
            city: draftDemande.city || '',
            timeframe: draftDemande.timeframe || '',
            companyNames: ['', '', '']
          };
          
          if (draftDemande.meeting_date) {
            initialFormData.meetingDate = new Date(draftDemande.meeting_date as any);
          }
          
          setFormData(initialFormData);

          // Determine which step to resume from based on the saved data
          let resumeStep = 0;
          
          // When editing, start at step 1 (StepOne) with the forme juridique already selected
          // When continuing, resume from the last saved step
          if (editDemandeId) {
            // For editing, always start at step 1 (StepOne) to show the forme juridique selection
            resumeStep = 1;
          } else {
            // For continuing, determine step based on saved data
            // If we have forme juridique, we're at least past step 1
            if (draftDemande.forme_juridique) {
              resumeStep = 1;
              
              // If we have city, we're at least past step 2 (timeframe is not saved)
              if (draftDemande.city) {
                resumeStep = 2;
                
                // Check for further progress by looking at the step field
                if (draftDemande.step) {
                  const stepNumber = parseInt(draftDemande.step);
                  if (!isNaN(stepNumber) && stepNumber > 0) {
                    resumeStep = stepNumber - 1; // Convert to 0-based index
                  }
                }
              }
            }
          }
          
          setCurrentStep(resumeStep);

          // If there's a draft, try to load Step Three data from the document_creation table
          if (draftDemande.id) {
            try {
              const { data: docData, error: docError } = await supabase
                .from('document_creation')
                .select('*')
                .eq('demande_id', draftDemande.id)
                .single();
              
              if (!docError && docData) {
                // Update formData with document creation data
                setFormData(prevData => ({
                  ...prevData,
                  hasCertificate: docData.has_certificate,
                  companyNames: docData.company_names || ['', '', ''],
                  locationType: docData.location_type,
                  domiciliationTrustUs: docData.domiciliation_trust_us,
                  bailAssistance: docData.bail_assistance
                }));
              }
            } catch (docErr) {
              console.error('Error loading document data:', docErr);
              // Continue anyway, as this is optional data
            }
          }

          // Notify parent component about the loaded demande
          if (onDemandeChange) {
            onDemandeChange(draftDemande);
          }
        } else if (!continueDemandeId && !editDemandeId) {
          // No existing demande found and no specific ID requested - start fresh
          resetFormData();
        }
      } catch (err) {
        console.error('Error in loadExistingDemande:', err);
        setError('Une erreur s\'est produite lors du chargement de vos données.');
      } finally {
        setLoading(false);
      }
    };

    if (user && user.id) {
      loadExistingDemande();
    } else {
      setLoading(false);
    }
  }, [user, newDemandeId, location]);
  */

  // Define all possible steps
  const allSteps = [
    { 
      title: '🔍 Présentation', 
      description: 'Comprendre le processus',
      longDescription: 'Découvrez en toute clarté les différentes étapes pour créer votre entreprise.'
    },
    { 
      title: '🏛 Forme juridique', 
      description: 'Choisir votre structure',
      longDescription: 'Déterminez la forme juridique la mieux adaptée à votre activité'
    },
    { 
      title: '📍 Informations sur la création', 
      description: 'Ville et secteur d\'activité',
      longDescription: 'Indiquez où vous souhaitez implanter votre entreprise et précisez le domaine dans lequel votre entreprise exercera.'
    },
    { 
      title: '🎯 Secteur d\'Activité', 
      description: 'Définir votre activité',
      longDescription: 'Précisez le secteur d\'activité principal dans lequel votre entreprise opérera et développez vos services ou produits.'
    },
    { 
      title: '📄 Documents nécessaires', 
      description: 'Certificat négatif et domiciliation',
      longDescription: 'Fournissez les documents ou renseignez les champs.'
    },
    { 
      title: '👥 Actionnaires / Associés', 
      description: 'Définir les membres',
      longDescription: 'Renseignez les informations concernant les associés de l\'entreprise.'
    },
    { 
      title: '👤 Gérance', 
      description: 'Gérants non associés',
      longDescription: 'Ajoutez les personnes qui occuperont un rôle de gestion sans être associées si besoin.'
    },
    { 
      title: '📝 Éléments complémentaires', 
      description: 'Informations additionnelles',
      longDescription: 'Ajoutez toute information utile à la création du dossier juridique.'
    },
    { 
      title: '💳 Paiement', 
      description: 'Finaliser votre commande',
      longDescription: 'Validez et réglez votre commande pour lancer officiellement la procédure.'
    },
    { 
      title: '✅ Récapitulatif', 
      description: 'Vérification finale',
      longDescription: 'Avant soumission, vérifiez que toutes les informations saisies sont correctes.'
    }
  ];

  // Get visible steps based on form type
  const getVisibleSteps = () => {
    const isSarl = formData.formeJuridique.toUpperCase() === 'SARL';
    const isSas = formData.formeJuridique.toUpperCase() === 'SAS';
    const isSasau = formData.formeJuridique.toUpperCase() === 'SAS' && formData.structure === 'seul';
    
    // Include Gérance step for SARL, SAS (multiple), and SASAU (single) forms
    return allSteps.filter((step, index) => {
      // Only skip the Gérance step (index 6) for forms that are neither SARL, SAS, nor SASAU
      return !(index === 6 && !isSarl && !isSas && !isSasau);
    });
  };

  // Get the current visible steps
  const steps = getVisibleSteps();

  // Calculate real step index (for cases where steps are filtered out)
  const getRealStepIndex = (visibleIndex: number) => {
    // If we're past the Actionnaires/Associés step and not a SARL, SAS, or SASAU form
    const isSarl = formData.formeJuridique.toUpperCase() === 'SARL';
    const isSas = formData.formeJuridique.toUpperCase() === 'SAS';
    const isSasau = formData.formeJuridique.toUpperCase() === 'SAS' && formData.structure === 'seul';
    
    if (visibleIndex >= 6 && !isSarl && !isSas && !isSasau) {
      // Add 1 to account for the skipped Gérance step
      return visibleIndex + 1;
    }
    return visibleIndex;
  };

  const handleNext = () => {
    setCurrentStep((prev) => Math.min(prev + 1, steps.length - 1));
  };

  const handlePrevious = () => {
    setCurrentStep((prev) => Math.max(prev - 1, 0));
  };

  const handleEditStep = (step: number) => {
    setCurrentStep(step);
  };

  /**
   * Comprehensive delete function that removes all related data for a demande
   */
  const deleteDemandeCompletely = async (demandeId: string): Promise<{ success: boolean; error?: string }> => {
    try {
      // First, get the demande details to know what type of data to delete
      const { demande, error: fetchError } = await getDemandeById(demandeId);
      
      if (fetchError || !demande) {
        throw new Error('Impossible de récupérer les détails de la demande');
      }

      const formeJuridique = demande.forme_juridique?.toLowerCase();
      const structure = demande.structure?.toLowerCase();

      // Delete secteur d'activité data
      try {
        await deleteSecteurActivite(demandeId);
      } catch (error) {
        console.warn('No secteur activite data to delete or error deleting:', error);
      }

      // Delete step-specific data based on forme juridique and structure
      if (formeJuridique === 'sarl' && structure === 'seul') {
        // SARLAU - Delete associé unique data
        try {
          await deleteSarlauAssocie(demandeId);
        } catch (error) {
          console.warn('No SARLAU data to delete or error deleting:', error);
        }
      } else if (formeJuridique === 'sas' && structure === 'seul') {
        // SASAU - Delete actionnaire unique data
        try {
          await deleteSasauActionnaire(demandeId);
        } catch (error) {
          console.warn('No SASAU data to delete or error deleting:', error);
        }
      }

      // Delete gérance data for SARL and SAS forms
      if (formeJuridique === 'sarl') {
        try {
          await deleteSarlGerance(demandeId);
        } catch (error) {
          console.warn('No SARL gérance data to delete or error deleting:', error);
        }
      } else if (formeJuridique === 'sas') {
        try {
          await deleteSasGerance(demandeId);
        } catch (error) {
          console.warn('No SAS gérance data to delete or error deleting:', error);
        }
      }

      // Delete document creation data
      try {
        const { error: docError } = await supabase
          .from('document_creation')
          .delete()
          .eq('demande_id', demandeId);
        
        if (docError) {
          console.warn('Error deleting document creation data:', docError);
        }
      } catch (error) {
        console.warn('No document creation data to delete or error deleting:', error);
      }

      // Delete complementary elements
      try {
        const { error: compError } = await supabase
          .from('comp_elements')
          .delete()
          .eq('demande_id', demandeId);
        
        if (compError) {
          console.warn('Error deleting complementary elements:', compError);
        }
      } catch (error) {
        console.warn('No complementary elements to delete or error deleting:', error);
      }

      // Delete accounting services preference
      try {
        const { error: accError } = await supabase
          .from('accounting_services')
          .delete()
          .eq('demande_id', demandeId);
        
        if (accError) {
          console.warn('Error deleting accounting services:', accError);
        }
      } catch (error) {
        console.warn('No accounting services to delete or error deleting:', error);
      }

      // Delete SARL associés data (for multiple associés)
      if (formeJuridique === 'sarl' && structure === 'plusieurs') {
        try {
          // Delete personnes physiques
          const { error: ppError } = await supabase
            .from('sarl_associe_personne_physique')
            .delete()
            .eq('demande_id', demandeId);
          
          if (ppError) {
            console.warn('Error deleting SARL personnes physiques:', ppError);
          }

          // Delete personnes morales
          const { error: pmError } = await supabase
            .from('sarl_associe_personne_morale')
            .delete()
            .eq('demande_id', demandeId);
          
          if (pmError) {
            console.warn('Error deleting SARL personnes morales:', pmError);
          }
        } catch (error) {
          console.warn('No SARL associés data to delete or error deleting:', error);
        }
      }

      // Delete SAS actionnaires data (for multiple actionnaires)
      if (formeJuridique === 'sas' && structure === 'plusieurs') {
        try {
          // Delete personnes physiques
          const { error: ppError } = await supabase
            .from('sas_personne_physique')
            .delete()
            .eq('demande_id', demandeId);
          
          if (ppError) {
            console.warn('Error deleting SAS personnes physiques:', ppError);
          }

          // Delete personnes morales
          const { error: pmError } = await supabase
            .from('sas_personne_morale')
            .delete()
            .eq('demande_id', demandeId);
          
          if (pmError) {
            console.warn('Error deleting SAS personnes morales:', pmError);
          }
        } catch (error) {
          console.warn('No SAS actionnaires data to delete or error deleting:', error);
        }
      }

      // Finally, delete the main demande record
      const { error: mainError } = await supabase
        .from('demandes')
        .delete()
        .eq('id', demandeId);

      if (mainError) {
        throw new Error(`Erreur lors de la suppression de la demande principale: ${mainError.message}`);
      }

      return { success: true };
    } catch (error) {
      console.error('Error during comprehensive delete:', error);
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Erreur inconnue lors de la suppression'
      };
    }
  };

  const handleCancel = async () => {
    if (!window.confirm('Êtes-vous sûr de vouloir annuler cette demande ? Toutes les données seront perdues.')) {
      return;
    }

    // If there's a demande ID, delete it completely
    if (currentDemandeId) {
      try {
        const { success, error: deleteError } = await deleteDemandeCompletely(currentDemandeId);
        
        if (!success) {
          alert(deleteError || 'Erreur lors de la suppression de la demande');
          return;
        }
      } catch (err) {
        console.error('Error deleting demande:', err);
        const errorMessage = err instanceof Error ? err.message : 'Erreur lors de la suppression de la demande';
        alert(errorMessage);
        return;
      }
    }

    // Reset form and navigate back
    resetFormData();
    if (onBackToList) {
      onBackToList();
    }
  };

  const handleSaveStep = async () => {
    console.log(`🔄 handleSaveStep called for step ${currentStep}, demandeId: ${currentDemandeId}`);
    
    // Update progress for the current step
    if (currentDemandeId) {
      const success = await updateProgress();
      console.log(`📊 Progress update result: ${success}`);
    } else {
      console.warn('⚠️ No demandeId available for progress update');
    }
    
    // After save, refresh the demande data for parent component
    setTimeout(refreshDemandeData, 100);
  };

  // Custom save handler for StepOne to trigger refresh
  const handleStepOneSave = async () => {
    console.log(`🔄 handleStepOneSave called for step ${currentStep}, demandeId: ${currentDemandeId}`);
    
    // The actual save is handled in StepOne component
    // After save, we need to ensure we have the correct demande ID
    // BUT: Don't override if we're editing a specific demande (check URL params)
    setTimeout(async () => {
      // Check if we're editing a specific demande from URL
      const params = new URLSearchParams(location.search);
      const editDemandeId = params.get('edit');
      const continueDemandeId = params.get('continue');
      
      // If we're editing or continuing a specific demande, don't override the demande ID
      if (editDemandeId || continueDemandeId) {
        console.log(`📌 Editing/continuing specific demande, not overriding: ${editDemandeId || continueDemandeId}`);
        return;
      }
      
      if (user.id && !currentDemandeId) {
        // If we don't have a demande ID yet, check for a new draft demande
        try {
          const { demandes } = await getUserDemandes(user.id);
          const draftDemande = demandes.find(d => d.status === 'draft');
          if (draftDemande && draftDemande.id) {
            setCurrentDemandeId(draftDemande.id);
            console.log(`📝 Set currentDemandeId to: ${draftDemande.id}`);
          }
        } catch (error) {
          console.error('Error getting demande ID after save:', error);
        }
      }
      // Update progress for the current step
      if (currentDemandeId) {
        const success = await updateProgress();
        console.log(`📊 Progress update result: ${success}`);
      } else {
        console.warn('⚠️ No demandeId available for progress update');
      }
      // Refresh the demande data for parent component
      refreshDemandeData();
    }, 500);
  };

  const handleSubmitFinal = async () => {
    try {
      // Ensure user.id is defined
      if (!user.id) {
        alert('Erreur: ID utilisateur non défini.');
        return;
      }

      // Get the current draft demande
      const { demandes } = await getUserDemandes(user.id);
      const draftDemande = demandes.find((d: DemandeStep1) => d.status === 'draft');
      
      if (draftDemande && draftDemande.id) {
        // Update the status to submitted
        await updateDemandeStatus(draftDemande.id, 'submitted');
        alert('Votre demande a été soumise avec succès!');
        
        // Reset form and go back to list
        resetFormData();
        if (onBackToList) {
          onBackToList();
        }
      } else {
        alert('Erreur: Aucune demande en cours trouvée.');
      }
    } catch (error) {
      console.error('Error submitting demande:', error);
      alert('Une erreur est survenue lors de la soumission de votre demande.');
    }
  };

  const handleDataChange = (data: any) => {
    console.log('Data changed:', data);
  };

  // Function to refresh current demande data and notify parent
  const refreshDemandeData = async () => {
    if (!user.id || !onDemandeChange) return;
    
    try {
      const { demandes } = await getUserDemandes(user.id);
      const currentDemande = demandes.find((d: DemandeStep1) => 
        d.id === currentDemandeId || 
        (d.status === 'draft' && !currentDemandeId)
      );
      onDemandeChange(currentDemande || null);
    } catch (error) {
      console.error('Error refreshing demande data:', error);
      onDemandeChange(null);
    }
  };

  // Function to ensure a demande record exists
  const ensureDemandeExists = async (): Promise<string | null> => {
    try {
      console.log('⚠️ [ensureDemandeExists] Called! currentDemandeId:', currentDemandeId);
      
      if (!user.id) {
        console.error('User ID not defined');
        return null;
      }

      // If we have a newDemandeId, use it (it's already created)
      if (newDemandeId) {
        console.log('⚠️ [ensureDemandeExists] Using newDemandeId:', newDemandeId);
        setCurrentDemandeId(newDemandeId);
        return newDemandeId;
      }

      // Check if we already have a currentDemandeId
      if (currentDemandeId) {
        console.log('⚠️ [ensureDemandeExists] Already have currentDemandeId:', currentDemandeId);
        return currentDemandeId;
      }

      // Check if we're editing or continuing a specific demande from URL
      const params = new URLSearchParams(location.search);
      const editDemandeId = params.get('edit');
      const continueDemandeId = params.get('continue');
      
      console.log('⚠️ [ensureDemandeExists] URL params - edit:', editDemandeId, 'continue:', continueDemandeId);
      
      // If we're editing or continuing a specific demande, use that ID
      if (editDemandeId || continueDemandeId) {
        const specificDemandeId = editDemandeId || continueDemandeId;
        console.log(`⚠️ [ensureDemandeExists] Setting to specific ID from URL: ${specificDemandeId}`);
        setCurrentDemandeId(specificDemandeId!);
        return specificDemandeId!;
      }

      // Check if there's an existing draft demande (only if not editing/continuing)
      console.log('⚠️ [ensureDemandeExists] No currentDemandeId and no URL params, searching for draft...');
      const { demandes } = await getUserDemandes(user.id);
      const draftDemande = demandes.find((d: DemandeStep1) => d.status === 'draft');

      if (draftDemande && draftDemande.id) {
        console.log('⚠️ [ensureDemandeExists] Found draft, setting to:', draftDemande.id);
        setCurrentDemandeId(draftDemande.id);
        return draftDemande.id;
      }

      // Create a new demande record if none exists
      const { demande, error } = await saveStep1({
        user_id: user.id,
        forme_juridique: formData.formeJuridique || 'sarl',
        structure: formData.structure || 'plusieurs'
      });

      if (error) {
        console.error('Error creating demande:', error);
        return null;
      }

      if (demande && demande.id) {
        setCurrentDemandeId(demande.id);
        return demande.id;
      }

      return null;
    } catch (error) {
      console.error('Error ensuring demande exists:', error);
      return null;
    }
  };

  // Wrapper component for SarlStepFive that handles demande creation
  const SarlStepFiveWrapper: React.FC<{
    onDataChange: (data: any) => void;
    currentDemandeId: string | null;
    ensureDemandeExists: () => Promise<string | null>;
    onNext?: () => void;
    onPrevious?: () => void;
    onSave?: () => void;
    onCancel?: () => void;
  }> = ({ onDataChange, currentDemandeId, ensureDemandeExists, onNext, onPrevious, onSave, onCancel }) => {
    const [demandeId, setDemandeId] = useState<string | null>(currentDemandeId);
    const [isCreatingDemande, setIsCreatingDemande] = useState<boolean>(false);
    const [creationError, setCreationError] = useState<string>("");

    // Sync local state when prop changes
    useEffect(() => {
      if (currentDemandeId && currentDemandeId !== demandeId) {
        console.log('🔧 [SarlStepFiveWrapper] Syncing demandeId from prop:', currentDemandeId);
        setDemandeId(currentDemandeId);
      }
    }, [currentDemandeId]);

    useEffect(() => {
      const initializeDemande = async () => {
        // Check if we're editing/continuing from URL - if so, don't call ensureDemandeExists
        const params = new URLSearchParams(window.location.search);
        const isEditingOrContinuing = params.get('edit') || params.get('continue');
        
        if (!demandeId && !isEditingOrContinuing) {
          console.log('🔧 [SarlStepFiveWrapper] Initializing demande (not editing/continuing)');
          setIsCreatingDemande(true);
          setCreationError("");
          
          try {
            const newDemandeId = await ensureDemandeExists();
            if (newDemandeId) {
              setDemandeId(newDemandeId);
            } else {
              setCreationError("Impossible de créer ou récupérer la demande. Veuillez réessayer.");
            }
          } catch (error) {
            console.error('Error initializing demande:', error);
            setCreationError("Une erreur est survenue lors de l'initialisation de la demande.");
          } finally {
            setIsCreatingDemande(false);
          }
        } else if (isEditingOrContinuing) {
          console.log('🔧 [SarlStepFiveWrapper] Editing/continuing - waiting for currentDemandeId from parent');
        }
      };

      initializeDemande();
    }, [demandeId]);

    if (isCreatingDemande) {
      return (
        <div className="flex justify-center items-center p-8">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
          <span className="ml-4 text-gray-600">Initialisation de la demande...</span>
        </div>
      );
    }

    if (creationError) {
      return (
        <div className="bg-red-50 p-6 rounded-lg border border-red-200">
          <h3 className="text-lg font-medium text-red-800">Erreur d'initialisation</h3>
          <p className="text-red-700 mt-2">{creationError}</p>
          <button
            onClick={onPrevious}
            className="mt-4 px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700"
          >
            Retour
          </button>
        </div>
      );
    }

    if (!demandeId) {
      return (
        <div className="bg-yellow-50 p-6 rounded-lg border border-yellow-200">
          <h3 className="text-lg font-medium text-yellow-800">Demande non initialisée</h3>
          <p className="text-yellow-700 mt-2">
            La demande n'a pas pu être initialisée. Veuillez retourner à l'étape précédente.
          </p>
          <button
            onClick={onPrevious}
            className="mt-4 px-4 py-2 bg-yellow-600 text-white rounded-md hover:bg-yellow-700"
          >
            Retour
          </button>
        </div>
      );
    }

    return (
      <SarlStepFive
        onDataChange={onDataChange}
        demandeId={demandeId}
        onNext={onNext}
        onPrevious={onPrevious}
        onSave={onSave}
        onCancel={onCancel}
      />
    );
  };

  // Wrapper component for StepSix that handles demande creation
  const StepSixWrapper: React.FC<{
    component: 'SAS' | 'SARL';
    onDataChange: (data: any) => void;
    currentDemandeId: string | null;
    ensureDemandeExists: () => Promise<string | null>;
    onNext?: () => void;
    onPrevious?: () => void;
    onSave?: () => void;
    onCancel?: () => void;
    formData?: any;
    userIsGerant?: boolean;
  }> = ({ component, onDataChange, currentDemandeId, ensureDemandeExists, onNext, onPrevious, onSave, onCancel, formData, userIsGerant }) => {
    const [demandeId, setDemandeId] = useState<string | null>(currentDemandeId);

    // Sync local state when prop changes
    useEffect(() => {
      if (currentDemandeId && currentDemandeId !== demandeId) {
        console.log('🔧 [StepSixWrapper] Syncing demandeId from prop:', currentDemandeId);
        setDemandeId(currentDemandeId);
      }
    }, [currentDemandeId]);

    useEffect(() => {
      const initializeDemande = async () => {
        // Check if we're editing/continuing from URL - if so, don't call ensureDemandeExists
        const params = new URLSearchParams(window.location.search);
        const isEditingOrContinuing = params.get('edit') || params.get('continue');
        
        if (!demandeId && !isEditingOrContinuing) {
          console.log('🔧 [StepSixWrapper] Initializing demande (not editing/continuing)');
          const newDemandeId = await ensureDemandeExists();
          setDemandeId(newDemandeId);
        } else if (isEditingOrContinuing) {
          console.log('🔧 [StepSixWrapper] Editing/continuing - waiting for currentDemandeId from parent');
        }
      };
      initializeDemande();
    }, [demandeId]);

    if (!demandeId) {
      return (
        <div className="flex justify-center items-center p-8">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
          <span className="ml-4 text-gray-600">Initialisation en cours...</span>
        </div>
      );
    }

    if (component === 'SAS') {
      return (
        <SasStepSix
          onNext={onNext}
          onPrevious={onPrevious}
          onSave={onSave}
          onCancel={onCancel}
          demandeId={demandeId}
          onDataChange={onDataChange}
          formData={formData}
        />
      );
    } else {
      return (
        <SarlStepSix
          onNext={onNext}
          onPrevious={onPrevious}
          onSave={onSave}
          onCancel={onCancel}
          demandeId={demandeId}
          onDataChange={onDataChange}
          formData={formData}
          userIsGerant={userIsGerant}
        />
      );
    }
  };

  // Wrapper component for SASAU StepSix that handles demande creation
  const SasauStepSixWrapper: React.FC<{
    onDataChange: (data: any) => void;
    currentDemandeId: string | null;
    ensureDemandeExists: () => Promise<string | null>;
    onNext?: () => void;
    onPrevious?: () => void;
    onSave?: () => void;
    onCancel?: () => void;
    formData?: any;
  }> = ({ onDataChange, currentDemandeId, ensureDemandeExists, onNext, onPrevious, onSave, onCancel, formData }) => {
    const [demandeId, setDemandeId] = useState<string | null>(currentDemandeId);

    // Sync local state when prop changes
    useEffect(() => {
      if (currentDemandeId && currentDemandeId !== demandeId) {
        console.log('🔧 [SasauStepSixWrapper] Syncing demandeId from prop:', currentDemandeId);
        setDemandeId(currentDemandeId);
      }
    }, [currentDemandeId]);

    useEffect(() => {
      const initializeDemande = async () => {
        const params = new URLSearchParams(window.location.search);
        const isEditingOrContinuing = params.get('edit') || params.get('continue');
        
        if (!demandeId && !isEditingOrContinuing) {
          console.log('🔧 [SasauStepSixWrapper] Initializing demande (not editing/continuing)');
          const newDemandeId = await ensureDemandeExists();
          setDemandeId(newDemandeId);
        } else if (isEditingOrContinuing) {
          console.log('🔧 [SasauStepSixWrapper] Editing/continuing - waiting for currentDemandeId from parent');
        }
      };
      initializeDemande();
    }, [demandeId]);

    if (!demandeId) {
      return (
        <div className="flex justify-center items-center p-8">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
          <span className="ml-4 text-gray-600">Initialisation en cours...</span>
        </div>
      );
    }

    return (
      <SasauStepSix
        onNext={onNext}
        onPrevious={onPrevious}
        onSave={onSave}
        onCancel={onCancel}
        demandeId={demandeId}
        onDataChange={onDataChange}
        formData={formData}
      />
    );
  };

  // Wrapper component for SARLAU StepSix that handles demande creation
  const SarlauStepSixWrapper: React.FC<{
    onDataChange: (data: any) => void;
    currentDemandeId: string | null;
    ensureDemandeExists: () => Promise<string | null>;
    onNext?: () => void;
    onPrevious?: () => void;
    onSave?: () => void;
    onCancel?: () => void;
    formData?: any;
    userIsGerant?: boolean;
  }> = ({ onDataChange, currentDemandeId, ensureDemandeExists, onNext, onPrevious, onSave, onCancel, formData, userIsGerant }) => {
    const [demandeId, setDemandeId] = useState<string | null>(currentDemandeId);

    // Sync local state when prop changes
    useEffect(() => {
      if (currentDemandeId && currentDemandeId !== demandeId) {
        console.log('🔧 [SarlauStepSixWrapper] Syncing demandeId from prop:', currentDemandeId);
        setDemandeId(currentDemandeId);
      }
    }, [currentDemandeId]);

    useEffect(() => {
      const initializeDemande = async () => {
        const params = new URLSearchParams(window.location.search);
        const isEditingOrContinuing = params.get('edit') || params.get('continue');
        
        if (!demandeId && !isEditingOrContinuing) {
          console.log('🔧 [SarlauStepSixWrapper] Initializing demande (not editing/continuing)');
          const newDemandeId = await ensureDemandeExists();
          setDemandeId(newDemandeId);
        } else if (isEditingOrContinuing) {
          console.log('🔧 [SarlauStepSixWrapper] Editing/continuing - waiting for currentDemandeId from parent');
        }
      };
      initializeDemande();
    }, [demandeId]);

    if (!demandeId) {
      return (
        <div className="flex justify-center items-center p-8">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
          <span className="ml-4 text-gray-600">Initialisation en cours...</span>
        </div>
      );
    }

    return (
      <SarlauStepSix
        onNext={onNext}
        onPrevious={onPrevious}
        onSave={onSave}
        onCancel={onCancel}
        demandeId={demandeId}
        onDataChange={onDataChange}
        formData={formData}
        userIsGerant={userIsGerant}
      />
    );
  };

  const renderStep = () => {
    if (loading) {
      return (
        <div className="flex justify-center items-center p-8">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
        </div>
      );
    }

    if (error) {
      return (
        <div className="bg-red-50 p-4 rounded-lg">
          <p className="text-red-700">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-4 px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700"
          >
            Réessayer
          </button>
        </div>
      );
    }

    // Use the real step index to determine which component to render
    const realStepIndex = getRealStepIndex(currentStep);

    switch (realStepIndex) {
      case 0:
        return <StepZero onNext={handleNext} />;
      case 1:
        return (
          <StepOne
            formData={formData as any}
            setFormData={setFormData as any}
            onNext={handleNext}
            onPrevious={handlePrevious}
            onSave={handleStepOneSave}
            onCancel={handleCancel}
            user={user}
            currentDemandeId={currentDemandeId}
          />
        );
      case 2:
        return (
          <StepTwo
            formData={formData as any}
            setFormData={setFormData as any}
            onNext={handleNext}
            onPrevious={handlePrevious}
            onSave={handleSaveStep}
            onCancel={handleCancel}
            user={user}
            demandeId={currentDemandeId || ''}
          />
        );
      case 3:
        return (
          <SecteurActivite
            onNext={handleNext}
            onPrevious={handlePrevious}
            onSave={handleSaveStep}
            onComplete={handleNext}
            onCancel={handleCancel}
            user={user}
            demandeId={currentDemandeId || ''}
          />
        );
      case 4:
        console.log('📄 [NouvelleDemande] Rendering StepThree with demandeId:', currentDemandeId);
        return (
          <StepThree
            formData={formData as any}
            setFormData={setFormData as any}
            onNext={handleNext}
            onPrevious={handlePrevious}
            onSave={handleSaveStep}
            onCancel={handleCancel}
            user={user}
            demandeId={currentDemandeId || ''}
          />
        );
      case 5:
        // Render the appropriate step five component based on the form data
        const formeJuridique = formData.formeJuridique.toUpperCase();
        if (formeJuridique === 'SAS' && formData.structure === 'plusieurs') {
          return (
            <SasStepFive
              onNext={handleNext}
              onPrevious={handlePrevious}
              onSave={handleSaveStep}
              onComplete={handleNext}
              onCancel={handleCancel}
              user={user}
            />
          );
        } else if (formeJuridique === 'SARL' && formData.structure === 'plusieurs') {
          return (
            <SarlStepFiveWrapper
              onDataChange={handleDataChange}
              currentDemandeId={currentDemandeId}
              ensureDemandeExists={ensureDemandeExists}
              onNext={handleNext}
              onPrevious={handlePrevious}
              onSave={handleSaveStep}
              onCancel={handleCancel}
            />
          );
        } else if (formeJuridique === 'SAS' && formData.structure === 'seul') {
          return (
            <SasauStepFive
              onNext={handleNext}
              onPrevious={handlePrevious}
              onSave={handleSaveStep}
              onComplete={handleNext}
              onCancel={handleCancel}
              user={user}
              demandeId={currentDemandeId || ''}
            />
          );
        } else if (formeJuridique === 'SARL' && formData.structure === 'seul') {
          return (
            <SarlauStepFive
              onNext={handleNext}
              onPrevious={handlePrevious}
              onSave={handleSaveStep}
              onComplete={handleNext}
              onCancel={handleCancel}
              user={user}
              isGerant={formData.isGerant}
              onGerantChange={(isGerant) => {
                setFormData(prev => ({ ...prev, isGerant }));
              }}
              demandeId={currentDemandeId || ''}
            />
          );
        }
        return null;
      case 6:
        // Step Six component for SARL, SAS, and SASAU forms
        // Determine which component to render based on form type and structure
        const formeJuridiqueStep6 = formData.formeJuridique.toUpperCase();
        const structureStep6 = formData.structure;
        
        if (formeJuridiqueStep6 === 'SAS' && structureStep6 === 'plusieurs') {
          // SAS with multiple associates
          return (
            <StepSixWrapper
              component="SAS"
              onDataChange={handleDataChange}
              currentDemandeId={currentDemandeId}
              ensureDemandeExists={ensureDemandeExists}
              onNext={handleNext}
              onPrevious={handlePrevious}
              onSave={handleSaveStep}
              onCancel={handleCancel}
              formData={formData}
            />
          );
        } else if (formeJuridiqueStep6 === 'SAS' && structureStep6 === 'seul') {
          // SASAU (SAS with single associate)
          return (
            <SasauStepSixWrapper
              onDataChange={handleDataChange}
              currentDemandeId={currentDemandeId}
              ensureDemandeExists={ensureDemandeExists}
              onNext={handleNext}
              onPrevious={handlePrevious}
              onSave={handleSaveStep}
              onCancel={handleCancel}
              formData={formData}
            />
          );
        } else if (formeJuridiqueStep6 === 'SARL' && structureStep6 === 'seul') {
          // SARLAU (SARL with single associate)
          const associeUniqueIsGerant = getSarlauAssocieIsGerant();
          
          return (
            <SarlauStepSixWrapper
              onDataChange={handleDataChange}
              currentDemandeId={currentDemandeId}
              ensureDemandeExists={ensureDemandeExists}
              onNext={handleNext}
              onPrevious={handlePrevious}
              onSave={handleSaveStep}
              onCancel={handleCancel}
              formData={formData}
              userIsGerant={associeUniqueIsGerant}
            />
          );
        } else {
          // For SARL forms with multiple associates
          const associeUniqueIsGerant = getSarlauAssocieIsGerant();
          
          return (
            <StepSixWrapper
              component="SARL"
              onDataChange={handleDataChange}
              currentDemandeId={currentDemandeId}
              ensureDemandeExists={ensureDemandeExists}
              onNext={handleNext}
              onPrevious={handlePrevious}
              onSave={handleSaveStep}
              onCancel={handleCancel}
              formData={formData}
              userIsGerant={associeUniqueIsGerant}
            />
          );
        }
      case 7:
        return (
          <Step_seven
            formData={formData as any}
            setFormData={setFormData as any}
            onNext={handleNext}
            onPrevious={handlePrevious}
            onSave={handleSaveStep}
            onCancel={handleCancel}
            user={user}
            demandeId={currentDemandeId || ''}
          />
        );
      case 8:
        return (
          <Step_eight
            formData={formData as any}
            setFormData={setFormData as any}
            onNext={handleNext}
            onPrevious={handlePrevious}
            onSave={handleSaveStep}
            onCancel={handleCancel}
            user={user}
            demandeId={currentDemandeId}
          />
        );
      case 9:
        console.log('📤 [NouvelleDemande] Rendering Recap with currentDemandeId:', currentDemandeId);
        console.log('📤 [NouvelleDemande] FormData:', { formeJuridique: formData.formeJuridique, structure: formData.structure });
        return (
          <Recap
            formData={formData as any}
            onPrevious={handlePrevious}
            onSubmit={handleSubmitFinal}
            onEditStep={handleEditStep}
            user={user}
            demandeId={currentDemandeId}
          />
        );
      default:
        return null;
    }
  };

  const getSarlauAssocieIsGerant = () => {
    // Use the value stored in formData
    return formData.isGerant !== undefined ? formData.isGerant : true;
  };

  return (
    <div className="space-y-6">
      <DemandeHeader />
      {(() => {
        const fj = (formData.formeJuridique || '').toUpperCase();
        const isSpecialFormSelected = fj === 'SA' || fj === 'SCI' || fj === 'SUCCURSALE';
        return (
          <ProgressBar
            steps={steps}
            currentStep={currentStep}
            {...(!isSpecialFormSelected ? { onStepClick: handleEditStep } : {})}
          />
        );
      })()}
      <div className="mt-8">
        {renderStep()}
      </div>
    </div>
  );
};

export default NouvelleDemande; 