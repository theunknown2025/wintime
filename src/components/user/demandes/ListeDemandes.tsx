import React, { useState, useEffect } from 'react';
import { User } from '../../../utils/userService';
import { demandeService, DemandeStep1 } from '../../../utils/demandeService';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { FileText, Clock, CheckCircle, X, AlertCircle, ArrowRight, Plus, Eye, Trash2 } from 'lucide-react';
import { supabase } from '../../../utils/supabaseClient';
import { deleteSecteurActivite } from '../../../services/secteurActiviteService';
import { deleteSarlauAssocie } from '../../../services/sarlauService';
import { deleteSasauActionnaire } from '../../../services/sasauService';
import { deleteSarlGerance } from '../../../services/sarlGeranceService';
import { deleteSasGerance } from '../../../services/sasGeranceService';
import ProgressHandler from './ProgressHandler';
import DemandeDetailsModal from './DemandeDetailsModal';

interface ListeDemandesProps {
  user: User;
  onNewDemande?: () => void;
  onEditDemande?: (demandeId: string) => void;
  onContinueDemande?: (demandeId: string) => void;
}

const statusLabels: Record<string, { label: string, color: string, icon: React.ReactNode }> = {
  'draft': { 
    label: 'Brouillon', 
    color: 'bg-yellow-100 text-yellow-800', 
    icon: <Clock className="h-4 w-4" /> 
  },
  'submitted': { 
    label: 'Soumise', 
    color: 'bg-green-100 text-green-800', 
    icon: <CheckCircle className="h-4 w-4" /> 
  },
  'approved': { 
    label: 'Approuvée', 
    color: 'bg-emerald-100 text-emerald-800', 
    icon: <CheckCircle className="h-4 w-4" /> 
  },
  'cancelled': { 
    label: 'Annulée', 
    color: 'bg-red-100 text-red-800', 
    icon: <X className="h-4 w-4" /> 
  },
  'in_progress': { 
    label: 'En traitement', 
    color: 'bg-blue-100 text-blue-800', 
    icon: <Clock className="h-4 w-4" /> 
  },
  'completed': { 
    label: 'Terminée', 
    color: 'bg-blue-100 text-blue-800', 
    icon: <CheckCircle className="h-4 w-4" /> 
  }
};

const formeJuridiqueLabels: Record<string, string> = {
  'sas': 'SAS',
  'sarl': 'SARL',
  'sa': 'SA',
  'sci': 'SCI',
  'succursale': 'Succursale'
};

const structureLabels: Record<string, string> = {
  'seul': 'Seul',
  'plusieurs': 'Plusieurs'
};

const ListeDemandes: React.FC<ListeDemandesProps> = ({ user, onNewDemande, onEditDemande, onContinueDemande }) => {
  const [demandes, setDemandes] = useState<DemandeStep1[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedDemandeId, setSelectedDemandeId] = useState<string | null>(null);
  const [showDisplayModal, setShowDisplayModal] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);

  useEffect(() => {
    const fetchDemandes = async () => {
      try {
        if (!user.id) {
          setError('ID utilisateur non défini');
          setLoading(false);
          return;
        }

        setLoading(true);
        const { demandes: fetchedDemandes, error } = await demandeService.getUserDemandes(user.id);
        
        if (error) {
          console.error('Error fetching demandes:', error);
          setError(error.message || 'Impossible de charger vos demandes');
          return;
        }

        setDemandes(fetchedDemandes);
      } catch (err) {
        console.error('Error in fetchDemandes:', err);
        setError('Une erreur est survenue lors du chargement de vos demandes');
      } finally {
        setLoading(false);
      }
    };

    if (user && user.id) {
      fetchDemandes();
    } else {
      setLoading(false);
    }
  }, [user]);

  const handleContinueDemande = (demandeId: string) => {
    console.log('🔵 [ListeDemandes] handleContinueDemande called with ID:', demandeId);
    // Navigate to nouvelle demande view to continue the existing demande
    if (onContinueDemande) {
      onContinueDemande(demandeId);
    } else if (onNewDemande) {
      // Fallback to new demande if onContinueDemande is not provided
      onNewDemande();
    }
  };

  const handleEditDemandeClick = (demandeId: string) => {
    console.log('🟢 [ListeDemandes] handleEditDemandeClick called with ID:', demandeId);
    // Navigate to nouvelle demande view to edit the submitted demande
    if (onEditDemande) {
      onEditDemande(demandeId);
    } else if (onNewDemande) {
      // Fallback to new demande if onEditDemande is not provided
      onNewDemande();
    }
  };

  const handleDisplayDemande = (demandeId: string) => {
    setSelectedDemandeId(demandeId);
    setShowDisplayModal(true);
  };

  const closeDisplayModal = () => {
    setShowDisplayModal(false);
    setSelectedDemandeId(null);
  };

  /**
   * Comprehensive delete function that removes all related data for a demande
   */
  const deleteDemandeCompletely = async (demandeId: string): Promise<{ success: boolean; error?: string }> => {
    try {
      // First, get the demande details to know what type of data to delete
      const { demande, error: fetchError } = await demandeService.getDemandeById(demandeId);
      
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

  const handleDeleteDemande = async (demandeId: string, demandeName: string) => {
    if (!window.confirm(`Êtes-vous sûr de vouloir supprimer la demande "${demandeName}" ? Cette action est irréversible et supprimera toutes les données associées.`)) {
      return;
    }

    setDeleting(demandeId);

    try {
      // Perform comprehensive deletion
      const { success, error: deleteError } = await deleteDemandeCompletely(demandeId);

      if (!success) {
        throw new Error(deleteError || 'Erreur lors de la suppression');
      }

      // Remove from local state for immediate UI feedback
      setDemandes(prev => prev.filter(d => d.id !== demandeId));
      
      alert('Demande supprimée avec succès');
      
    } catch (err) {
      console.error('Error deleting demande:', err);
      const errorMessage = err instanceof Error ? err.message : 'Erreur lors de la suppression de la demande';
      alert(errorMessage);
      
      // Refresh the list in case of error to ensure UI consistency
      try {
        const { demandes: refreshedDemandes, error } = await demandeService.getUserDemandes(user.id!);
        if (!error) {
          setDemandes(refreshedDemandes);
        }
      } catch (refreshError) {
        console.error('Error refreshing demandes list:', refreshError);
      }
    } finally {
      setDeleting(null);
    }
  };

  const handleNewDemande = () => {
    // Start a completely new demande
    if (onNewDemande) {
      onNewDemande();
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 p-4 rounded-lg">
        <div className="flex items-start">
          <AlertCircle className="h-5 w-5 text-red-500 mt-0.5 mr-3" />
          <p className="text-red-700">{error}</p>
        </div>
      </div>
    );
  }

  if (demandes.length === 0) {
    return (
      <div className="bg-gray-50 rounded-lg p-8 text-center">
        <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-gray-900">Aucune demande trouvée</h3>
        <p className="mt-2 text-gray-500 mb-6">
          Vous n'avez pas encore créé de demande. Commencez dès maintenant !
        </p>
        <button
          onClick={handleNewDemande}
          className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
        >
          <Plus className="h-4 w-4 mr-2" />
          Créer ma première demande
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Table Header */}
      <div className="bg-white shadow overflow-hidden sm:rounded-lg">
        <div className="px-4 py-5 sm:px-6 border-b border-gray-200">
          <h3 className="text-lg leading-6 font-medium text-gray-900">
            Mes Demandes
          </h3>
          <p className="mt-1 max-w-2xl text-sm text-gray-500">
            Gérez vos demandes de création d'entreprise
          </p>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Demande
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Statut
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Progression
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Date de création
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Rendez-vous
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {demandes.map((demande) => {
                const status = statusLabels[demande.status || 'draft'];
                const demandeName = `${formeJuridiqueLabels[demande.forme_juridique] || demande.forme_juridique}${demande.structure ? ` (${structureLabels[demande.structure] || demande.structure})` : ''}`;
                
                return (
                  <tr key={demande.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-10 w-10">
                          <FileText className="h-6 w-6 text-gray-400" />
                        </div>
                        <div className="ml-4">
                          <div className="flex items-center gap-2">
                          <div className="text-sm font-medium text-gray-900">
                            {demandeName}
                            </div>
                            {demande.demande_type === 'fast' && (
                              <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-orange-100 text-orange-800">
                                Fast
                              </span>
                            )}
                          </div>
                          <div className="text-sm text-gray-500">
                            {demande.city || 'Ville non spécifiée'}
                          </div>
                        </div>
                      </div>
                    </td>
                    
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium flex items-center w-fit ${status.color}`}>
                        {status.icon}
                        <span className="ml-1">{status.label}</span>
                      </span>
                    </td>
                    
                    <td className="px-6 py-4 whitespace-nowrap">
                      <ProgressHandler demandeId={demande.id as string} />
                    </td>
                    
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {demande.created_at && format(new Date(demande.created_at), 'dd/MM/yyyy', { locale: fr })}
                    </td>
                    
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {demande.meeting_date ? (
                        format(new Date(demande.meeting_date), 'dd/MM/yyyy à HH:mm', { locale: fr })
                      ) : (
                        <span className="text-gray-400">Non programmé</span>
                      )}
                    </td>
                    
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex items-center justify-end space-x-2">
                        {/* Display button - visible for non-draft demandes only */}
                        {demande.status !== 'draft' && (
                          <button
                            onClick={() => handleDisplayDemande(demande.id as string)}
                            className="text-blue-600 hover:text-blue-900"
                            title="Afficher les détails"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                        )}

                        {/* Status-specific action buttons */}
                        {(demande.status === 'draft' || demande.status === 'submitted') && (
                          <button
                            onClick={() => {
                              console.log('🎯 [ListeDemandes] Arrow clicked for demande:', {
                                id: demande.id,
                                status: demande.status,
                                forme_juridique: demande.forme_juridique,
                                structure: demande.structure
                              });
                              if (demande.status === 'draft') {
                                handleContinueDemande(demande.id as string);
                              } else {
                                handleEditDemandeClick(demande.id as string);
                              }
                            }}
                            className="text-blue-600 hover:text-blue-900"
                            title={demande.status === 'draft' ? 'Continuer la demande' : 'Modifier la demande'}
                          >
                            <ArrowRight className="h-4 w-4" />
                          </button>
                        )}

                        {/* Delete button */}
                        <button
                          onClick={() => handleDeleteDemande(demande.id as string, demandeName)}
                          disabled={deleting === demande.id}
                          className={`${
                            deleting === demande.id
                              ? 'text-gray-400 cursor-not-allowed'
                              : 'text-red-600 hover:text-red-900'
                          }`}
                          title={deleting === demande.id ? 'Suppression en cours...' : 'Supprimer la demande'}
                        >
                          {deleting === demande.id ? (
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current"></div>
                          ) : (
                            <Trash2 className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Display Modal */}
      {showDisplayModal && selectedDemandeId && (
        <DemandeDetailsModal
          demandeId={selectedDemandeId}
          isOpen={showDisplayModal}
          onClose={closeDisplayModal}
        />
      )}
    </div>
  );
};

export default ListeDemandes; 