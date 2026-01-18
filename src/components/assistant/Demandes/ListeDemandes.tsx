import React, { useState, useEffect } from 'react';
import { User } from '../../../utils/userService';
import { supabase } from '../../../utils/supabaseClient';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { FileText, Clock, CheckCircle, X, AlertCircle, ArrowRight, Eye, Trash2 } from 'lucide-react';
import { DemandeStep1 } from '../../../services/demandeService';
import ProgressHandler from '../../user/demandes/ProgressHandler';
import DemandeDetailsModal from '../../user/demandes/DemandeDetailsModal';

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

const ListeDemandes: React.FC<ListeDemandesProps> = ({ onEditDemande, onContinueDemande }) => {
  const [demandes, setDemandes] = useState<DemandeStep1[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedDemandeId, setSelectedDemandeId] = useState<string | null>(null);
  const [showDisplayModal, setShowDisplayModal] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);

  useEffect(() => {
    fetchDemandes();
  }, []);

  const fetchDemandes = async () => {
    try {
      setLoading(true);
      setError('');

      // Fetch ALL demandes from database (not filtered by user_id)
      const { data: allData, error: allError } = await supabase
        .from('demandes')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (allError) {
        console.error('Error fetching demandes:', allError);
        throw allError;
      }
      
      if (allData && allData.length > 0) {
        // Enrich with user data
        const demandesWithUsers = await Promise.all(
          allData.map(async (demande) => {
            let userData = null;
            
            try {
              const { data: userById } = await supabase
                .from('users')
                .select('first_name, last_name, email, phone')
                .eq('id', demande.user_id)
                .single();
              
              if (userById) {
                userData = userById;
              } else {
                userData = {
                  first_name: 'Utilisateur',
                  last_name: 'Introuvable',
                  email: `user-${demande.user_id?.slice(0, 8) || 'unknown'}@unknown.com`,
                  phone: ''
                };
              }
            } catch (error) {
              console.warn(`Error fetching user data for demande ${demande.id}:`, error);
              userData = {
                first_name: 'Utilisateur',
                last_name: 'Introuvable',
                email: `user-${demande.user_id?.slice(0, 8) || 'unknown'}@unknown.com`,
                phone: ''
              };
            }
            
            return {
              ...demande,
              users: userData
            };
          })
        );
        
        setDemandes(demandesWithUsers as any);
      } else {
        setDemandes([]);
      }
    } catch (err) {
      console.error('Error fetching demandes:', err);
      setError(err instanceof Error ? err.message : 'Une erreur est survenue');
    } finally {
      setLoading(false);
    }
  };

  const handleContinueDemande = (demandeId: string) => {
    if (onContinueDemande) {
      onContinueDemande(demandeId);
    }
  };

  const handleEditDemandeClick = (demandeId: string) => {
    if (onEditDemande) {
      onEditDemande(demandeId);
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

  const handleDeleteDemande = async (demandeId: string) => {
    if (!window.confirm('Êtes-vous sûr de vouloir supprimer cette demande ? Cette action est irréversible.')) {
      return;
    }

    setDeleting(demandeId);

    try {
      const { error: deleteError } = await supabase
        .from('demandes')
        .delete()
        .eq('id', demandeId);

      if (deleteError) {
        throw new Error(deleteError.message);
      }

      setDemandes(prev => prev.filter(d => d.id !== demandeId));
      alert('Demande supprimée avec succès');
    } catch (err) {
      console.error('Error deleting demande:', err);
      const errorMessage = err instanceof Error ? err.message : 'Erreur lors de la suppression de la demande';
      alert(errorMessage);
    } finally {
      setDeleting(null);
    }
  };

  const getFormeJuridiqueDisplay = (formeJuridique: string, structure?: string) => {
    const formeType = formeJuridique?.toLowerCase();
    const structureType = structure?.toLowerCase();

    if (formeType === 'sas') {
      return structureType === 'seul' ? 'SASAU' : 'SAS';
    } else if (formeType === 'sarl') {
      return structureType === 'seul' ? 'SARLAU' : 'SARL';
    }

    return formeJuridiqueLabels[formeType] || formeJuridique;
  };

  const filteredDemandes = demandes.filter(demande => {
    const matchesSearch = 
      !searchTerm ||
      (demande as any).users?.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (demande as any).users?.first_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (demande as any).users?.last_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      demande.forme_juridique?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || demande.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  if (loading) {
    return (
      <div className="flex justify-center items-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-green-500"></div>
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

  return (
    <div className="space-y-6">
      {/* Search and Filter */}
      <div className="flex items-center space-x-4">
        <div className="flex-1 relative">
          <input
            type="text"
            placeholder="Rechercher par email, nom ou forme juridique..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
          />
          <FileText className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
        >
          <option value="all">Tous les statuts</option>
          {Object.entries(statusLabels).map(([key, { label }]) => (
            <option key={key} value={key}>{label}</option>
          ))}
        </select>
      </div>

      {/* Table Header */}
      {filteredDemandes.length === 0 ? (
        <div className="bg-gray-50 rounded-lg p-8 text-center">
          <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900">Aucune demande trouvée</h3>
          <p className="mt-2 text-gray-500">
            {searchTerm || statusFilter !== 'all' 
              ? 'Aucune demande ne correspond à vos critères de recherche'
              : 'Les demandes apparaîtront ici'}
          </p>
        </div>
      ) : (
        <div className="bg-white shadow overflow-hidden sm:rounded-lg">
          <div className="px-4 py-5 sm:px-6 border-b border-gray-200">
            <h3 className="text-lg leading-6 font-medium text-gray-900">
              Toutes les Demandes
            </h3>
            <p className="mt-1 max-w-2xl text-sm text-gray-500">
              Gérez toutes les demandes de création d'entreprise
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
                    Client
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
                {filteredDemandes.map((demande) => {
                  const status = statusLabels[demande.status || 'draft'];
                  const userInfo = (demande as any).users;
                  const demandeName = `${getFormeJuridiqueDisplay(demande.forme_juridique || '', demande.structure)}${demande.structure ? ` (${structureLabels[demande.structure] || demande.structure})` : ''}`;
                  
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
                              {(demande as any).demande_type === 'fast' && (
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
                        <div className="text-sm font-medium text-gray-900">
                          {userInfo?.first_name} {userInfo?.last_name}
                        </div>
                        <div className="text-sm text-gray-500">
                          {userInfo?.email}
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
                            onClick={() => handleDeleteDemande(demande.id as string)}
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
      )}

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

