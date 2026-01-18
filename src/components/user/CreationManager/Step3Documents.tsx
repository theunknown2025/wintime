import React, { useState, useEffect } from 'react';
import { supabase } from '../../../utils/supabaseClient';
import { FileText, Download, AlertCircle } from 'lucide-react';
import { Button } from '../../ui/button';

interface Step3DocumentsProps {
  demandeId: string;
}

interface EnregistrementFiscaleData {
  id: string;
  quittance_file_path?: string;
  quittance_file_url?: string;
  contrat_domiciliation_file_path?: string;
  contrat_domiciliation_file_url?: string;
  created_at: string;
  updated_at: string;
}

const Step3Documents: React.FC<Step3DocumentsProps> = ({ demandeId }) => {
  const [data, setData] = useState<EnregistrementFiscaleData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError('');

        const { data: fiscaleData, error: fetchError } = await supabase
          .from('enregistrement_fiscale')
          .select('*')
          .eq('demande_id', demandeId)
          .single();

        if (fetchError && fetchError.code !== 'PGRST116') {
          throw fetchError;
        }

        setData(fiscaleData);
      } catch (error: any) {
        console.error('Error fetching step 3 data:', error);
        setError('Erreur lors du chargement des documents.');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [demandeId]);

  const handleDownload = (fileUrl: string, fileName: string) => {
    if (fileUrl) {
      // Create a temporary link to download the file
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
        Les documents d'enregistrement fiscal n'ont pas encore été traités.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="bg-gray-50 p-4 rounded-lg">
        <h3 className="font-medium text-gray-800 mb-3">Documents d'enregistrement fiscal</h3>
        <p className="text-sm text-gray-600">
          Documents générés le {new Date(data.created_at).toLocaleDateString('fr-FR')}
        </p>
      </div>

      <div className="grid gap-4">
        {/* Quittance */}
        {data.quittance_file_url && (
          <div className="border border-gray-200 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <FileText className="h-6 w-6 text-blue-600" />
                <div>
                  <h4 className="font-medium text-gray-900">Quittance</h4>
                  <p className="text-sm text-gray-500">Document de paiement</p>
                </div>
              </div>
              <div className="flex space-x-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => window.open(data.quittance_file_url, '_blank')}
                  className="text-blue-600 hover:text-blue-700"
                >
                  <FileText className="h-4 w-4 mr-1" />
                  Voir
                </Button>
                <Button
                  size="sm"
                  onClick={() => handleDownload(data.quittance_file_url!, 'quittance.pdf')}
                  className="bg-blue-600 hover:bg-blue-700 text-white"
                >
                  <Download className="h-4 w-4 mr-1" />
                  Télécharger
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Contrat de domiciliation */}
        {data.contrat_domiciliation_file_url && (
          <div className="border border-gray-200 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <FileText className="h-6 w-6 text-green-600" />
                <div>
                  <h4 className="font-medium text-gray-900">Contrat de domiciliation</h4>
                  <p className="text-sm text-gray-500">Contrat d'adresse commerciale</p>
                </div>
              </div>
              <div className="flex space-x-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => window.open(data.contrat_domiciliation_file_url, '_blank')}
                  className="text-blue-600 hover:text-blue-700"
                >
                  <FileText className="h-4 w-4 mr-1" />
                  Voir
                </Button>
                <Button
                  size="sm"
                  onClick={() => handleDownload(data.contrat_domiciliation_file_url!, 'contrat_domiciliation.pdf')}
                  className="bg-blue-600 hover:bg-blue-700 text-white"
                >
                  <Download className="h-4 w-4 mr-1" />
                  Télécharger
                </Button>
              </div>
            </div>
          </div>
        )}

        {!data.quittance_file_url && !data.contrat_domiciliation_file_url && (
          <div className="text-center py-8 text-gray-500">
            Aucun document disponible pour cette étape.
          </div>
        )}
      </div>
    </div>
  );
};

export default Step3Documents; 