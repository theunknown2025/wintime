import React, { useState, useEffect } from 'react';
import { supabase } from '../../../lib/supabaseClient';
import { 
  Search, 
  Filter, 
  FileText, 
  Eye, 
  Edit3, 
  Calendar,
  Clock,
  CheckCircle,
  AlertCircle,
  XCircle,
  ArrowUpDown
} from 'lucide-react';

interface Demande {
  id: string;
  user_id: string;
  forme_juridique: string;
  structure?: string;
  meeting_date?: string;
  city?: string;
  timeframe?: string;
  status: string;
  step: string;
  created_at: string;
  updated_at: string;
}

const DemandesDashboard: React.FC = () => {
  const [demandes, setDemandes] = useState<Demande[]>([]);
  const [filteredDemandes, setFilteredDemandes] = useState<Demande[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'date' | 'status' | 'forme_juridique'>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [selectedDemande, setSelectedDemande] = useState<Demande | null>(null);

  useEffect(() => {
    fetchDemandes();
  }, []);

  useEffect(() => {
    filterAndSortDemandes();
  }, [demandes, searchTerm, statusFilter, sortBy, sortOrder]);

  const fetchDemandes = async () => {
    try {
      const { data, error } = await supabase
        .from('demandes')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setDemandes(data || []);
    } catch (error) {
      console.error('Error fetching demandes:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const filterAndSortDemandes = () => {
    let filtered = [...demandes];

    if (searchTerm) {
      filtered = filtered.filter(demande =>
        demande.forme_juridique.toLowerCase().includes(searchTerm.toLowerCase()) ||
        demande.city?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        demande.id.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (statusFilter !== 'all') {
      filtered = filtered.filter(demande => demande.status === statusFilter);
    }

    filtered.sort((a, b) => {
      let aValue: string | Date;
      let bValue: string | Date;

      switch (sortBy) {
        case 'date':
          aValue = new Date(a.created_at);
          bValue = new Date(b.created_at);
          break;
        case 'status':
          aValue = a.status;
          bValue = b.status;
          break;
        case 'forme_juridique':
          aValue = a.forme_juridique;
          bValue = b.forme_juridique;
          break;
        default:
          aValue = a.created_at;
          bValue = b.created_at;
      }

      if (aValue < bValue) return sortOrder === 'asc' ? -1 : 1;
      if (aValue > bValue) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

    setFilteredDemandes(filtered);
  };

  const getStatusInfo = (status: string) => {
    const statusConfig = {
      draft: { 
        color: 'bg-yellow-100 text-yellow-800 border-yellow-200', 
        icon: <Clock size={16} />, 
        label: 'Brouillon' 
      },
      in_progress: { 
        color: 'bg-blue-100 text-blue-800 border-blue-200', 
        icon: <AlertCircle size={16} />, 
        label: 'En cours' 
      },
      completed: { 
        color: 'bg-green-100 text-green-800 border-green-200', 
        icon: <CheckCircle size={16} />, 
        label: 'Terminé' 
      },
      cancelled: { 
        color: 'bg-red-100 text-red-800 border-red-200', 
        icon: <XCircle size={16} />, 
        label: 'Annulé' 
      }
    };
    
    return statusConfig[status as keyof typeof statusConfig] || statusConfig.draft;
  };

  const handleSort = (field: 'date' | 'status' | 'forme_juridique') => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
  };

  const updateDemandeStatus = async (demandeId: string, newStatus: string) => {
    try {
      const { error } = await supabase
        .from('demandes')
        .update({ 
          status: newStatus,
          updated_at: new Date().toISOString()
        })
        .eq('id', demandeId);

      if (error) throw error;
      fetchDemandes();
    } catch (error) {
      console.error('Error updating demande status:', error);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-sm p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-gray-800">Gestion des Demandes</h2>
            <p className="text-gray-600 mt-1">
              {filteredDemandes.length} demande(s) trouvée(s) sur {demandes.length} total
            </p>
          </div>
          
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
              <input
                type="text"
                placeholder="Rechercher une demande..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">Tous les statuts</option>
              <option value="draft">Brouillon</option>
              <option value="in_progress">En cours</option>
              <option value="completed">Terminé</option>
              <option value="cancelled">Annulé</option>
            </select>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {['draft', 'in_progress', 'completed', 'cancelled'].map(status => {
          const count = demandes.filter(d => d.status === status).length;
          const statusInfo = getStatusInfo(status);
          return (
            <div key={status} className="bg-white rounded-lg shadow-sm p-4 border-l-4 border-blue-400">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">{statusInfo.label}</p>
                  <p className="text-2xl font-bold text-gray-900">{count}</p>
                </div>
                <div className="text-blue-600">{statusInfo.icon}</div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="bg-white rounded-lg shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-800">Liste des Demandes</h3>
        </div>
        
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th 
                  onClick={() => handleSort('date')}
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                >
                  <div className="flex items-center space-x-1">
                    <span>Date</span>
                    <ArrowUpDown size={14} />
                  </div>
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  ID
                </th>
                <th 
                  onClick={() => handleSort('forme_juridique')}
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                >
                  <div className="flex items-center space-x-1">
                    <span>Forme Juridique</span>
                    <ArrowUpDown size={14} />
                  </div>
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Ville
                </th>
                <th 
                  onClick={() => handleSort('status')}
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                >
                  <div className="flex items-center space-x-1">
                    <span>Statut</span>
                    <ArrowUpDown size={14} />
                  </div>
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredDemandes.map((demande) => {
                const statusInfo = getStatusInfo(demande.status);
                return (
                  <tr key={demande.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      <div className="flex items-center space-x-2">
                        <Calendar size={16} className="text-gray-400" />
                        <span>{new Date(demande.created_at).toLocaleDateString('fr-FR')}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-gray-600">
                      {demande.id.substring(0, 8)}...
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {demande.forme_juridique || 'Non défini'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {demande.city || 'Non défini'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center space-x-1 px-2 py-1 rounded-full text-xs font-medium border ${statusInfo.color}`}>
                        {statusInfo.icon}
                        <span>{statusInfo.label}</span>
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <div className="flex items-center space-x-3">
                        <button
                          onClick={() => setSelectedDemande(demande)}
                          className="text-blue-600 hover:text-blue-800 transition-colors"
                          title="Voir les détails"
                        >
                          <Eye size={16} />
                        </button>
                        <button
                          className="text-blue-600 hover:text-blue-800 transition-colors"
                          title="Modifier"
                        >
                          <Edit3 size={16} />
                        </button>
                        <select
                          value={demande.status}
                          onChange={(e) => updateDemandeStatus(demande.id, e.target.value)}
                          className="text-xs border border-gray-300 rounded px-2 py-1"
                        >
                          <option value="draft">Brouillon</option>
                          <option value="in_progress">En cours</option>
                          <option value="completed">Terminé</option>
                          <option value="cancelled">Annulé</option>
                        </select>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {filteredDemandes.length === 0 && (
          <div className="text-center py-12">
            <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">Aucune demande trouvée</h3>
            <p className="text-gray-500">
              {searchTerm || statusFilter !== 'all' 
                ? 'Essayez de modifier vos critères de recherche.'
                : 'Il n\'y a actuellement aucune demande dans le système.'
              }
            </p>
          </div>
        )}
      </div>

      {selectedDemande && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-semibold text-gray-800">Détails de la Demande</h3>
                <button
                  onClick={() => setSelectedDemande(null)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <XCircle size={24} />
                </button>
              </div>
              
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-gray-600">ID de la demande</label>
                    <p className="font-mono text-sm">{selectedDemande.id}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-600">Forme juridique</label>
                    <p>{selectedDemande.forme_juridique || 'Non défini'}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-600">Structure</label>
                    <p>{selectedDemande.structure || 'Non défini'}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-600">Ville</label>
                    <p>{selectedDemande.city || 'Non défini'}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-600">Délai</label>
                    <p>{selectedDemande.timeframe || 'Non défini'}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-600">Étape actuelle</label>
                    <p>{selectedDemande.step || 'Non défini'}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-600">Date de création</label>
                    <p>{new Date(selectedDemande.created_at).toLocaleString('fr-FR')}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-600">Dernière modification</label>
                    <p>{new Date(selectedDemande.updated_at).toLocaleString('fr-FR')}</p>
                  </div>
                </div>
                
                <div>
                  <label className="text-sm font-medium text-gray-600">Statut</label>
                  <div className="mt-1">
                    {(() => {
                      const statusInfo = getStatusInfo(selectedDemande.status);
                      return (
                        <span className={`inline-flex items-center space-x-1 px-3 py-1 rounded-full text-sm font-medium border ${statusInfo.color}`}>
                          {statusInfo.icon}
                          <span>{statusInfo.label}</span>
                        </span>
                      );
                    })()}
                  </div>
                </div>

                {selectedDemande.meeting_date && (
                  <div>
                    <label className="text-sm font-medium text-gray-600">Date de rendez-vous</label>
                    <p>{new Date(selectedDemande.meeting_date).toLocaleString('fr-FR')}</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DemandesDashboard;
