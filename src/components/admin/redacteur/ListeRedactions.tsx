import React, { useEffect, useState } from 'react';
import { Edit, Trash2, Eye, AlertCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import DatabaseSidebar from './DatabaseSidebar';
import { Redaction, getRedactionsByUser, deleteRedaction, updateRedactionStatus } from '../../../utils/redactionsService';
import { toast } from 'react-hot-toast';

interface ListeRedactionsProps {
  user?: {
    id: string;
    [key: string]: any;
  };
}

const ListeRedactions: React.FC<ListeRedactionsProps> = ({ user }) => {
  const navigate = useNavigate();
  const [redactions, setRedactions] = useState<Redaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchRedactions = async () => {
      if (!user?.id) return;
      
      setIsLoading(true);
      setError(null);
      
      try {
        const { data, error } = await getRedactionsByUser(user.id);
        
        if (error) {
          setError('Erreur lors du chargement des rédactions');
          console.error('Error fetching redactions:', error);
        } else {
          setRedactions(data || []);
        }
      } catch (err) {
        setError('Une erreur inattendue s\'est produite');
        console.error('Unexpected error fetching redactions:', err);
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchRedactions();
  }, [user?.id]);

  const handleDeleteRedaction = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cette rédaction ?')) {
      return;
    }
    
    try {
      const { success, error } = await deleteRedaction(id);
      
      if (error) {
        toast.error('Erreur lors de la suppression');
        console.error('Error deleting redaction:', error);
      } else if (success) {
        toast.success('Rédaction supprimée avec succès');
        // Remove from state
        setRedactions(redactions.filter(r => r.id !== id));
      }
    } catch (err) {
      toast.error('Une erreur inattendue s\'est produite');
      console.error('Unexpected error deleting redaction:', err);
    }
  };

  const handleUpdateStatus = async (id: string, newStatus: 'draft' | 'published') => {
    try {
      const { data, error } = await updateRedactionStatus(id, newStatus);
      
      if (error) {
        toast.error(`Erreur lors de la ${newStatus === 'published' ? 'publication' : 'mise en brouillon'}`);
        console.error('Error updating redaction status:', error);
      } else if (data) {
        toast.success(newStatus === 'published' 
          ? 'Rédaction publiée avec succès' 
          : 'Rédaction mise en brouillon'
        );
        // Update in state
        setRedactions(redactions.map(r => r.id === id ? { ...r, status: newStatus } : r));
      }
    } catch (err) {
      toast.error('Une erreur inattendue s\'est produite');
      console.error('Unexpected error updating redaction status:', err);
    }
  };

  const handleSelectDatabaseItem = (item: any) => {
    // In the list view, we don't have an editor to insert into
    // We could implement a preview functionality here or filters based on table columns
    console.log('Selected schema item:', item);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('fr-FR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  };

  return (
    <div className="flex h-full">
      {/* Left sidebar with database tables */}
      <div className="w-1/4 pr-4 h-full">
        <DatabaseSidebar onSelectItem={handleSelectDatabaseItem} />
      </div>
      
      {/* Main content */}
      <div className="w-3/4">
        <div className="bg-white rounded-lg shadow-sm p-6">
          <h1 className="text-2xl font-bold text-gray-800 mb-4">Liste des Rédactions</h1>
          
          {isLoading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <p>Chargement des rédactions...</p>
            </div>
          ) : error ? (
            <div className="text-center py-8 text-red-600 flex flex-col items-center">
              <AlertCircle size={32} className="mb-2" />
              <p>{error}</p>
            </div>
          ) : redactions.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <p>Aucune rédaction trouvée. Créez une nouvelle rédaction pour commencer.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Titre
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Dernière modification
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Statut
                    </th>
                    <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {redactions.map((redaction) => (
                    <tr key={redaction.id}>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">{redaction.title}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-500">
                          {redaction.updated_at ? formatDate(redaction.updated_at) : 'N/A'}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                          redaction.status === 'published' 
                            ? 'bg-green-100 text-green-800' 
                            : 'bg-yellow-100 text-yellow-800'
                        }`}>
                          {redaction.status === 'published' ? 'Publié' : 'Brouillon'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <button 
                          className="text-blue-600 hover:text-blue-900 mr-3" 
                          title="Voir"
                          onClick={() => navigate(`/admin/tools/redacteur/view/${redaction.id}`)}
                        >
                          <Eye size={18} />
                        </button>
                        <button 
                          className="text-indigo-600 hover:text-indigo-900 mr-3" 
                          title="Modifier"
                          onClick={() => navigate(`/admin/tools/redacteur/edit/${redaction.id}`)}
                        >
                          <Edit size={18} />
                        </button>
                        <button 
                          className="text-red-600 hover:text-red-900 mr-3" 
                          title="Supprimer"
                          onClick={() => redaction.id && handleDeleteRedaction(redaction.id)}
                        >
                          <Trash2 size={18} />
                        </button>
                        {redaction.status === 'draft' ? (
                          <button 
                            className="text-green-600 hover:text-green-900 px-2 py-1 text-xs border border-green-600 rounded hover:bg-green-50"
                            onClick={() => redaction.id && handleUpdateStatus(redaction.id, 'published')}
                          >
                            Publier
                          </button>
                        ) : (
                          <button 
                            className="text-yellow-600 hover:text-yellow-900 px-2 py-1 text-xs border border-yellow-600 rounded hover:bg-yellow-50"
                            onClick={() => redaction.id && handleUpdateStatus(redaction.id, 'draft')}
                          >
                            Brouillon
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ListeRedactions; 