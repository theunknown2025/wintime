import React, { useState, useEffect } from 'react';
import { supabase } from '../../../utils/supabaseClient';
import { FileText, Download, AlertCircle, Newspaper, Calendar, Hash } from 'lucide-react';
import { Button } from '../../ui/button';

interface Step5DocumentsProps {
  demandeId: string;
}

interface PublicationsLegalesData {
  id: string;
  numero_journal?: string;
  date_publication_journal?: string;
  numero_bulletin?: string;
  date_publication_bulletin?: string;
  annonce_journal_file_path?: string;
  annonce_journal_file_url?: string;
  annonce_bulletin_file_path?: string;
  annonce_bulletin_file_url?: string;
  created_at: string;
  updated_at: string;
}

const Step5Documents: React.FC<Step5DocumentsProps> = ({ demandeId }) => {
  const [data, setData] = useState<PublicationsLegalesData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError('');

        const { data: publicationsData, error: fetchError } = await supabase
          .from('publications_legales')
          .select('*')
          .eq('demande_id', demandeId)
          .single();

        if (fetchError && fetchError.code !== 'PGRST116') {
          throw fetchError;
        }

        setData(publicationsData);
      } catch (error: any) {
        console.error('Error fetching step 5 data:', error);
        setError('Erreur lors du chargement des publications légales.');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [demandeId]);

  const handleDownload = (fileUrl: string, fileName: string) => {
    if (fileUrl) {
      const link = document.createElement('a');
      link.href = fileUrl;
      link.download = fileName;
      link.target = '_blank';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 bg-red-50 border border-red-200 rounded-md flex items-center">
        <AlertCircle className="h-5 w-5 text-red-500 mr-2" />
        <span className="text-red-700">{error}</span>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="text-center py-8 text-gray-500">
        Les publications légales n'ont pas encore été traitées.
      </div>
    );
  }

  const hasJournalData = data.numero_journal || data.date_publication_journal || data.annonce_journal_file_url;
  const hasBulletinData = data.numero_bulletin || data.date_publication_bulletin || data.annonce_bulletin_file_url;

  return (
    <div className="space-y-4">
      <div className="bg-gray-50 p-4 rounded-lg">
        <h3 className="font-medium text-gray-800 mb-3">Publications légales</h3>
        <p className="text-sm text-gray-600">
          Documents publiés le {new Date(data.created_at).toLocaleDateString('fr-FR')}
        </p>
      </div>

      <div className="grid gap-6">
        {/* Journal d'annonces légales */}
        {hasJournalData && (
          <div className="border border-gray-200 rounded-lg p-6">
            <div className="flex items-center space-x-3 mb-4">
              <Newspaper className="h-6 w-6 text-blue-600" />
              <h4 className="text-lg font-semibold text-gray-900">Journal d'annonces légales</h4>
            </div>
            
            <div className="grid gap-4">
              {data.numero_journal && (
                <div className="flex items-center space-x-3">
                  <Hash className="h-5 w-5 text-gray-500" />
                  <div>
                    <span className="text-sm font-medium text-gray-600">Numéro: </span>
                    <span className="text-gray-900">{data.numero_journal}</span>
                  </div>
                </div>
              )}
              
              {data.date_publication_journal && (
                <div className="flex items-center space-x-3">
                  <Calendar className="h-5 w-5 text-gray-500" />
                  <div>
                    <span className="text-sm font-medium text-gray-600">Date de publication: </span>
                    <span className="text-gray-900">
                      {new Date(data.date_publication_journal).toLocaleDateString('fr-FR')}
                    </span>
                  </div>
                </div>
              )}
              
              {data.annonce_journal_file_url && (
                <div className="border border-gray-100 rounded-lg p-4 bg-gray-50">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <FileText className="h-5 w-5 text-blue-600" />
                      <div>
                        <h5 className="font-medium text-gray-900">Annonce au journal</h5>
                        <p className="text-sm text-gray-500">Document PDF de l'annonce</p>
                      </div>
                    </div>
                    <div className="flex space-x-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => window.open(data.annonce_journal_file_url, '_blank')}
                        className="text-blue-600 hover:text-blue-700"
                      >
                        <FileText className="h-4 w-4 mr-1" />
                        Voir
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => handleDownload(data.annonce_journal_file_url!, 'annonce_journal.pdf')}
                        className="bg-blue-600 hover:bg-blue-700 text-white"
                      >
                        <Download className="h-4 w-4 mr-1" />
                        Télécharger
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Bulletin officiel */}
        {hasBulletinData && (
          <div className="border border-gray-200 rounded-lg p-6">
            <div className="flex items-center space-x-3 mb-4">
              <FileText className="h-6 w-6 text-green-600" />
              <h4 className="text-lg font-semibold text-gray-900">Bulletin officiel</h4>
            </div>
            
            <div className="grid gap-4">
              {data.numero_bulletin && (
                <div className="flex items-center space-x-3">
                  <Hash className="h-5 w-5 text-gray-500" />
                  <div>
                    <span className="text-sm font-medium text-gray-600">Numéro: </span>
                    <span className="text-gray-900">{data.numero_bulletin}</span>
                  </div>
                </div>
              )}
              
              {data.date_publication_bulletin && (
                <div className="flex items-center space-x-3">
                  <Calendar className="h-5 w-5 text-gray-500" />
                  <div>
                    <span className="text-sm font-medium text-gray-600">Date de publication: </span>
                    <span className="text-gray-900">
                      {new Date(data.date_publication_bulletin).toLocaleDateString('fr-FR')}
                    </span>
                  </div>
                </div>
              )}
              
              {data.annonce_bulletin_file_url && (
                <div className="border border-gray-100 rounded-lg p-4 bg-gray-50">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <FileText className="h-5 w-5 text-green-600" />
                      <div>
                        <h5 className="font-medium text-gray-900">Annonce au bulletin</h5>
                        <p className="text-sm text-gray-500">Document PDF de l'annonce</p>
                      </div>
                    </div>
                    <div className="flex space-x-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => window.open(data.annonce_bulletin_file_url, '_blank')}
                        className="text-blue-600 hover:text-blue-700"
                      >
                        <FileText className="h-4 w-4 mr-1" />
                        Voir
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => handleDownload(data.annonce_bulletin_file_url!, 'annonce_bulletin.pdf')}
                        className="bg-blue-600 hover:bg-blue-700 text-white"
                      >
                        <Download className="h-4 w-4 mr-1" />
                        Télécharger
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {!hasJournalData && !hasBulletinData && (
          <div className="text-center py-8 text-gray-500">
            Aucune publication légale disponible.
          </div>
        )}
      </div>
    </div>
  );
};

export default Step5Documents; 