import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../../utils/supabaseClient';
import { User } from '../../../utils/userService';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { Eye, Search, ChevronDown, ChevronRight, Play, ArrowRight } from 'lucide-react';
import { Button } from '../../ui/button';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '../../ui/table';

/**
 * ListeCreation Component
 * 
 * This component displays the final version of all approved demandes.
 * 
 * Logic:
 * - Shows all approved demandes (status = 'approved')
 * - For each user, displays the latest version:
 *   * If admin has edited the demande, shows the admin-edited version
 *   * If admin hasn't edited, shows the original user version
 * - Visual indicators show whether a demande is admin-edited or original
 * - Allows starting the creation process for any approved demande
 */

interface Demande {
  id: string;
  user_id: string;
  forme_juridique: string;
  structure: string;
  meeting_date: string | null;
  city: string;
  timeframe: string;
  status: string;
  step: string;
  created_at: string;
  updated_at: string;
  capital_social: number | null;
  step7_completed: boolean;
  edited_by: string | null;
  users: {
    first_name: string;
    last_name: string;
    email: string;
    phone: string;
  };
}

interface ListeCreationProps {
  user: User;
}

const ListeCreation: React.FC<ListeCreationProps> = ({ user }) => {
  const navigate = useNavigate();
  const [demandes, setDemandes] = useState<Demande[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedDemandeId, setExpandedDemandeId] = useState<string | null>(null);

  useEffect(() => {
    fetchApprovedDemandes();
  }, []);

  const fetchApprovedDemandes = async () => {
    try {
      setLoading(true);
      
      // Fetch the latest version of each approved OR in_progress demande
      // This query gets the most recent record for each user_id where status is 'approved' or 'in_progress'
      // If admin has edited it, the admin version will be returned; otherwise, the user's version
      const { data: demandesData, error: demandesError } = await supabase
        .rpc('get_latest_creation_ready_demandes');

      if (demandesError) {
        console.log('RPC not available, falling back to manual query');
        
        // Fallback to a more complex query if the RPC doesn't exist
        const { data: allApprovedData, error: fallbackError } = await supabase
          .from('demandes')
          .select(`
            *,
            users (
              first_name,
              last_name,
              email,
              phone
            )
          `)
          .in('status', ['approved', 'in_progress'])
          .order('user_id', { ascending: true })
          .order('updated_at', { ascending: false });

        if (fallbackError) {
          throw fallbackError;
        }

        // Group by user_id and take the latest record for each user
        // Priority: admin-edited versions (edited_by IS NOT NULL) over original versions
        // Use a Map for O(1) lookup instead of findIndex which is O(n)
        const demandeMap = new Map<string, Demande>();
        
        allApprovedData?.forEach((demande: any) => {
          const existing = demandeMap.get(demande.user_id);
          
          if (!existing) {
            // First occurrence for this user_id
            demandeMap.set(demande.user_id, demande);
          } else {
            const existingIsAdminEdited = existing.edited_by !== null;
            const currentIsAdminEdited = demande.edited_by !== null;
            
            // Priority rules:
            // 1. If current is admin-edited and existing is not, replace
            // 2. If both are admin-edited or both are original, take the newer one
            // 3. If existing is admin-edited and current is not, keep existing
            if (currentIsAdminEdited && !existingIsAdminEdited) {
              // Current is admin-edited, existing is not - replace
              demandeMap.set(demande.user_id, demande);
            } else if (!existingIsAdminEdited && !currentIsAdminEdited) {
              // Both are original, take the newer one
              if (new Date(demande.updated_at) > new Date(existing.updated_at)) {
                demandeMap.set(demande.user_id, demande);
              }
            } else if (existingIsAdminEdited && currentIsAdminEdited) {
              // Both are admin-edited, take the newer one
              if (new Date(demande.updated_at) > new Date(existing.updated_at)) {
                demandeMap.set(demande.user_id, demande);
              }
            }
            // If existing is admin-edited and current is not, do nothing (keep existing)
          }
        });
        
        const latestDemandes = Array.from(demandeMap.values());

        setDemandes(latestDemandes);
      } else {
        // Transform the RPC response to match the expected format
        const transformedDemandes = demandesData?.map((demande: any) => ({
          ...demande,
          users: typeof demande.users === 'string' ? JSON.parse(demande.users) : demande.users
        })) || [];
        
        // Additional deduplication for RPC results (in case RPC also returns duplicates)
        // Use a Map for O(1) lookup instead of findIndex which is O(n)
        const demandeMap = new Map<string, Demande>();
        
        transformedDemandes.forEach((demande: any) => {
          const existing = demandeMap.get(demande.user_id);
          
          if (!existing) {
            demandeMap.set(demande.user_id, demande);
          } else {
            const existingIsAdminEdited = existing.edited_by !== null;
            const currentIsAdminEdited = demande.edited_by !== null;
            
            if (currentIsAdminEdited && !existingIsAdminEdited) {
              // Current is admin-edited, existing is not - replace
              demandeMap.set(demande.user_id, demande);
            } else if (!existingIsAdminEdited && !currentIsAdminEdited) {
              // Both are original, take newer
              if (new Date(demande.updated_at) > new Date(existing.updated_at)) {
                demandeMap.set(demande.user_id, demande);
              }
            } else if (existingIsAdminEdited && currentIsAdminEdited) {
              // Both are admin-edited, take newer
              if (new Date(demande.updated_at) > new Date(existing.updated_at)) {
                demandeMap.set(demande.user_id, demande);
              }
            }
            // If existing is admin-edited and current is not, do nothing (keep existing)
          }
        });
        
        const deduplicatedDemandes = Array.from(demandeMap.values());
        
        setDemandes(deduplicatedDemandes);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Une erreur est survenue');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (date: string) => {
    return format(new Date(date), 'dd MMM yyyy HH:mm', { locale: fr });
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

  const handleViewDemande = (demandeId: string) => {
    if (expandedDemandeId === demandeId) {
      setExpandedDemandeId(null);
    } else {
      setExpandedDemandeId(demandeId);
    }
  };

  const handleStartCreation = async (demandeId: string, currentStatus: string) => {
    if (currentStatus === 'in_progress') {
      // If already in progress, navigate to creation management
      navigate(`/admin/creations/manage/${demandeId}`);
      return;
    }

    try {
      // Update demande status to "in_progress" to start the creation process
      const { error } = await supabase
        .from('demandes')
        .update({ 
          status: 'in_progress',
          step: '1',
          updated_at: new Date().toISOString()
        })
        .eq('id', demandeId);

      if (error) throw error;

      // Update local state to reflect the change
      setDemandes(demandes.map(d => 
        d.id === demandeId 
          ? { ...d, status: 'in_progress', step: '1', updated_at: new Date().toISOString() }
          : d
      ));

      alert('Création démarrée avec succès ! La demande est maintenant en cours de traitement.');
    } catch (err) {
      console.error('Error starting creation:', err);
      alert('Erreur lors du démarrage de la création');
    }
  };

  const filterDemandes = (demandes: Demande[]) => {
    return demandes.filter(demande => {
      const matchesSearch = 
        demande.forme_juridique?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        demande.structure?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        `${demande.forme_juridique} ${demande.structure}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
        demande.city?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        demande.users?.first_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        demande.users?.last_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        demande.users?.email?.toLowerCase().includes(searchTerm.toLowerCase());

      return matchesSearch;
    });
  };

  const filteredDemandes = filterDemandes(demandes);

  const renderDemandeDetails = (demande: Demande) => {
    return (
      <div className="bg-gray-50 p-6 rounded-lg">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h4 className="font-semibold text-gray-900 mb-3">Informations Client</h4>
            <div className="space-y-2 text-sm">
              <div><strong>Nom:</strong> {demande.users?.first_name} {demande.users?.last_name}</div>
              <div><strong>Email:</strong> {demande.users?.email}</div>
              <div><strong>Téléphone:</strong> {demande.users?.phone}</div>
            </div>
          </div>
          
          <div>
            <h4 className="font-semibold text-gray-900 mb-3">Détails de la Demande</h4>
            <div className="space-y-2 text-sm">
              <div><strong>Forme Juridique:</strong> {demande.forme_juridique}</div>
              <div><strong>Structure:</strong> {demande.structure}</div>
              <div><strong>Ville:</strong> {demande.city}</div>
              {demande.capital_social && (
                <div><strong>Capital Social:</strong> {demande.capital_social.toLocaleString()} €</div>
              )}
              <div><strong>Délai souhaité:</strong> {demande.timeframe}</div>
              {demande.meeting_date && (
                <div><strong>Date de RDV:</strong> {formatDate(demande.meeting_date)}</div>
              )}
            </div>
          </div>
        </div>
        
        <div className="mt-6 pt-4 border-t border-gray-200">
          <div className="flex justify-between items-center">
            <div className="text-sm text-gray-600">
              <div><strong>Créée le:</strong> {formatDate(demande.created_at)}</div>
              <div><strong>Approuvée le:</strong> {formatDate(demande.updated_at)}</div>
              {demande.edited_by && (
                <div className="mt-2">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-orange-100 text-orange-800">
                    Version modifiée par l'admin
                  </span>
                </div>
              )}
              {!demande.edited_by && (
                <div className="mt-2">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                    Version originale utilisateur
                  </span>
                </div>
              )}
            </div>
            
            <Button
              onClick={() => handleStartCreation(demande.id, demande.status)}
              className="bg-green-600 hover:bg-green-700 text-white"
            >
              {demande.status === 'in_progress' ? (
                <>
                  <ArrowRight className="h-4 w-4 mr-2" />
                  Continuer la Création
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 mr-2" />
                  Démarrer la Création
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-500"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 bg-red-50 text-red-700 rounded-lg">
        <p>{error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Demandes de Création</h1>
          <p className="text-gray-600 mt-1">
            {filteredDemandes.length} demande{filteredDemandes.length !== 1 ? 's' : ''} (approuvée{filteredDemandes.length !== 1 ? 's' : ''} et en cours de création)
          </p>
        </div>
      </div>

      {/* Search */}
      <div className="flex items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
          <input
            type="text"
            placeholder="Rechercher une demande..."
            className="w-full pl-10 pr-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* Demandes Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 bg-green-50">
          <h3 className="text-lg font-medium text-green-800">Demandes de Création</h3>
          <p className="text-sm text-green-600 mt-1">
            Demandes approuvées et en cours de création
          </p>
        </div>
        
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Client</TableHead>
              <TableHead>Forme Juridique</TableHead>
              <TableHead>Ville</TableHead>
              <TableHead>Statut</TableHead>
              <TableHead>Approuvée le</TableHead>
              <TableHead>Délai</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredDemandes.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8 text-gray-500">
                  {demandes.length === 0 
                    ? 'Aucune demande trouvée'
                    : 'Aucune demande ne correspond aux critères de recherche'
                  }
                </TableCell>
              </TableRow>
            ) : (
              filteredDemandes.map((demande) => (
                <React.Fragment key={demande.id}>
                  <TableRow className={`hover:bg-gray-50 ${expandedDemandeId === demande.id ? 'bg-gray-50' : ''}`}>
                    <TableCell>
                      <div>
                        <div className="font-medium text-gray-900">
                          {demande.users?.first_name} {demande.users?.last_name}
                        </div>
                        <div className="text-gray-500 text-sm">
                          {demande.users?.email}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>
                        <div className="font-medium">{demande.forme_juridique}</div>
                        {demande.structure && (
                          <div className="text-sm text-gray-500">{demande.structure}</div>
                        )}
                        {demande.edited_by && (
                          <div className="mt-1">
                            <span className="px-2 py-1 text-xs font-medium bg-orange-100 text-orange-800 rounded-full">
                              Version Admin
                            </span>
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>{demande.city}</TableCell>
                    <TableCell>
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusBadgeClass(demande.status)}`}>
                        {getStatusLabel(demande.status)}
                      </span>
                    </TableCell>
                    <TableCell className="text-gray-500">
                      {formatDate(demande.updated_at)}
                    </TableCell>
                    <TableCell>
                      <span className="px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded-full">
                        {demande.timeframe}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end space-x-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleViewDemande(demande.id)}
                        >
                          {expandedDemandeId === demande.id ? (
                            <ChevronDown className="h-4 w-4" />
                          ) : (
                            <ChevronRight className="h-4 w-4" />
                          )}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleStartCreation(demande.id, demande.status)}
                          className="text-green-600 hover:text-green-700 hover:bg-green-50"
                          title={demande.status === 'in_progress' ? 'Continuer la création' : 'Démarrer la création'}
                        >
                          {demande.status === 'in_progress' ? (
                            <ArrowRight className="h-4 w-4" />
                          ) : (
                            <Play className="h-4 w-4" />
                          )}
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                  {expandedDemandeId === demande.id && (
                    <TableRow>
                      <TableCell colSpan={7} className="bg-gray-50 px-8 py-4">
                        {renderDemandeDetails(demande)}
                      </TableCell>
                    </TableRow>
                  )}
                </React.Fragment>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
};

export default ListeCreation; 