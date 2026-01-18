import React, { useState, useEffect } from 'react';
import { supabase } from '../../../utils/supabaseClient';
import { FileText, Download, AlertCircle, Calendar, Hash } from 'lucide-react';
import { Button } from '../../ui/button';

interface Step4DocumentsProps {
  demandeId: string;
}

interface ImmatriculationData {
  id: string;
  date_depot?: string;
  numero_immatriculation?: string;
  extrait_kbis_file_path?: string;
  extrait_kbis_file_url?: string;
  created_at: string;
  updated_at: string;
}

const Step4Documents: React.FC<Step4DocumentsProps> = ({ demandeId }) => {
  const [data, setData] = useState<ImmatriculationData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError('');

        const { data: immatriculationData, error: fetchError } = await supabase
          .from('immatriculation')
          .select('*')
          .eq('demande_id', demandeId)
          .single();

        if (fetchError && fetchError.code !== 'PGRST116') {
          throw fetchError;
        }

        setData(immatriculationData);
      } catch (error: any) {
        console.error('Error fetching step 4 data:', error);
        setError('Erreur lors du chargement des données d\'immatriculation.');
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
        Les informations d'immatriculation n'ont pas encore été traitées.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="bg-gray-50 p-4 rounded-lg">
        <h3 className="font-medium text-gray-800 mb-3">Informations d'immatriculation</h3>
        <p className="text-sm text-gray-600">
          Données enregistrées le {new Date(data.created_at).toLocaleDateString('fr-FR')}
        </p>
      </div>

      <div className="grid gap-4">
        {/* Date de dépôt */}
        {data.date_depot && (
          <div className="border border-gray-200 rounded-lg p-4">
            <div className="flex items-center space-x-3">
              <Calendar className="h-6 w-6 text-blue-600" />
              <div>
                <h4 className="font-medium text-gray-900">Date de dépôt du dossier</h4>
                <p className="text-lg font-semibold text-gray-800">
                  {new Date(data.date_depot).toLocaleDateString('fr-FR')}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Numéro d'immatriculation */}
        {data.numero_immatriculation && (
          <div className="border border-gray-200 rounded-lg p-4">
            <div className="flex items-center space-x-3">
              <Hash className="h-6 w-6 text-green-600" />
              <div>
                <h4 className="font-medium text-gray-900">Numéro d'immatriculation</h4>
                <p className="text-lg font-semibold text-gray-800">
                  {data.numero_immatriculation}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Extrait Kbis */}
        {data.extrait_kbis_file_url && (
          <div className="border border-gray-200 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <FileText className="h-6 w-6 text-blue-600" />
                <div>
                  <h4 className="font-medium text-gray-900">Extrait Kbis</h4>
                  <p className="text-sm text-gray-500">Document officiel d'immatriculation</p>
                </div>
              </div>
              <div className="flex space-x-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => window.open(data.extrait_kbis_file_url, '_blank')}
                  className="text-blue-600 hover:text-blue-700"
                >
                  <FileText className="h-4 w-4 mr-1" />
                  Voir
                </Button>
                <Button
                  size="sm"
                  onClick={() => handleDownload(data.extrait_kbis_file_url!, 'extrait_kbis.pdf')}
                  className="bg-blue-600 hover:bg-blue-700 text-white"
                >
                  <Download className="h-4 w-4 mr-1" />
                  Télécharger
                </Button>
              </div>
            </div>
          </div>
        )}

        {!data.date_depot && !data.numero_immatriculation && !data.extrait_kbis_file_url && (
          <div className="text-center py-8 text-gray-500">
            Aucune information d'immatriculation disponible.
          </div>
        )}
      </div>
    </div>
  );
};

export default Step4Documents; 