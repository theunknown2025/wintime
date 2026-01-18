import React, { useState, useEffect } from 'react';
import { supabase } from '../../../utils/supabaseClient';
import { FileText, Download, AlertCircle, Award, CheckCircle } from 'lucide-react';
import { Button } from '../../ui/button';

interface Step6DocumentsProps {
  demandeId: string;
}

interface FinalisationData {
  id: string;
  modele_j_file_path?: string;
  modele_j_file_url?: string;
  attestation_tp_file_path?: string;
  attestation_tp_file_url?: string;
  bulletin_notification_file_path?: string;
  bulletin_notification_file_url?: string;
  affiliation_cnss_file_path?: string;
  affiliation_cnss_file_url?: string;
  created_at: string;
  updated_at: string;
}

const documents = [
  {
    key: 'modele_j',
    title: 'Modèle J',
    description: 'Document de création d\'entreprise',
    color: 'text-blue-600',
    bgColor: 'bg-blue-50'
  },
  {
    key: 'attestation_tp',
    title: 'Attestation d\'inscription à la TP',
    description: 'Attestation de taxe professionnelle',
    color: 'text-green-600',
    bgColor: 'bg-green-50'
  },
  {
    key: 'bulletin_notification',
    title: 'Bulletin de notification de l\'identifiant fiscal',
    description: 'Notification fiscale officielle',
    color: 'text-blue-600',
    bgColor: 'bg-blue-50'
  },
  {
    key: 'affiliation_cnss',
    title: 'Affiliation à la CNSS',
    description: 'Document d\'affiliation sociale',
    color: 'text-orange-600',
    bgColor: 'bg-orange-50'
  }
];

const Step6Documents: React.FC<Step6DocumentsProps> = ({ demandeId }) => {
  const [data, setData] = useState<FinalisationData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError('');

        const { data: finalisationData, error: fetchError } = await supabase
          .from('finalisation')
          .select('*')
          .eq('demande_id', demandeId)
          .single();

        if (fetchError && fetchError.code !== 'PGRST116') {
          throw fetchError;
        }

        setData(finalisationData);
      } catch (error: any) {
        console.error('Error fetching step 6 data:', error);
        setError('Erreur lors du chargement des documents de finalisation.');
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
        Les documents de finalisation n'ont pas encore été générés.
      </div>
    );
  }

  const availableDocuments = documents.filter(doc => {
    const fileUrlKey = `${doc.key}_file_url` as keyof FinalisationData;
    return data[fileUrlKey];
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-green-50 to-blue-50 p-6 rounded-lg border border-green-200">
        <div className="flex items-center space-x-3 mb-3">
          <Award className="h-8 w-8 text-green-600" />
          <h3 className="text-xl font-semibold text-gray-800">Finalisation complète</h3>
        </div>
        <p className="text-gray-600 mb-2">
          Félicitations ! Votre entreprise est maintenant officiellement créée.
        </p>
        <p className="text-sm text-gray-500">
          Documents générés le {new Date(data.created_at).toLocaleDateString('fr-FR')}
        </p>
        <div className="mt-3 flex items-center space-x-2">
          <CheckCircle className="h-5 w-5 text-green-600" />
          <span className="text-sm font-medium text-green-700">
            {availableDocuments.length} document(s) administratif(s) disponible(s)
          </span>
        </div>
      </div>

      {/* Documents */}
      <div className="grid gap-4">
        {availableDocuments.map((doc) => {
          const fileUrlKey = `${doc.key}_file_url` as keyof FinalisationData;
          const fileUrl = data[fileUrlKey] as string;
          const fileName = `${doc.key.replace('_', '-')}.pdf`;

          return (
            <div key={doc.key} className={`border border-gray-200 rounded-lg p-6 ${doc.bgColor}`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <FileText className={`h-8 w-8 ${doc.color}`} />
                  <div>
                    <h4 className="text-lg font-semibold text-gray-900">{doc.title}</h4>
                    <p className="text-sm text-gray-600">{doc.description}</p>
                  </div>
                </div>
                <div className="flex space-x-3">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => window.open(fileUrl, '_blank')}
                    className="text-blue-600 hover:text-blue-700 border-blue-200 hover:border-blue-300"
                  >
                    <FileText className="h-4 w-4 mr-2" />
                    Voir
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => handleDownload(fileUrl, fileName)}
                    className="bg-blue-600 hover:bg-blue-700 text-white shadow-sm"
                  >
                    <Download className="h-4 w-4 mr-2" />
                    Télécharger
                  </Button>
                </div>
              </div>
            </div>
          );
        })}

        {availableDocuments.length === 0 && (
          <div className="text-center py-12 bg-gray-50 rounded-lg border border-gray-200">
            <Award className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">Finalisation en cours</h3>
            <p className="text-gray-500">
              Les documents administratifs finaux sont en cours de préparation.
            </p>
          </div>
        )}
      </div>

      {/* Download All Button */}
      {availableDocuments.length > 1 && (
        <div className="border-t border-gray-200 pt-6">
          <div className="text-center">
            <Button
              onClick={() => {
                availableDocuments.forEach((doc, index) => {
                  const fileUrlKey = `${doc.key}_file_url` as keyof FinalisationData;
                  const fileUrl = data[fileUrlKey] as string;
                  const fileName = `${doc.key.replace('_', '-')}.pdf`;
                  
                  // Stagger downloads to avoid browser blocking
                  setTimeout(() => {
                    handleDownload(fileUrl, fileName);
                  }, index * 500);
                });
              }}
              className="bg-gradient-to-r from-blue-600 to-blue-600 hover:from-blue-700 hover:to-blue-700 text-white px-6 py-3 text-lg font-medium shadow-lg"
            >
              <Download className="h-5 w-5 mr-2" />
              Télécharger tous les documents ({availableDocuments.length})
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Step6Documents; 