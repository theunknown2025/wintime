import React, { useState, useEffect } from 'react';
import { User } from '../../../utils/userService';
import AssistantDashboardLayout from '../DashboardLayout';
import { Button } from '../../ui/button';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '../../ui/table';
import { supabase } from '../../../utils/supabaseClient';
import { 
  CreationDenomination,
  CreationDocumentsJuridique,
  CreationEnregistrementFiscale,
  CreationImmatriculation,
  CreationPublicationsLegales,
  CreationFinalisation
} from '../../admin/creations';

interface Demande {
  id: string;
  user_id: string;
  forme_juridique: string;
  structure: string;
  city: string;
  created_at: string;
  timeframe?: string;
  status?: string;
  step?: string;
  capital_social?: number;
}

interface DemandeWithUser extends Demande {
  users: {
    first_name: string;
    last_name: string;
    phone: string;
    address: string;
  }
}

interface CréationProps {
  user: User;
  onLogout: () => void;
}

const creationSteps = [
  { id: 1, label: 'Dénomination' },
  { id: 2, label: 'Documents Juridique' },
  { id: 3, label: 'Immatriculation' },
  { id: 4, label: 'dépot' },
  { id: 5, label: 'Publication Légales' },
  { id: 6, label: 'Finalisation' }
];

const Création: React.FC<CréationProps> = ({ user, onLogout }) => {
  const [demandes, setDemandes] = useState<DemandeWithUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('creation_ready');
  const [activeDemandeId, setActiveDemandeId] = useState<string | null>(null);
  const [currentStep, setCurrentStep] = useState(1);
  const [showStepDetails, setShowStepDetails] = useState(false);
  const [stepCompletionStatus, setStepCompletionStatus] = useState<{[key: string]: number[]}>({});

  const fetchDemandes = async () => {
    try {
      setLoading(true);
      
      const { data, error } = await supabase
        .from('demandes')
        .select(`
          id,
          user_id,
          forme_juridique,
          structure,
          city,
          created_at,
          status,
          step,
          users!demandes_user_id_fkey(
            first_name,
            last_name,
            phone,
            address
          )
        `)
        .order('created_at', { ascending: false });
      
      if (error) {
        throw error;
      }

      // Transform data to ensure correct typing
      const transformedData = data.map((item: any) => ({
        id: item.id,
        user_id: item.user_id,
        forme_juridique: item.forme_juridique,
        structure: item.structure,
        city: item.city,
        created_at: item.created_at,
        status: item.status,
        step: item.step || "1",
        users: {
          first_name: item.users.first_name,
          last_name: item.users.last_name,
          phone: item.users.phone,
          address: item.users.address
        }
      }));
      
      setDemandes(transformedData);
      
      // Fetch step completion status for all demandes
      await fetchStepCompletionStatus(transformedData.map(d => d.id));
      
      setLoading(false);
    } catch (error) {
      console.error("Error fetching demandes:", error);
      setLoading(false);
    }
  };

  const fetchStepCompletionStatus = async (demandeIds: string[]) => {
    try {
      const completionStatus: {[key: string]: number[]} = {};
      
      for (const demandeId of demandeIds) {
        // Check each step's completion with detailed status
        // 0 = Red (nothing), 1 = Yellow (partial), 2 = Green (complete)
        
        const stepStatuses = await Promise.all([
          // Step 1: Denomination
          checkDenominationStatus(demandeId),
          // Step 2: Documents Juridique  
          checkDocumentsJuridiqueStatus(demandeId),
          // Step 3: Enregistrement Fiscale
          checkEnregistrementFiscaleStatus(demandeId),
          // Step 4: Immatriculation
          checkImmatriculationStatus(demandeId),
          // Step 5: Publications Legales
          checkPublicationsLegalesStatus(demandeId),
          // Step 6: Finalisation
          checkFinalisationStatus(demandeId),
        ]);

        completionStatus[demandeId] = stepStatuses;
      }
      
      setStepCompletionStatus(completionStatus);
    } catch (error) {
      console.error("Error fetching step completion status:", error);
    }
  };

  // Step 1: Check denomination status
  const checkDenominationStatus = async (demandeId: string): Promise<number> => {
    try {
      const { data, error } = await supabase
        .from('denomination')
        .select('denomination_sociale, ice, certificat_negatif_url')
        .eq('demande_id', demandeId)
        .single();
      
      if (error && error.code !== 'PGRST116') return 0; // Red - nothing
      if (!data) return 0; // Red - nothing
      
      // Check if all required fields are filled
      const hasMainDenomination = data.denomination_sociale && data.denomination_sociale.trim() !== '';
      const hasIce = data.ice && data.ice.trim() !== '';
      const hasCertificat = data.certificat_negatif_url && data.certificat_negatif_url.trim() !== '';
      
      const filledFields = [hasMainDenomination, hasIce, hasCertificat].filter(Boolean).length;
      
      if (filledFields >= 2) return 2; // Green - mostly complete
      if (filledFields >= 1) return 1; // Yellow - partial
      return 0; // Red - nothing
    } catch (error) {
      return 0;
    }
  };

  // Step 2: Check documents juridique status
  const checkDocumentsJuridiqueStatus = async (demandeId: string): Promise<number> => {
    try {
      const { data, error } = await supabase
        .from('documents_juridique')
        .select('statuts_url, contrat_domiciliation_url, pv_sas_sasau_url, mandat_url, statuts_processed')
        .eq('demande_id', demandeId)
        .single();
      
      if (error && error.code !== 'PGRST116') {
        // PGRST116 means no rows found, which is expected for some cases
        return 0; // Red - nothing
      }
      
      if (!data) return 0; // Red - nothing
      
      // Count available documents
      const documents = [
        data.statuts_url,
        data.contrat_domiciliation_url, 
        data.pv_sas_sasau_url,
        data.mandat_url
      ].filter(url => url && url.trim() !== '');
      
      if (documents.length >= 3 && data.statuts_processed) return 2; // Green - most documents ready
      if (documents.length >= 1) return 1; // Yellow - some documents
      return 0; // Red - no documents
    } catch (error) {
      return 0;
    }
  };

  // Step 3: Check enregistrement fiscale status
  const checkEnregistrementFiscaleStatus = async (demandeId: string): Promise<number> => {
    try {
      const { data, error } = await supabase
        .from('enregistrement_fiscale')
        .select('quittance_file_url, contrat_domiciliation_file_url')
        .eq('demande_id', demandeId)
        .single();
      
      if (error && error.code !== 'PGRST116') return 0; // Red - nothing
      if (!data) return 0; // Red - nothing
      
      const hasQuittance = data.quittance_file_url && data.quittance_file_url.trim() !== '';
      const hasContrat = data.contrat_domiciliation_file_url && data.contrat_domiciliation_file_url.trim() !== '';
      
      const filledFields = [hasQuittance, hasContrat].filter(Boolean).length;
      
      if (filledFields >= 2) return 2; // Green - both files uploaded
      if (filledFields >= 1) return 1; // Yellow - partial files
      return 0; // Red - no files
    } catch (error) {
      return 0;
    }
  };

  // Step 4: Check immatriculation status
  const checkImmatriculationStatus = async (demandeId: string): Promise<number> => {
    try {
      const { data, error } = await supabase
        .from('immatriculation')
        .select('date_depot, numero_immatriculation, extrait_kbis_file_url')
        .eq('demande_id', demandeId)
        .single();
      
      if (error && error.code !== 'PGRST116') return 0; // Red - nothing
      if (!data) return 0; // Red - nothing
      
      const hasDate = data.date_depot;
      const hasNumero = data.numero_immatriculation && data.numero_immatriculation.trim() !== '';
      const hasKbis = data.extrait_kbis_file_url && data.extrait_kbis_file_url.trim() !== '';
      
      const filledFields = [hasDate, hasNumero, hasKbis].filter(Boolean).length;
      
      if (filledFields >= 2) return 2; // Green - mostly complete
      if (filledFields >= 1) return 1; // Yellow - partial
      return 0; // Red - nothing
    } catch (error) {
      return 0;
    }
  };

  // Step 5: Check publications legales status
  const checkPublicationsLegalesStatus = async (demandeId: string): Promise<number> => {
    try {
      const { data, error } = await supabase
        .from('publications_legales')
        .select('numero_journal, date_publication_journal, annonce_journal_file_url, numero_bulletin, date_publication_bulletin, annonce_bulletin_file_url')
        .eq('demande_id', demandeId)
        .maybeSingle();
      
      if (error && error.code !== 'PGRST116') {
        console.error('Error fetching publications legales data:', error);
        return 0; // Red - nothing
      }
      if (!data) return 0; // Red - nothing
      
      // Check journal publication data
      const hasJournalNumero = data.numero_journal && data.numero_journal.trim() !== '';
      const hasJournalDate = data.date_publication_journal;
      const hasJournalFile = data.annonce_journal_file_url && data.annonce_journal_file_url.trim() !== '';
      
      // Check bulletin publication data
      const hasBulletinNumero = data.numero_bulletin && data.numero_bulletin.trim() !== '';
      const hasBulletinDate = data.date_publication_bulletin;
      const hasBulletinFile = data.annonce_bulletin_file_url && data.annonce_bulletin_file_url.trim() !== '';
      
      const journalFields = [hasJournalNumero, hasJournalDate, hasJournalFile].filter(Boolean).length;
      const bulletinFields = [hasBulletinNumero, hasBulletinDate, hasBulletinFile].filter(Boolean).length;
      
      // Green if both publications have at least 2 fields, or one is complete (3 fields)
      if ((journalFields >= 2 && bulletinFields >= 2) || journalFields >= 3 || bulletinFields >= 3) {
        return 2; // Green - mostly complete
      }
      // Yellow if either publication has some data
      if (journalFields >= 1 || bulletinFields >= 1) {
        return 1; // Yellow - partial
      }
      return 0; // Red - nothing
    } catch (error) {
      console.error('Error in checkPublicationsLegalesStatus:', error);
      return 0;
    }
  };

  // Step 6: Check finalisation status
  const checkFinalisationStatus = async (demandeId: string): Promise<number> => {
    try {
      const { data, error } = await supabase
        .from('finalisation')
        .select('modele_j_file_url, attestation_tp_file_url, bulletin_notification_file_url, affiliation_cnss_file_url, numero_tp, identifiant_fiscal, numero_cnss, date_finalisation')
        .eq('demande_id', demandeId)
        .single();
      
      if (error && error.code !== 'PGRST116') return 0; // Red - nothing
      if (!data) return 0; // Red - nothing
      
      // Check for uploaded documents
      const hasModeleJ = data.modele_j_file_url && data.modele_j_file_url.trim() !== '';
      const hasAttestationTp = data.attestation_tp_file_url && data.attestation_tp_file_url.trim() !== '';
      const hasBulletinNotification = data.bulletin_notification_file_url && data.bulletin_notification_file_url.trim() !== '';
      const hasAffiliationCnss = data.affiliation_cnss_file_url && data.affiliation_cnss_file_url.trim() !== '';
      
      // Check for administrative information
      const hasNumeroTp = data.numero_tp && data.numero_tp.trim() !== '';
      const hasIdentifiantFiscal = data.identifiant_fiscal && data.identifiant_fiscal.trim() !== '';
      const hasNumeroCnss = data.numero_cnss && data.numero_cnss.trim() !== '';
      const hasDateFinalisation = data.date_finalisation;
      
      // Count documents and administrative info
      const documentsCount = [hasModeleJ, hasAttestationTp, hasBulletinNotification, hasAffiliationCnss].filter(Boolean).length;
      const adminInfoCount = [hasNumeroTp, hasIdentifiantFiscal, hasNumeroCnss, hasDateFinalisation].filter(Boolean).length;
      
      // Status logic:
      // Green: 3+ documents OR 2+ documents + 2+ admin info
      // Yellow: 1+ documents OR 2+ admin info
      // Red: nothing
      
      if (documentsCount >= 3 || (documentsCount >= 2 && adminInfoCount >= 2)) {
        return 2; // Green - mostly complete
      } else if (documentsCount >= 1 || adminInfoCount >= 2) {
        return 1; // Yellow - partial
      } else {
        return 0; // Red - nothing
      }
    } catch (error) {
      return 0;
    }
  };

  useEffect(() => {
    fetchDemandes();
  }, []);

  const handleStartCreation = async (demandeId: string) => {
    try {
      // If it's already active, toggle it off
      if (activeDemandeId === demandeId) {
        setActiveDemandeId(null);
        setShowStepDetails(false);
        return;
      }

      // Set the active demande
      setActiveDemandeId(demandeId);
      
      // Find the current demande and set the current step
      const demande = demandes.find(d => d.id === demandeId);
      if (demande && demande.step) {
        setCurrentStep(parseInt(demande.step));
      } else {
        setCurrentStep(1);
      }

      // Update demande status to "in_progress" if it's not already
      if (demande && demande.status !== 'in_progress') {
        const { error } = await supabase
          .from('demandes')
          .update({ 
            status: 'in_progress',
            step: "1"
          })
          .eq('id', demandeId);
        
        if (error) throw error;
        
        // Update local state
        setDemandes(prev => 
          prev.map(d => 
            d.id === demandeId 
              ? { ...d, status: 'in_progress', step: "1" } 
              : d
          )
        );
      }
    } catch (error) {
      console.error("Error starting creation:", error);
      alert("Erreur lors du démarrage de la création");
    }
  };

  const handleStepChange = async (demandeId: string, step: number) => {
    try {
      // Update the step in the database
      const { error } = await supabase
        .from('demandes')
        .update({ step: step.toString() })
        .eq('id', demandeId);
      
      if (error) throw error;
      
      // Update local state
      setCurrentStep(step);
      setDemandes(prev => 
        prev.map(d => 
          d.id === demandeId 
            ? { ...d, step: step.toString() } 
            : d
        )
      );

      // Show the step details view
      setShowStepDetails(true);
    } catch (error) {
      console.error("Error updating step:", error);
    }
  };

  const handleStepSave = async () => {
    // Refresh the data by calling fetchDemandes again
    await fetchDemandes();
    
    // Automatically advance to the next step if not on the last step
    if (currentStep < 6 && activeDemandeId) {
      const nextStep = currentStep + 1;
      await handleStepChange(activeDemandeId, nextStep);
    } else {
      // Go back to step view if on the last step
      setShowStepDetails(false);
    }
  };

  const handleCompleteCreation = async (demandeId: string) => {
    try {
      const confirmed = window.confirm(
        "Êtes-vous sûr de vouloir achever cette création ? L'utilisateur sera notifié et pourra télécharger tous ses documents (sauf les documents juridiques)."
      );
      
      if (!confirmed) return;

      // Update demande status to "completed"
      const { error } = await supabase
        .from('demandes')
        .update({ 
          status: 'completed',
          updated_at: new Date().toISOString()
        })
        .eq('id', demandeId);

      if (error) throw error;

      // Update local state
      setDemandes(prev => 
        prev.map(d => 
          d.id === demandeId 
            ? { ...d, status: 'completed', updated_at: new Date().toISOString() }
            : d
        )
      );

      // Create a completion notification for the user
      const demande = demandes.find(d => d.id === demandeId);
      if (demande) {
        const { error: notificationError } = await supabase
          .from('creation_notifications')
          .insert({
            demande_id: demandeId,
            user_id: demande.user_id,
            type: 'creation_completed',
            title: 'Création terminée !',
            message: 'Votre création d\'entreprise est maintenant terminée. Vous pouvez télécharger tous vos documents finaux.',
            is_read: false,
            created_at: new Date().toISOString()
          });

        // Don't fail if notification table doesn't exist yet
        if (notificationError && notificationError.message && !notificationError.message.includes('does not exist')) {
          console.error('Error creating notification:', notificationError);
        }
      }

      alert('Création achevée avec succès ! L\'utilisateur sera notifié.');
    } catch (error) {
      console.error("Error completing creation:", error);
      alert('Erreur lors de l\'achèvement de la création. Veuillez réessayer.');
    }
  };

  // Filter demandes based on status if needed
  const filteredDemandes = statusFilter === 'all'
    ? demandes
    : statusFilter === 'creation_ready'
    ? demandes.filter(demande => demande.status === 'approved' || demande.status === 'in_progress')
    : demandes.filter(demande => demande.status === statusFilter);

  // Get the active demande
  const activeDemande = demandes.find(d => d.id === activeDemandeId);

  return (
    <AssistantDashboardLayout user={user} onLogout={onLogout}>
      <div className="bg-white rounded-lg shadow-sm p-6">
        <h1 className="text-2xl font-bold text-gray-800 mb-6">Gestion des Créations</h1>
        
        {/* Show step details when a specific step is selected */}
        {activeDemandeId && showStepDetails && activeDemande ? (
          <div>
            <button 
              onClick={() => setShowStepDetails(false)}
              className="flex items-center text-blue-600 mb-4 hover:text-blue-800 transition-colors"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-1" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M9.707 14.707a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 1.414L7.414 9H15a1 1 0 110 2H7.414l2.293 2.293a1 1 0 010 1.414z" clipRule="evenodd" />
              </svg>
              Retour à la liste des étapes
            </button>
            
            {currentStep === 1 && (
              <CreationDenomination 
                demandeId={activeDemande.id} 
                onSave={handleStepSave}
                onBack={() => setShowStepDetails(false)}
              />
            )}
            
            {currentStep === 2 && (
              <CreationDocumentsJuridique 
                demandeId={activeDemande.id} 
                onSave={handleStepSave}
                onBack={() => setShowStepDetails(false)}
              />
            )}
            
            {currentStep === 3 && (
              <CreationEnregistrementFiscale 
                demandeId={activeDemande.id} 
                onSave={handleStepSave}
                onBack={() => setShowStepDetails(false)}
              />
            )}
            
            {currentStep === 4 && (
              <CreationImmatriculation 
                demandeId={activeDemande.id} 
                onSave={handleStepSave}
                onBack={() => setShowStepDetails(false)}
              />
            )}
            
            {currentStep === 5 && (
              <CreationPublicationsLegales 
                demandeId={activeDemande.id} 
                onSave={handleStepSave}
                onBack={() => setShowStepDetails(false)}
              />
            )}
            
            {currentStep === 6 && (
              <CreationFinalisation 
                demandeId={activeDemande.id} 
                onSave={handleStepSave}
                onBack={() => setShowStepDetails(false)}
              />
            )}
          </div>
        ) : (
          <>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-semibold text-gray-700">Liste des demandes</h2>
              
              <div className="flex space-x-2">
                <select 
                  className="border rounded-md px-3 py-1 text-sm bg-white"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="creation_ready">Prêtes pour création</option>
                  <option value="all">Tous les statuts</option>
                  <option value="pending">En attente</option>
                  <option value="approved">Approuvées uniquement</option>
                  <option value="in_progress">En cours uniquement</option>
                  <option value="completed">Terminées</option>
                </select>
              </div>
            </div>
            
            {loading ? (
              <div className="flex justify-center py-8">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
              </div>
            ) : filteredDemandes.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                Aucune demande trouvée avec le filtre sélectionné.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[80px]">ID</TableHead>
                      <TableHead>Nom</TableHead>
                      <TableHead>Prénom</TableHead>
                      <TableHead>Tél</TableHead>
                      <TableHead>Adresse</TableHead>
                      <TableHead>Forme Juridique</TableHead>
                      <TableHead>Structure</TableHead>
                      <TableHead>Ville</TableHead>
                      <TableHead>Statut</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredDemandes.map((demande) => (
                      <React.Fragment key={demande.id}>
                        <TableRow>
                          <TableCell className="font-medium">{demande.id}</TableCell>
                          <TableCell>{demande.users.first_name}</TableCell>
                          <TableCell>{demande.users.last_name}</TableCell>
                          <TableCell>{demande.users.phone}</TableCell>
                          <TableCell>{demande.users.address}</TableCell>
                          <TableCell>{demande.forme_juridique}</TableCell>
                          <TableCell>{demande.structure}</TableCell>
                          <TableCell>{demande.city}</TableCell>
                          <TableCell>
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                              demande.status === 'approved' 
                                ? 'bg-green-100 text-green-800' 
                                : demande.status === 'in_progress'
                                ? 'bg-blue-100 text-blue-800'
                                : demande.status === 'pending'
                                ? 'bg-yellow-100 text-yellow-800'
                                : demande.status === 'completed'
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-gray-100 text-gray-800'
                            }`}>
                              {demande.status === 'approved' 
                                ? 'Approuvée' 
                                : demande.status === 'in_progress'
                                ? 'En création'
                                : demande.status === 'pending'
                                ? 'En attente'
                                : demande.status === 'completed'
                                ? 'Terminée'
                                : demande.status || 'Non défini'
                              }
                            </span>
                          </TableCell>
                          <TableCell className="text-right">
                            <Button 
                              onClick={() => handleStartCreation(demande.id)}
                              variant={activeDemandeId === demande.id ? "outline" : "default"}
                              size="sm"
                              className={activeDemandeId === demande.id ? "" : "bg-green-600 hover:bg-green-700"}
                            >
                              {activeDemandeId === demande.id 
                                ? 'Masquer les étapes' 
                                : demande.status === 'approved'
                                ? 'Commencer la création'
                                : 'Continuer la création'
                              }
                            </Button>
                          </TableCell>
                        </TableRow>
                        
                        {/* Progress bar row - shown only for the active demande */}
                        {activeDemandeId === demande.id && !showStepDetails && (
                          <TableRow>
                            <TableCell colSpan={10} className="bg-gray-50 p-4">
                              <div className="space-y-4">
                                <div className="flex justify-between items-center">
                                  <h3 className="font-medium text-gray-700">Progression de la création</h3>
                                  <span className="text-sm text-gray-500">
                                    {stepCompletionStatus[demande.id]?.filter(status => status === 2).length || 0}/6 étapes complétées
                                  </span>
                                </div>
                                
                                {/* Status Legend */}
                                <div className="flex items-center justify-center space-x-4 text-xs">
                                  <div className="flex items-center space-x-1">
                                    <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                                    <span className="text-gray-600">Rien fourni</span>
                                  </div>
                                  <div className="flex items-center space-x-1">
                                    <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
                                    <span className="text-gray-600">Partiellement</span>
                                  </div>
                                  <div className="flex items-center space-x-1">
                                    <div className="w-3 h-3 bg-green-600 rounded-full"></div>
                                    <span className="text-gray-600">Complet</span>
                                  </div>
                                </div>
                                
                                {/* Progress bar */}
                                <div className="relative">
                                  <div className="overflow-hidden h-3 text-xs flex rounded bg-gray-200">
                                    <div 
                                      className="shadow-none flex flex-col text-center whitespace-nowrap text-white justify-center bg-gradient-to-r from-green-600 to-green-700 transition-all duration-500"
                                      style={{ width: `${((stepCompletionStatus[demande.id]?.filter(status => status === 2).length || 0) / 6) * 100}%` }}
                                    ></div>
                                  </div>
                                  
                                  {/* Step indicators */}
                                  <div className="flex justify-between mt-2">
                                    {creationSteps.map((step, index) => {
                                      const stepStatus = stepCompletionStatus[demande.id]?.[index] || 0; // 0=red, 1=yellow, 2=green
                                      const isCurrent = parseInt(demande.step || "1") === step.id;
                                      const isAccessible = parseInt(demande.step || "1") >= step.id;
                                      
                                      // Determine colors based on status
                                      let bgColor = '';
                                      let textColor = '';
                                      let borderColor = '';
                                      
                                      if (stepStatus === 2) {
                                        // Green - Complete
                                        bgColor = 'bg-green-600';
                                        textColor = 'text-white';
                                        borderColor = '';
                                      } else if (stepStatus === 1) {
                                        // Yellow - Partial
                                        bgColor = 'bg-yellow-500';
                                        textColor = 'text-white';
                                        borderColor = '';
                                      } else if (stepStatus === 0 && isAccessible) {
                                        // Red - Nothing (but accessible)
                                        bgColor = 'bg-red-500';
                                        textColor = 'text-white';
                                        borderColor = '';
                                      } else if (isCurrent) {
                                        // Current step - green
                                        bgColor = 'bg-green-600';
                                        textColor = 'text-white';
                                        borderColor = '';
                                      } else if (isAccessible) {
                                        // Accessible but not started - Light green
                                        bgColor = 'bg-green-100';
                                        textColor = 'text-green-600';
                                        borderColor = 'border-2 border-green-300';
                                      } else {
                                        // Not accessible - Gray
                                        bgColor = 'bg-gray-200';
                                        textColor = 'text-gray-500';
                                        borderColor = '';
                                      }
                                      
                                      return (
                                        <div 
                                          key={step.id} 
                                          className="flex flex-col items-center group cursor-pointer"
                                          onClick={() => handleStepChange(demande.id, step.id)}
                                        >
                                          <div 
                                            className={`w-10 h-10 flex items-center justify-center rounded-full text-sm font-medium transition-all duration-200 ${bgColor} ${textColor} ${borderColor} shadow-lg group-hover:shadow-xl`}
                                          >
                                            {stepStatus === 2 ? (
                                              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                                                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                              </svg>
                                            ) : stepStatus === 1 ? (
                                              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                                                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-11a1 1 0 10-2 0v2H7a1 1 0 100 2h2v2a1 1 0 102 0v-2h2a1 1 0 100-2h-2V7z" clipRule="evenodd" />
                                              </svg>
                                            ) : stepStatus === 0 && isAccessible ? (
                                              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                                                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                                              </svg>
                                            ) : (
                                              step.id
                                            )}
                                          </div>
                                          <span className={`text-xs mt-1 text-center transition-colors ${
                                            stepStatus === 2
                                              ? 'text-green-600 font-medium'
                                              : stepStatus === 1
                                              ? 'text-yellow-600 font-medium'
                                              : stepStatus === 0 && isAccessible
                                              ? 'text-red-600 font-medium'
                                              : isCurrent
                                              ? 'text-green-600 font-medium' 
                                              : isAccessible
                                              ? 'text-green-400'
                                              : 'text-gray-600'
                                          }`}>
                                            {step.label}
                                          </span>
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                                
                                {/* Step navigation and completion */}
                                <div className="flex justify-between">
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    disabled={parseInt(demande.step || "1") <= 1}
                                    onClick={() => handleStepChange(demande.id, parseInt(demande.step || "1") - 1)}
                                  >
                                    Étape précédente
                                  </Button>
                                  
                                  <div className="flex space-x-3">
                                    {/* Show completion button when all steps are green */}
                                    {stepCompletionStatus[demande.id]?.every(status => status === 2) && 
                                     demande.status !== 'completed' && (
                                      <Button
                                        variant="default"
                                        size="sm"
                                        onClick={() => handleCompleteCreation(demande.id)}
                                        className="bg-green-600 hover:bg-green-700 text-white"
                                      >
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                        </svg>
                                        Achever la création
                                      </Button>
                                    )}
                                    
                                    <Button
                                      variant="default"
                                      size="sm"
                                      disabled={parseInt(demande.step || "1") >= 6}
                                      onClick={() => handleStepChange(demande.id, parseInt(demande.step || "1") + 1)}
                                      className="bg-green-600 hover:bg-green-700 text-white"
                                    >
                                      Étape suivante
                                    </Button>
                                  </div>
                                </div>
                              </div>
                            </TableCell>
                          </TableRow>
                        )}
                      </React.Fragment>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </>
        )}
      </div>
    </AssistantDashboardLayout>
  );
};

export default Création;
