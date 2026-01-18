import React, { useState, useEffect } from 'react';
import { User } from '../../utils/userService';
import { supabase } from '../../utils/supabaseClient';
import DashboardLayout from './DashboardLayout';
import { Button } from '../ui/button';
import { ChevronRight, ChevronDown, Calendar, MapPin, Building, Gift } from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

import { Step2Documents, CompletionNotification } from './CreationManager';

interface MesCreationsProps {
  user: User;
  onLogout: () => void;
}

// Define creation steps - keep in sync with admin side
const creationSteps = [
  { id: 1, label: 'Dénomination' },
  { id: 2, label: 'Documents Juridique' },
  { id: 3, label: 'Immatriculation' },
  { id: 4, label: 'dépot' },
  { id: 5, label: 'Publication Légales' },
  { id: 6, label: 'Finalisation' }
];

interface DemandeData {
  id: string;
  status: string;
  step: string;
  forme_juridique: string;
  structure: string;
  city: string;
  created_at: string;
  timeframe?: string;
  capital_social?: number;
}

interface DenominationData {
  denomination_sociale: string;
  ice: string;
  certificat_negatif_url: string;
}

interface StepCompletionStatus {
  [demandeId: string]: boolean[];
}

interface DocumentsJuridiqueStatus {
  [demandeId: string]: {
    statuts_url?: string;
    contrat_domiciliation_url?: string;
    pv_sas_sasau_url?: string;
    mandat_url?: string;
  };
}

interface EnregistrementFiscaleStatus {
  [demandeId: string]: {
    quittance_file_url?: string;
    contrat_domiciliation_file_url?: string;
  };
}

interface ImmatriculationStatus {
  [demandeId: string]: {
    date_depot?: string;
    numero_immatriculation?: string;
    extrait_kbis_file_url?: string;
  };
}

interface PublicationsLegalesStatus {
  [demandeId: string]: {
    numero_journal?: string;
    date_publication_journal?: string;
    annonce_journal_file_url?: string;
    numero_bulletin?: string;
    date_publication_bulletin?: string;
    annonce_bulletin_file_url?: string;
  };
}

interface FinalisationStatus {
  [demandeId: string]: {
    modele_j_file_url?: string;
    attestation_tp_file_url?: string;
    bulletin_notification_file_url?: string;
    affiliation_cnss_file_url?: string;
  };
}

const MesCreations: React.FC<MesCreationsProps> = ({ user, onLogout }) => {
  const [loading, setLoading] = useState(true);
  const [demandes, setDemandes] = useState<DemandeData[]>([]);
  const [stepCompletionStatus, setStepCompletionStatus] = useState<StepCompletionStatus>({});
  const [documentsJuridiqueStatus, setDocumentsJuridiqueStatus] = useState<DocumentsJuridiqueStatus>({});
  const [enregistrementFiscaleStatus, setEnregistrementFiscaleStatus] = useState<EnregistrementFiscaleStatus>({});
  const [immatriculationStatus, setImmatriculationStatus] = useState<ImmatriculationStatus>({});
  const [publicationsLegalesStatus, setPublicationsLegalesStatus] = useState<PublicationsLegalesStatus>({});
  const [finalisationStatus, setFinalisationStatus] = useState<FinalisationStatus>({});
  const [denominationData, setDenominationData] = useState<{[key: string]: DenominationData}>({});
  const [expandedDemandeId, setExpandedDemandeId] = useState<string | null>(null);
  const [selectedStep, setSelectedStep] = useState<{demandeId: string, step: number} | null>(null);
  const [error, setError] = useState('');
  const [completionNotificationVisible, setCompletionNotificationVisible] = useState<string | null>(null);

  // Fetch all user's demandes
  useEffect(() => {
    const fetchAllDemandes = async () => {
      try {
        setLoading(true);
        setError('');

        // Get all user's demandes that are in progress or completed
        const { data: demandesData, error: demandesError } = await supabase
          .from('demandes')
          .select('*')
          .eq('user_id', user.id)
          .in('status', ['approved', 'in_progress', 'completed'])
          .order('created_at', { ascending: false });

        if (demandesError) {
          throw demandesError;
        }

        setDemandes(demandesData || []);

        // Fetch step completion status and denomination data for all demandes
        if (demandesData && demandesData.length > 0) {
          const demandeIds = demandesData.map(d => d.id);
          await Promise.all([
            fetchStepCompletionStatus(demandeIds),
            fetchDocumentsJuridiqueStatus(demandeIds),
            fetchEnregistrementFiscaleStatus(demandeIds),
            fetchImmatriculationStatus(demandeIds),
            fetchPublicationsLegalesStatus(demandeIds),
            fetchFinalisationStatus(demandeIds),
            fetchDenominationData(demandeIds)
          ]);
        }
      } catch (error: any) {
        console.error('Error fetching demandes:', error);
        setError('Erreur lors du chargement des données. Veuillez réessayer.');
      } finally {
        setLoading(false);
      }
    };

    fetchAllDemandes();
  }, [user.id]);

  const fetchStepCompletionStatus = async (demandeIds: string[]) => {
    try {
      const completionStatus: StepCompletionStatus = {};
      
      for (const demandeId of demandeIds) {
        // Check each step's completion
        const [denomination, documentCreation, enregistrement, immatriculation, publications, finalisation] = await Promise.all([
          supabase.from('denomination').select('id').eq('demande_id', demandeId).single(),
          supabase.from('document_creation').select('id').eq('demande_id', demandeId).single(),
          supabase.from('enregistrement_fiscale').select('id').eq('demande_id', demandeId).single(),
          supabase.from('immatriculation').select('id').eq('demande_id', demandeId).single(),
          supabase.from('publications_legales').select('id').eq('demande_id', demandeId).single(),
          supabase.from('finalisation').select('id').eq('demande_id', demandeId).single(),
        ]);

        completionStatus[demandeId] = [
          !denomination.error && !!denomination.data,
          !documentCreation.error && !!documentCreation.data,
          !enregistrement.error && !!enregistrement.data,
          !immatriculation.error && !!immatriculation.data,
          !publications.error && !!publications.data,
          !finalisation.error && !!finalisation.data,
        ];
      }
      
      setStepCompletionStatus(completionStatus);
    } catch (error) {
      console.error("Error fetching step completion status:", error);
    }
  };

  const fetchDenominationData = async (demandeIds: string[]) => {
    try {
      const denominationDataMap: {[key: string]: DenominationData} = {};
      
      for (const demandeId of demandeIds) {
        const { data: denominationData, error: denominationError } = await supabase
          .from('denomination')
          .select('*')
          .eq('demande_id', demandeId)
          .single();

        if (!denominationError && denominationData) {
          denominationDataMap[demandeId] = denominationData;
        }
      }
      
      setDenominationData(denominationDataMap);
    } catch (error) {
      console.error("Error fetching denomination data:", error);
    }
  };

  const fetchDocumentsJuridiqueStatus = async (demandeIds: string[]) => {
    try {
      const documentsJuridiqueStatusMap: DocumentsJuridiqueStatus = {};
      
      for (const demandeId of demandeIds) {
        const { data: documentsData, error: documentsError } = await supabase
          .from('documents_juridique')
          .select('statuts_url, contrat_domiciliation_url, pv_sas_sasau_url, mandat_url')
          .eq('demande_id', demandeId)
          .single();

        if (!documentsError && documentsData) {
          documentsJuridiqueStatusMap[demandeId] = {
            statuts_url: documentsData.statuts_url,
            contrat_domiciliation_url: documentsData.contrat_domiciliation_url,
            pv_sas_sasau_url: documentsData.pv_sas_sasau_url,
            mandat_url: documentsData.mandat_url,
          };
        }
      }
      
      setDocumentsJuridiqueStatus(documentsJuridiqueStatusMap);
    } catch (error) {
      console.error("Error fetching documents juridique status:", error);
    }
  };

  const fetchEnregistrementFiscaleStatus = async (demandeIds: string[]) => {
    try {
      const enregistrementFiscaleStatusMap: EnregistrementFiscaleStatus = {};
      
      for (const demandeId of demandeIds) {
        const { data: enregistrementData, error: enregistrementError } = await supabase
          .from('enregistrement_fiscale')
          .select('quittance_file_url, contrat_domiciliation_file_url')
          .eq('demande_id', demandeId)
          .single();

        if (!enregistrementError && enregistrementData) {
          enregistrementFiscaleStatusMap[demandeId] = {
            quittance_file_url: enregistrementData.quittance_file_url,
            contrat_domiciliation_file_url: enregistrementData.contrat_domiciliation_file_url,
          };
        }
      }
      
      setEnregistrementFiscaleStatus(enregistrementFiscaleStatusMap);
    } catch (error) {
      console.error("Error fetching enregistrement fiscale status:", error);
    }
  };

  const fetchImmatriculationStatus = async (demandeIds: string[]) => {
    try {
      const immatriculationStatusMap: ImmatriculationStatus = {};
      
      for (const demandeId of demandeIds) {
        const { data: immatriculationData, error: immatriculationError } = await supabase
          .from('immatriculation')
          .select('date_depot, numero_immatriculation, extrait_kbis_file_url')
          .eq('demande_id', demandeId)
          .single();

        if (!immatriculationError && immatriculationData) {
          immatriculationStatusMap[demandeId] = {
            date_depot: immatriculationData.date_depot,
            numero_immatriculation: immatriculationData.numero_immatriculation,
            extrait_kbis_file_url: immatriculationData.extrait_kbis_file_url,
          };
        }
      }
      
      setImmatriculationStatus(immatriculationStatusMap);
    } catch (error) {
      console.error("Error fetching immatriculation status:", error);
    }
  };

  const fetchPublicationsLegalesStatus = async (demandeIds: string[]) => {
    try {
      const publicationsLegalesStatusMap: PublicationsLegalesStatus = {};
      
      for (const demandeId of demandeIds) {
        const { data: publicationsData, error: publicationsError } = await supabase
          .from('publications_legales')
          .select('numero_journal, date_publication_journal, annonce_journal_file_url, numero_bulletin, date_publication_bulletin, annonce_bulletin_file_url')
          .eq('demande_id', demandeId)
          .single();

        if (!publicationsError && publicationsData) {
          publicationsLegalesStatusMap[demandeId] = {
            numero_journal: publicationsData.numero_journal,
            date_publication_journal: publicationsData.date_publication_journal,
            annonce_journal_file_url: publicationsData.annonce_journal_file_url,
            numero_bulletin: publicationsData.numero_bulletin,
            date_publication_bulletin: publicationsData.date_publication_bulletin,
            annonce_bulletin_file_url: publicationsData.annonce_bulletin_file_url,
          };
        }
      }
      
      setPublicationsLegalesStatus(publicationsLegalesStatusMap);
    } catch (error) {
      console.error("Error fetching publications legales status:", error);
    }
  };

  const fetchFinalisationStatus = async (demandeIds: string[]) => {
    try {
      const finalisationStatusMap: FinalisationStatus = {};
      
      for (const demandeId of demandeIds) {
        const { data: finalisationData, error: finalisationError } = await supabase
          .from('finalisation')
          .select('modele_j_file_url, attestation_tp_file_url, bulletin_notification_file_url, affiliation_cnss_file_url')
          .eq('demande_id', demandeId)
          .single();

        if (!finalisationError && finalisationData) {
          finalisationStatusMap[demandeId] = {
            modele_j_file_url: finalisationData.modele_j_file_url,
            attestation_tp_file_url: finalisationData.attestation_tp_file_url,
            bulletin_notification_file_url: finalisationData.bulletin_notification_file_url,
            affiliation_cnss_file_url: finalisationData.affiliation_cnss_file_url,
          };
        }
      }
      
      setFinalisationStatus(finalisationStatusMap);
    } catch (error) {
      console.error("Error fetching finalisation status:", error);
    }
  };

  const getStepStatus = (demandeId: string, stepIndex: number) => {
    const stepNumber = stepIndex + 1;
    
    // Special handling for step 2 (Documents juridique)
    if (stepNumber === 2) {
      const documentsData = documentsJuridiqueStatus[demandeId];
      if (!documentsData) {
        return 'not_started';
      }
      
      // Count available documents
      const availableDocuments = [
        documentsData.statuts_url,
        documentsData.contrat_domiciliation_url,
        documentsData.pv_sas_sasau_url,
        documentsData.mandat_url
      ].filter(url => url && url.trim() !== '').length;
      
      const totalDocuments = 4;
      
      if (availableDocuments === 0) {
        return 'not_started'; // Red - no documents
      } else if (availableDocuments === totalDocuments) {
        return 'completed'; // Green - all documents
      } else {
        return 'in_progress'; // Yellow - some documents
      }
    }
    
    // Special handling for step 3 (Enregistrement Fiscale)
    if (stepNumber === 3) {
      const enregistrementData = enregistrementFiscaleStatus[demandeId];
      if (!enregistrementData) {
        return 'not_started';
      }
      
      const availableItems = [
        enregistrementData.quittance_file_url,
        enregistrementData.contrat_domiciliation_file_url
      ].filter(item => item && item.trim() !== '').length;
      
      const totalItems = 2;
      
      if (availableItems === 0) {
        return 'not_started';
      } else if (availableItems === totalItems) {
        return 'completed';
      } else {
        return 'in_progress';
      }
    }
    
    // Special handling for step 4 (Immatriculation)
    if (stepNumber === 4) {
      const immatriculationData = immatriculationStatus[demandeId];
      if (!immatriculationData) {
        return 'not_started';
      }
      
      const availableItems = [
        immatriculationData.date_depot,
        immatriculationData.numero_immatriculation,
        immatriculationData.extrait_kbis_file_url
      ].filter(item => item && item.trim() !== '').length;
      
      const totalItems = 3;
      
      if (availableItems === 0) {
        return 'not_started';
      } else if (availableItems === totalItems) {
        return 'completed';
      } else {
        return 'in_progress';
      }
    }
    
    // Special handling for step 5 (Publications Légales)
    if (stepNumber === 5) {
      const publicationsData = publicationsLegalesStatus[demandeId];
      if (!publicationsData) {
        return 'not_started';
      }
      
      const availableItems = [
        publicationsData.numero_journal,
        publicationsData.date_publication_journal,
        publicationsData.annonce_journal_file_url,
        publicationsData.numero_bulletin,
        publicationsData.date_publication_bulletin,
        publicationsData.annonce_bulletin_file_url
      ].filter(item => item && item.trim() !== '').length;
      
      const totalItems = 6;
      
      if (availableItems === 0) {
        return 'not_started';
      } else if (availableItems === totalItems) {
        return 'completed';
      } else {
        return 'in_progress';
      }
    }
    
    // Special handling for step 6 (Finalisation)
    if (stepNumber === 6) {
      const finalisationData = finalisationStatus[demandeId];
      if (!finalisationData) {
        return 'not_started';
      }
      
      const availableDocuments = [
        finalisationData.modele_j_file_url,
        finalisationData.attestation_tp_file_url,
        finalisationData.bulletin_notification_file_url,
        finalisationData.affiliation_cnss_file_url
      ].filter(url => url && url.trim() !== '').length;
      
      const totalDocuments = 4;
      
      if (availableDocuments === 0) {
        return 'not_started';
      } else if (availableDocuments === totalDocuments) {
        return 'completed';
      } else {
        return 'in_progress';
      }
    }
    
    // Default logic for step 1 and any other steps
    const isCompleted = stepCompletionStatus[demandeId]?.[stepIndex] || false;
    const currentStep = parseInt(demandes.find(d => d.id === demandeId)?.step || "1");
    
    if (isCompleted) {
      return 'completed';
    } else if (currentStep === stepNumber) {
      return 'in_progress';
    } else if (currentStep > stepNumber) {
      return 'completed';
    } else {
      return 'not_started';
    }
  };

  const getStepColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-200 text-green-800 border-green-300';
      case 'in_progress':
        return 'bg-yellow-200 text-yellow-800 border-yellow-300';
      case 'not_started':
        return 'bg-red-200 text-red-800 border-red-300';
      default:
        return 'bg-gray-200 text-gray-800 border-gray-300';
    }
  };

  const getStepStatusText = (status: string, demandeId?: string, stepIndex?: number) => {
    if (!demandeId || stepIndex === undefined) {
      // Default status text
      switch (status) {
        case 'completed':
          return 'Terminé';
        case 'in_progress':
          return 'En cours';
        case 'not_started':
          return 'Non commencé';
        default:
          return 'Inconnu';
      }
    }
    
    const stepNumber = stepIndex + 1;
    
    // Special handling for step 2 (Documents juridique)
    if (stepNumber === 2) {
      const documentsData = documentsJuridiqueStatus[demandeId];
      if (documentsData) {
        const availableDocuments = [
          documentsData.statuts_url,
          documentsData.contrat_domiciliation_url,
          documentsData.pv_sas_sasau_url,
          documentsData.mandat_url
        ].filter(url => url && url.trim() !== '').length;
        
        const totalDocuments = 4;
        
        if (availableDocuments === 0) {
          return 'Aucun document disponible';
        } else if (availableDocuments === totalDocuments) {
          return 'Tous les documents disponibles';
        } else {
          return `${availableDocuments}/${totalDocuments} documents disponibles`;
        }
      }
    }
    
    // Special handling for step 3 (Enregistrement Fiscale)
    if (stepNumber === 3) {
      const enregistrementData = enregistrementFiscaleStatus[demandeId];
      if (enregistrementData) {
        const availableItems = [
          enregistrementData.quittance_file_url,
          enregistrementData.contrat_domiciliation_file_url
        ].filter(item => item && item.trim() !== '').length;
        
        const totalItems = 2;
        
        if (availableItems === 0) {
          return 'Aucun document disponible';
        } else if (availableItems === totalItems) {
          return 'Tous les documents disponibles';
        } else {
          return `${availableItems}/${totalItems} documents disponibles`;
        }
      }
    }
    
    // Special handling for step 4 (Immatriculation)
    if (stepNumber === 4) {
      const immatriculationData = immatriculationStatus[demandeId];
      if (immatriculationData) {
        const availableItems = [
          immatriculationData.date_depot,
          immatriculationData.numero_immatriculation,
          immatriculationData.extrait_kbis_file_url
        ].filter(item => item && item.trim() !== '').length;
        
        const totalItems = 3;
        
        if (availableItems === 0) {
          return 'Aucune information disponible';
        } else if (availableItems === totalItems) {
          return 'Immatriculation terminée';
        } else {
          return `${availableItems}/${totalItems} éléments complétés`;
        }
      }
    }
    
    // Special handling for step 5 (Publications Légales)
    if (stepNumber === 5) {
      const publicationsData = publicationsLegalesStatus[demandeId];
      if (publicationsData) {
        const availableItems = [
          publicationsData.numero_journal,
          publicationsData.date_publication_journal,
          publicationsData.annonce_journal_file_url,
          publicationsData.numero_bulletin,
          publicationsData.date_publication_bulletin,
          publicationsData.annonce_bulletin_file_url
        ].filter(item => item && item.trim() !== '').length;
        
        const totalItems = 6;
        
        if (availableItems === 0) {
          return 'Aucune publication disponible';
        } else if (availableItems === totalItems) {
          return 'Publications terminées';
        } else {
          return `${availableItems}/${totalItems} publications complétées`;
        }
      }
    }
    
    // Special handling for step 6 (Finalisation)
    if (stepNumber === 6) {
      const finalisationData = finalisationStatus[demandeId];
      if (finalisationData) {
        const availableDocuments = [
          finalisationData.modele_j_file_url,
          finalisationData.attestation_tp_file_url,
          finalisationData.bulletin_notification_file_url,
          finalisationData.affiliation_cnss_file_url
        ].filter(url => url && url.trim() !== '').length;
        
        const totalDocuments = 4;
        
        if (availableDocuments === 0) {
          return 'Aucun document final disponible';
        } else if (availableDocuments === totalDocuments) {
          return 'Création terminée !';
        } else {
          return `${availableDocuments}/${totalDocuments} documents finaux`;
        }
      }
    }
    
    // Default status text
    switch (status) {
      case 'completed':
        return 'Terminé';
      case 'in_progress':
        return 'En cours';
      case 'not_started':
        return 'Non commencé';
      default:
        return 'Inconnu';
    }
  };

  const formatDate = (date: string) => {
    return format(new Date(date), 'dd MMM yyyy', { locale: fr });
  };

  const getStatusBadgeClass = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'approved':
        return 'bg-green-100 text-green-800';
      case 'in_progress':
        return 'bg-blue-100 text-blue-800';
      case 'completed':
        return 'bg-blue-100 text-blue-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'approved':
        return 'Approuvée';
      case 'in_progress':
        return 'En création';
      case 'completed':
        return 'Terminée';
      default:
        return status || 'Inconnu';
    }
  };

  const handleToggleExpand = (demandeId: string) => {
    setExpandedDemandeId(expandedDemandeId === demandeId ? null : demandeId);
    setSelectedStep(null); // Reset selected step when collapsing
  };

  const handleStepClick = (demandeId: string, stepNumber: number) => {
    // Only allow viewing steps 1 and 2 for now
    if (stepNumber <= 2) {
      setSelectedStep({ demandeId, step: stepNumber });
    }
  };

  const handleShowCompletionNotification = (demandeId: string) => {
    setCompletionNotificationVisible(demandeId);
  };

  const handleCloseCompletionNotification = () => {
    setCompletionNotificationVisible(null);
  };

  return (
    <DashboardLayout user={user} onLogout={onLogout}>
      <div className="bg-white rounded-lg shadow-sm p-6">
        <h1 className="text-2xl font-bold text-gray-800 mb-6">Mes Créations</h1>

        {/* Color Legend */}
        <div className="bg-gray-50 rounded-lg p-4 mb-6">
          <h3 className="font-medium text-gray-700 mb-3">Légende des statuts</h3>
          <div className="flex flex-wrap gap-4">
            <div className="flex items-center">
              <div className="w-4 h-4 bg-red-200 border border-red-300 rounded mr-2"></div>
              <span className="text-sm text-gray-600">Non commencé</span>
            </div>
            <div className="flex items-center">
              <div className="w-4 h-4 bg-yellow-200 border border-yellow-300 rounded mr-2"></div>
              <span className="text-sm text-gray-600">En cours</span>
            </div>
            <div className="flex items-center">
              <div className="w-4 h-4 bg-green-200 border border-green-300 rounded mr-2"></div>
              <span className="text-sm text-gray-600">Terminé</span>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-8">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-700"></div>
          </div>
        ) : error ? (
          <div className="bg-red-50 text-red-700 p-4 rounded-md mb-6">
            {error}
          </div>
        ) : demandes.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            Vous n'avez pas encore de demande de création approuvée. Veuillez en créer une depuis votre tableau de bord.
          </div>
        ) : selectedStep ? (
          // Show step details
          <div className="space-y-6">
            <button 
              onClick={() => setSelectedStep(null)}
              className="flex items-center text-blue-600 hover:text-blue-800 transition-colors"
            >
              <ChevronDown className="h-5 w-5 mr-1 transform rotate-90" />
              Retour à la liste des créations
            </button>

            {selectedStep.step === 1 && denominationData[selectedStep.demandeId] && (
              <div className="border rounded-lg p-6">
                <h2 className="text-xl font-semibold text-gray-800 mb-6">Étape 1: Dénomination</h2>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div>
                      <h3 className="font-medium text-gray-700 mb-1">Dénomination Sociale</h3>
                      <p className="bg-gray-50 p-3 rounded">{denominationData[selectedStep.demandeId].denomination_sociale}</p>
                    </div>
                    
                    <div>
                      <h3 className="font-medium text-gray-700 mb-1">ICE</h3>
                      <p className="bg-gray-50 p-3 rounded">{denominationData[selectedStep.demandeId].ice}</p>
                    </div>
                  </div>
                  
                  <div className="bg-gray-50 p-6 rounded-lg">
                    <h3 className="font-medium text-gray-700 mb-3">Certificat Négatif</h3>
                    
                    {denominationData[selectedStep.demandeId].certificat_negatif_url ? (
                      <div className="flex flex-col space-y-2">
                        <a 
                          href={denominationData[selectedStep.demandeId].certificat_negatif_url} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-blue-600 hover:text-blue-800 flex items-center"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                          </svg>
                          Voir le certificat négatif
                        </a>
                        <p className="text-sm text-gray-500">Un certificat négatif a été téléchargé par l'administrateur.</p>
                      </div>
                    ) : (
                      <p className="text-sm text-gray-500">Aucun certificat négatif n'a été téléchargé.</p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {selectedStep.step === 2 && (
              <div className="border rounded-lg p-6">
                <h2 className="text-xl font-semibold text-gray-800 mb-6">Étape 2: Documents Juridique</h2>
                <Step2Documents demandeId={selectedStep.demandeId} />
              </div>
            )}
          </div>
        ) : (
          // Show list of demandes
          <div className="space-y-4">
            {demandes.map((demande) => (
              <div key={demande.id} className="border rounded-lg overflow-hidden">
                {/* Demande Header */}
                <div 
                  className="p-6 cursor-pointer hover:bg-gray-50 transition-colors"
                  onClick={() => handleToggleExpand(demande.id)}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-4 mb-2">
                        <h3 className="text-lg font-semibold text-gray-800">
                          {demande.forme_juridique}
                        </h3>
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusBadgeClass(demande.status)}`}>
                          {getStatusLabel(demande.status)}
                        </span>
                        {demande.status === 'completed' && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleShowCompletionNotification(demande.id);
                            }}
                            className="px-3 py-1 text-xs font-medium bg-green-600 text-white rounded-full hover:bg-green-700 transition-colors flex items-center space-x-1"
                          >
                            <Gift className="h-3 w-3" />
                            <span>Télécharger vos documents</span>
                          </button>
                        )}
                      </div>
                      
                      <div className="flex items-center space-x-6 text-sm text-gray-600">
                        <div className="flex items-center">
                          <Building className="h-4 w-4 mr-1" />
                          {demande.structure}
                        </div>
                        <div className="flex items-center">
                          <MapPin className="h-4 w-4 mr-1" />
                          {demande.city}
                        </div>
                        <div className="flex items-center">
                          <Calendar className="h-4 w-4 mr-1" />
                          Créée le {formatDate(demande.created_at)}
                        </div>
                        {demande.timeframe && (
                          <div className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                            {demande.timeframe}
                          </div>
                        )}
                      </div>
                      
                      {/* Progress Summary */}
                      <div className="mt-3">
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-sm text-gray-600">Progression</span>
                          <span className="text-sm text-gray-500">
                            {stepCompletionStatus[demande.id]?.filter(Boolean).length || 0}/6 étapes
                          </span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div 
                            className="bg-gradient-to-r from-blue-600 to-green-600 h-2 rounded-full transition-all duration-300"
                            style={{ width: `${((stepCompletionStatus[demande.id]?.filter(Boolean).length || 0) / 6) * 100}%` }}
                          ></div>
                        </div>
                      </div>
                    </div>
                    
                    <div className="ml-4">
                      {expandedDemandeId === demande.id ? (
                        <ChevronDown className="h-5 w-5 text-gray-400" />
                      ) : (
                        <ChevronRight className="h-5 w-5 text-gray-400" />
                      )}
                    </div>
                  </div>
                </div>

                {/* Expanded Content */}
                {expandedDemandeId === demande.id && (
                  <div className="bg-gray-50 p-6 border-t">
                    <h4 className="font-medium text-gray-700 mb-4">Détails des étapes</h4>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {creationSteps.map((step, index) => {
                        const status = getStepStatus(demande.id, index);
                        const isClickable = step.id <= 2; // Only steps 1 and 2 are clickable
                        
                        return (
                          <div 
                            key={step.id}
                            className={`p-4 rounded-lg border-2 transition-all duration-200 ${
                              isClickable ? 'cursor-pointer hover:shadow-md' : 'cursor-not-allowed opacity-75'
                            } ${getStepColor(status)}`}
                            onClick={() => isClickable && handleStepClick(demande.id, step.id)}
                          >
                            <div className="flex items-center justify-between mb-2">
                              <div className="flex items-center">
                                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium mr-3 ${
                                  status === 'completed' ? 'bg-green-600 text-white' :
                                  status === 'in_progress' ? 'bg-yellow-600 text-white' :
                                  'bg-red-600 text-white'
                                }`}>
                                  {step.id}
                                </div>
                                <span className="font-medium">{step.label}</span>
                              </div>
                              {isClickable && (
                                <ChevronRight className="h-4 w-4" />
                              )}
                            </div>
                            <div className="text-sm">
                              Statut: {getStepStatusText(status, demande.id, index)}
                            </div>
                            {!isClickable && step.id > 2 && (
                              <div className="text-xs mt-1 opacity-75">
                                Géré par l'administration
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Completion Notification Modal */}
      {completionNotificationVisible && (
        <CompletionNotification
          demandeId={completionNotificationVisible}
          isVisible={true}
          onClose={handleCloseCompletionNotification}
        />
      )}
    </DashboardLayout>
  );
};

export default MesCreations; 