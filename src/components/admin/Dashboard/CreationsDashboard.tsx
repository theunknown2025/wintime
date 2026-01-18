import React, { useState, useEffect } from 'react';
import { supabase } from '../../../lib/supabaseClient';
import { 
  Search, 
  Filter, 
  Building, 
  Eye, 
  Edit3, 
  Calendar,
  FileText,
  Download,
  CheckCircle,
  Clock,
  AlertTriangle,
  ArrowUpDown,
  XCircle
} from 'lucide-react';

interface DocumentCreation {
  id: string;
  demande_id: string;
  has_certificate: boolean;
  certificate_file_path?: string;
  company_name_1?: string;
  company_name_2?: string;
  company_name_3?: string;
  location_type: 'domiciliation' | 'bail';
  domiciliation_trust_us?: boolean;
  domiciliation_file_path?: string;
  bail_assistance?: boolean;
  bail_file_path?: string;
  created_at: string;
  updated_at: string;
  demandes?: {
    forme_juridique: string;
    status: string;
    city?: string;
    user_id: string;
  };
}

const CreationsDashboard: React.FC = () => {
  const [creations, setCreations] = useState<DocumentCreation[]>([]);
  const [filteredCreations, setFilteredCreations] = useState<DocumentCreation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [locationFilter, setLocationFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'date' | 'company' | 'location'>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [selectedCreation, setSelectedCreation] = useState<DocumentCreation | null>(null);

  useEffect(() => {
    fetchCreations();
  }, []);

  useEffect(() => {
    filterAndSortCreations();
  }, [creations, searchTerm, locationFilter, sortBy, sortOrder]);

  const fetchCreations = async () => {
    try {
      const { data, error } = await supabase
        .from('document_creation')
        .select(`
          *,
          demandes (
            forme_juridique,
            status,
            city,
            user_id
          )
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setCreations(data || []);
    } catch (error) {
      console.error('Error fetching document creations:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const filterAndSortCreations = () => {
    let filtered = [...creations];

    if (searchTerm) {
      filtered = filtered.filter(creation =>
        creation.company_name_1?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        creation.company_name_2?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        creation.company_name_3?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        creation.demandes?.forme_juridique.toLowerCase().includes(searchTerm.toLowerCase()) ||
        creation.demandes?.city?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        creation.id.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (locationFilter !== 'all') {
      filtered = filtered.filter(creation => creation.location_type === locationFilter);
    }

    filtered.sort((a, b) => {
      let aValue: string | Date;
      let bValue: string | Date;

      switch (sortBy) {
        case 'date':
          aValue = new Date(a.created_at);
          bValue = new Date(b.created_at);
          break;
        case 'company':
          aValue = a.company_name_1 || '';
          bValue = b.company_name_1 || '';
          break;
        case 'location':
          aValue = a.location_type;
          bValue = b.location_type;
          break;
        default:
          aValue = a.created_at;
          bValue = b.created_at;
      }

      if (aValue < bValue) return sortOrder === 'asc' ? -1 : 1;
      if (aValue > bValue) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

    setFilteredCreations(filtered);
  };

  const getLocationTypeInfo = (locationType: string) => {
    const typeConfig = {
      domiciliation: {
        color: 'bg-blue-100 text-blue-800 border-blue-200',
        icon: <Building size={16} />,
        label: 'Domiciliation'
      },
      bail: {
        color: 'bg-green-100 text-green-800 border-green-200',
        icon: <FileText size={16} />,
        label: 'Bail commercial'
      }
    };
    
    return typeConfig[locationType as keyof typeof typeConfig] || typeConfig.domiciliation;
  };

  const getStatusBadge = (demande: any) => {
    if (!demande) return null;
    
    const statusConfig = {
      draft: { color: 'bg-yellow-100 text-yellow-800', label: 'Brouillon' },
      in_progress: { color: 'bg-blue-100 text-blue-800', label: 'En cours' },
      completed: { color: 'bg-green-100 text-green-800', label: 'Terminé' },
      cancelled: { color: 'bg-red-100 text-red-800', label: 'Annulé' }
    };
    
    const config = statusConfig[demande.status as keyof typeof statusConfig] || statusConfig.draft;
    
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${config.color}`}>
        {config.label}
      </span>
    );
  };

  const handleSort = (field: 'date' | 'company' | 'location') => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
  };

  const getCompanyNames = (creation: DocumentCreation) => {
    const names = [creation.company_name_1, creation.company_name_2, creation.company_name_3]
      .filter(Boolean);
    return names.length > 0 ? names.join(', ') : 'Non défini';
  };

  const getCompletionStatus = (creation: DocumentCreation) => {
    let completedItems = 0;
    let totalItems = 0;

    // Check certificate
    totalItems++;
    if (creation.has_certificate && creation.certificate_file_path) completedItems++;

    // Check location setup
    totalItems++;
    if (creation.location_type === 'domiciliation') {
      if (creation.domiciliation_trust_us || creation.domiciliation_file_path) completedItems++;
    } else {
      if (creation.bail_assistance || creation.bail_file_path) completedItems++;
    }

    // Check company names
    totalItems++;
    if (creation.company_name_1) completedItems++;

    const percentage = Math.round((completedItems / totalItems) * 100);
    
    if (percentage === 100) {
      return { status: 'complete', color: 'text-green-600', icon: <CheckCircle size={16} /> };
    } else if (percentage >= 50) {
      return { status: 'in-progress', color: 'text-yellow-600', icon: <Clock size={16} /> };
    } else {
      return { status: 'incomplete', color: 'text-red-600', icon: <AlertTriangle size={16} /> };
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
      {/* Header */}
      <div className="bg-white rounded-lg shadow-sm p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-gray-800">Gestion des Créations</h2>
            <p className="text-gray-600 mt-1">
              {filteredCreations.length} création(s) trouvée(s) sur {creations.length} total
            </p>
          </div>
          
          {/* Search and Filters */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
              <input
                type="text"
                placeholder="Rechercher une création..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            
            <select
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">Tous les types</option>
              <option value="domiciliation">Domiciliation</option>
              <option value="bail">Bail commercial</option>
            </select>
          </div>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg shadow-sm p-4 border-l-4 border-blue-400">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Créations</p>
              <p className="text-2xl font-bold text-gray-900">{creations.length}</p>
            </div>
            <Building className="text-blue-600" size={24} />
          </div>
        </div>
        
        <div className="bg-white rounded-lg shadow-sm p-4 border-l-4 border-blue-400">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Domiciations</p>
              <p className="text-2xl font-bold text-gray-900">
                {creations.filter(c => c.location_type === 'domiciliation').length}
              </p>
            </div>
            <Building className="text-blue-600" size={24} />
          </div>
        </div>
        
        <div className="bg-white rounded-lg shadow-sm p-4 border-l-4 border-green-400">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Baux commerciaux</p>
              <p className="text-2xl font-bold text-gray-900">
                {creations.filter(c => c.location_type === 'bail').length}
              </p>
            </div>
            <FileText className="text-green-600" size={24} />
          </div>
        </div>
        
        <div className="bg-white rounded-lg shadow-sm p-4 border-l-4 border-yellow-400">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Ce mois-ci</p>
              <p className="text-2xl font-bold text-gray-900">
                {creations.filter(c => {
                  const monthAgo = new Date();
                  monthAgo.setMonth(monthAgo.getMonth() - 1);
                  return new Date(c.created_at) >= monthAgo;
                }).length}
              </p>
            </div>
            <Calendar className="text-yellow-600" size={24} />
          </div>
        </div>
      </div>

      {/* Creations Table */}
      <div className="bg-white rounded-lg shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-800">Liste des Créations</h3>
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
                  onClick={() => handleSort('company')}
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                >
                  <div className="flex items-center space-x-1">
                    <span>Dénomination sociale</span>
                    <ArrowUpDown size={14} />
                  </div>
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Forme juridique
                </th>
                <th 
                  onClick={() => handleSort('location')}
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                >
                  <div className="flex items-center space-x-1">
                    <span>Type de local</span>
                    <ArrowUpDown size={14} />
                  </div>
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Statut
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Progression
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredCreations.map((creation) => {
                const locationInfo = getLocationTypeInfo(creation.location_type);
                const completionStatus = getCompletionStatus(creation);
                return (
                  <tr key={creation.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      <div className="flex items-center space-x-2">
                        <Calendar size={16} className="text-gray-400" />
                        <span>{new Date(creation.created_at).toLocaleDateString('fr-FR')}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-gray-600">
                      {creation.id.substring(0, 8)}...
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      <div className="max-w-xs truncate" title={getCompanyNames(creation)}>
                        {getCompanyNames(creation)}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {creation.demandes?.forme_juridique || 'Non défini'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center space-x-1 px-2 py-1 rounded-full text-xs font-medium border ${locationInfo.color}`}>
                        {locationInfo.icon}
                        <span>{locationInfo.label}</span>
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {getStatusBadge(creation.demandes)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <div className="flex items-center space-x-2">
                        <div className={completionStatus.color}>
                          {completionStatus.icon}
                        </div>
                        <span className={`font-medium ${completionStatus.color}`}>
                          {completionStatus.status === 'complete' ? 'Terminé' : 
                           completionStatus.status === 'in-progress' ? 'En cours' : 'Incomplet'}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <div className="flex items-center space-x-3">
                        <button
                          onClick={() => setSelectedCreation(creation)}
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
                        <button
                          className="text-green-600 hover:text-green-800 transition-colors"
                          title="Télécharger"
                        >
                          <Download size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {filteredCreations.length === 0 && (
          <div className="text-center py-12">
            <Building className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">Aucune création trouvée</h3>
            <p className="text-gray-500">
              {searchTerm || locationFilter !== 'all' 
                ? 'Essayez de modifier vos critères de recherche.'
                : 'Il n\'y a actuellement aucune création dans le système.'
              }
            </p>
          </div>
        )}
      </div>

      {/* Detail Modal */}
      {selectedCreation && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-semibold text-gray-800">Détails de la Création</h3>
                <button
                  onClick={() => setSelectedCreation(null)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <XCircle size={24} />
                </button>
              </div>
              
              <div className="space-y-6">
                {/* Basic Information */}
                <div>
                  <h4 className="text-lg font-medium text-gray-800 mb-4">Informations générales</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium text-gray-600">ID de la création</label>
                      <p className="font-mono text-sm">{selectedCreation.id}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-600">ID de la demande</label>
                      <p className="font-mono text-sm">{selectedCreation.demande_id}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-600">Date de création</label>
                      <p>{new Date(selectedCreation.created_at).toLocaleString('fr-FR')}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-600">Dernière modification</label>
                      <p>{new Date(selectedCreation.updated_at).toLocaleString('fr-FR')}</p>
                    </div>
                  </div>
                </div>

                {/* Company Names */}
                <div>
                  <h4 className="text-lg font-medium text-gray-800 mb-4">Dénominations sociales</h4>
                  <div className="grid grid-cols-1 gap-2">
                    {[selectedCreation.company_name_1, selectedCreation.company_name_2, selectedCreation.company_name_3].map((name, index) => (
                      <div key={index}>
                        <label className="text-sm font-medium text-gray-600">Option {index + 1}</label>
                        <p>{name || 'Non défini'}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Location Information */}
                <div>
                  <h4 className="text-lg font-medium text-gray-800 mb-4">Informations de localisation</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium text-gray-600">Type de local</label>
                      <div className="mt-1">
                        {(() => {
                          const locationInfo = getLocationTypeInfo(selectedCreation.location_type);
                          return (
                            <span className={`inline-flex items-center space-x-1 px-3 py-1 rounded-full text-sm font-medium border ${locationInfo.color}`}>
                              {locationInfo.icon}
                              <span>{locationInfo.label}</span>
                            </span>
                          );
                        })()}
                      </div>
                    </div>
                    
                    {selectedCreation.location_type === 'domiciliation' ? (
                      <>
                        <div>
                          <label className="text-sm font-medium text-gray-600">Nous faire confiance</label>
                          <p>{selectedCreation.domiciliation_trust_us ? 'Oui' : 'Non'}</p>
                        </div>
                        <div>
                          <label className="text-sm font-medium text-gray-600">Fichier domiciliation</label>
                          <p>{selectedCreation.domiciliation_file_path || 'Aucun fichier'}</p>
                        </div>
                      </>
                    ) : (
                      <>
                        <div>
                          <label className="text-sm font-medium text-gray-600">Assistance bail</label>
                          <p>{selectedCreation.bail_assistance ? 'Oui' : 'Non'}</p>
                        </div>
                        <div>
                          <label className="text-sm font-medium text-gray-600">Fichier bail</label>
                          <p>{selectedCreation.bail_file_path || 'Aucun fichier'}</p>
                        </div>
                      </>
                    )}
                  </div>
                </div>

                {/* Certificate Information */}
                <div>
                  <h4 className="text-lg font-medium text-gray-800 mb-4">Certificat de non-condamnation</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium text-gray-600">Possède un certificat</label>
                      <p>{selectedCreation.has_certificate ? 'Oui' : 'Non'}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-600">Fichier certificat</label>
                      <p>{selectedCreation.certificate_file_path || 'Aucun fichier'}</p>
                    </div>
                  </div>
                </div>

                {/* Related Demand Information */}
                {selectedCreation.demandes && (
                  <div>
                    <h4 className="text-lg font-medium text-gray-800 mb-4">Demande associée</h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-sm font-medium text-gray-600">Forme juridique</label>
                        <p>{selectedCreation.demandes.forme_juridique}</p>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-gray-600">Ville</label>
                        <p>{selectedCreation.demandes.city || 'Non défini'}</p>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-gray-600">Statut de la demande</label>
                        <div className="mt-1">
                          {getStatusBadge(selectedCreation.demandes)}
                        </div>
                      </div>
                    </div>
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

export default CreationsDashboard; 