import React, { useState, useEffect } from 'react';
import { ArrowLeft, Calendar, User, Tag, AlertCircle } from 'lucide-react';
import { useParams, useNavigate } from 'react-router-dom';
import { getRedactionById } from '../../../utils/redactionsService';
import AdminDashboardLayout from '../DashboardLayout';
import { User as UserType } from '../../../utils/userService';

interface ViewRedactionProps {
  user: UserType;
  onLogout: () => void;
}

const ViewRedaction: React.FC<ViewRedactionProps> = ({ user, onLogout }) => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [redaction, setRedaction] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchRedaction = async () => {
      if (!id) {
        setError('ID de rédaction non spécifié');
        setIsLoading(false);
        return;
      }

      try {
        const { data, error } = await getRedactionById(id);
        
        if (error) {
          setError('Erreur lors du chargement de la rédaction');
          console.error('Error fetching redaction:', error);
        } else if (!data) {
          setError('Rédaction non trouvée');
        } else {
          setRedaction(data);
        }
      } catch (err) {
        setError('Une erreur inattendue s\'est produite');
        console.error('Unexpected error fetching redaction:', err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchRedaction();
  }, [id]);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('fr-FR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  };

  // Process the content to format DB references for display
  const formatContentForDisplay = (content: string): string => {
    if (!content) return '';

    // Replace table references [TABLE:tableName] with formatted HTML
    let processedContent = content.replace(
      /\[TABLE:([^\]]+)\]/g, 
      '<div class="db-ref-table"><strong>Table:</strong> $1</div>'
    );
    
    // Replace column references [tableName.columnName] with formatted HTML
    processedContent = processedContent.replace(
      /\[([^\.]+)\.([^\]]+)\]/g,
      '<span class="db-ref-column">$1.$2</span>'
    );
    
    return processedContent;
  };

  const renderContent = () => {
    if (isLoading) {
      return (
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6 text-center">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p>Chargement de la rédaction...</p>
        </div>
      );
    }

    if (error || !redaction) {
      return (
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6 text-center text-red-600">
          <AlertCircle size={48} className="mx-auto mb-4" />
          <p className="text-lg font-medium">{error || 'Rédaction non disponible'}</p>
          <button 
            onClick={() => navigate('/admin/tools/redacteur')}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
          >
            Retour aux rédactions
          </button>
        </div>
      );
    }

    // Format the content for display
    const formattedContent = formatContentForDisplay(redaction.content);

    return (
      <>
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <div className="flex items-center justify-between mb-6 pb-4 border-b border-gray-200">
            <button 
              onClick={() => navigate('/admin/tools/redacteur')}
              className="flex items-center text-gray-500 hover:text-blue-600"
            >
              <ArrowLeft size={18} className="mr-1" />
              Retour à la liste
            </button>
            
            <div className="flex items-center">
              <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                redaction.status === 'published' 
                  ? 'bg-green-100 text-green-800' 
                  : 'bg-yellow-100 text-yellow-800'
              }`}>
                {redaction.status === 'published' ? 'Publié' : 'Brouillon'}
              </span>
            </div>
          </div>
          
          <h1 className="text-3xl font-bold text-gray-800 mb-4">{redaction.title}</h1>
          
          <div className="flex items-center text-gray-600 text-sm mb-8">
            <div className="flex items-center mr-6">
              <Calendar size={16} className="mr-1 text-gray-400" />
              <span>{formatDate(redaction.created_at)}</span>
            </div>
            <div className="flex items-center">
              <User size={16} className="mr-1 text-gray-400" />
              <span>{user.email}</span>
            </div>
          </div>
          
          <div 
            className="redaction-content prose prose-lg max-w-none" 
            dangerouslySetInnerHTML={{ __html: formattedContent }}
          />
        </div>
        
        <div className="bg-white rounded-lg shadow-sm p-6">
          <h2 className="text-lg font-medium text-gray-800 mb-4 flex items-center">
            <Tag size={18} className="mr-2 text-blue-600" />
            Métadonnées
          </h2>
          
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-gray-500">ID</p>
              <p className="font-mono text-sm">{redaction.id}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Dernière modification</p>
              <p>{formatDate(redaction.updated_at)}</p>
            </div>
          </div>
        </div>
      </>
    );
  };

  return (
    <AdminDashboardLayout user={user} onLogout={onLogout}>
      <div className="max-w-4xl mx-auto">
        {renderContent()}
      </div>
    </AdminDashboardLayout>
  );
};

export default ViewRedaction; 