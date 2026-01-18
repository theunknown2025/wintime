import React, { useState, useEffect } from 'react';
import { supabase } from '../../../utils/supabaseClient';
import { FileText, Download, AlertCircle, CheckCircle, Clock, RefreshCw, ExternalLink } from 'lucide-react';
import { Button } from '../../ui/button';

interface Step2DocumentsProps {
  demandeId: string;
}

interface DocumentsJuridiqueData {
  id: string;
  demande_id: string;
  statuts_processed: boolean;
  statuts_url?: string;
  contrat_domiciliation_url?: string;
  pv_sas_sasau_url?: string;
  mandat_url?: string;
  documents_complementaires_urls?: string | string[]; // JSONB can be string or array
  created_at: string;
  updated_at: string;
}

interface DocumentInfo {
  id: string;
  name: string;
  description: string;
  url?: string;
  icon: React.ReactNode;
  color: string;
  fileName: string;
}

interface ComplementaryDocument {
  url: string;
  fileName: string;
  index: number;
}

const Step2Documents: React.FC<Step2DocumentsProps> = ({ demandeId }) => {
  const [data, setData] = useState<DocumentsJuridiqueData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError('');

      console.log('🔍 Fetching documents for demande:', demandeId);

      const { data: documentsData, error: fetchError } = await supabase
        .from('documents_juridique')
        .select('*, documents_complementaires_urls')
        .eq('demande_id', demandeId)
        .single();

      if (fetchError && fetchError.code !== 'PGRST116') {
        console.error('❌ Database error:', fetchError);
        throw fetchError;
      }

      console.log('✅ Fetched documents data:', documentsData);
      setData(documentsData);
    } catch (error: any) {
      console.error('❌ Error fetching step 2 documents:', error);
      setError('Erreur lors du chargement des documents juridiques: ' + error.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (demandeId) {
      fetchData();
    }
  }, [demandeId]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchData();
  };

  const handleDownload = async (fileUrl: string, fileName: string) => {
    try {
      console.log('📥 Attempting to download:', fileUrl);
      
      if (!fileUrl) {
        alert('URL du fichier non disponible');
        return;
      }

      // For Supabase storage URLs, we can download directly
      const link = document.createElement('a');
      link.href = fileUrl;
      link.download = fileName;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      console.log('✅ Download initiated successfully');
    } catch (error) {
      console.error('❌ Download error:', error);
      alert('Erreur lors du téléchargement du fichier. Veuillez réessayer.');
    }
  };

  const handleView = async (fileUrl: string) => {
    try {
      console.log('👁️ Attempting to view:', fileUrl);
      
      if (!fileUrl) {
        alert('URL du fichier non disponible');
        return;
      }

      // Open the PDF directly in a new tab
      window.open(fileUrl, '_blank', 'noopener,noreferrer');
      console.log('✅ File opened successfully');
    } catch (error) {
      console.error('❌ View error:', error);
      alert('Erreur lors de l\'ouverture du fichier. Veuillez réessayer.');
    }
  };

  const getDocuments = (): DocumentInfo[] => {
    if (!data) return [];

    return [
      {
        id: 'statuts',
        name: 'Statuts',
        description: 'Document juridique définissant la structure et le fonctionnement de votre entreprise',
        url: data.statuts_url,
        icon: <FileText className="h-6 w-6 text-blue-600" />,
        color: 'blue',
        fileName: data.statuts_url ? extractFileName(data.statuts_url) || 'statuts.pdf' : 'statuts.pdf'
      },
      {
        id: 'contrat_domiciliation',
        name: 'Contrat de domiciliation',
        description: 'Contrat établissant le siège social de l\'entreprise',
        url: data.contrat_domiciliation_url,
        icon: <FileText className="h-6 w-6 text-blue-600" />,
        color: 'blue',
        fileName: data.contrat_domiciliation_url ? extractFileName(data.contrat_domiciliation_url) || 'contrat_domiciliation.pdf' : 'contrat_domiciliation.pdf'
      },
      {
        id: 'pv_sas_sasau',
        name: 'PV (SAS ou SAS AU)',
        description: 'Procès-verbal requis pour les sociétés SAS ou SAS AU',
        url: data.pv_sas_sasau_url,
        icon: <FileText className="h-6 w-6 text-green-600" />,
        color: 'green',
        fileName: data.pv_sas_sasau_url ? extractFileName(data.pv_sas_sasau_url) || 'pv_sas_sasau.pdf' : 'pv_sas_sasau.pdf'
      },
      {
        id: 'mandat',
        name: 'Mandat',
        description: 'Document de mandat pour représentation légale',
        url: data.mandat_url,
        icon: <FileText className="h-6 w-6 text-orange-600" />,
        color: 'orange',
        fileName: data.mandat_url ? extractFileName(data.mandat_url) || 'mandat.pdf' : 'mandat.pdf'
      }
    ];
  };

  // Helper function to extract filename from URL
  const extractFileName = (url: string): string | null => {
    try {
      const urlPath = new URL(url).pathname;
      const fileName = urlPath.split('/').pop();
      return fileName || null;
    } catch {
      return null;
    }
  };

  // Get complementary documents from data
  const getComplementaryDocuments = (): ComplementaryDocument[] => {
    if (!data || !data.documents_complementaires_urls) return [];

    try {
      // Parse JSON if it's a string, otherwise use as array
      let urls: string[] = [];
      if (typeof data.documents_complementaires_urls === 'string') {
        urls = JSON.parse(data.documents_complementaires_urls);
      } else if (Array.isArray(data.documents_complementaires_urls)) {
        urls = data.documents_complementaires_urls;
      }

      return urls.map((url, index) => {
        const fileName = extractFileName(url) || `Document complémentaire ${index + 1}`;
        // Clean up filename (remove query params if any)
        const cleanFileName = fileName.split('?')[0];
        return {
          url,
          fileName: cleanFileName,
          index: index + 1
        };
      });
    } catch (error) {
      console.error('Error parsing complementary documents URLs:', error);
      return [];
    }
  };

  const getStatusIcon = (hasUrl: boolean) => {
    if (hasUrl) {
      return <CheckCircle className="h-5 w-5 text-green-600" />;
    }
    return <Clock className="h-5 w-5 text-gray-400" />;
  };

  const getStatusText = (hasUrl: boolean) => {
    if (hasUrl) {
      return 'Disponible';
    }
    return 'En attente';
  };

  const getStatusColor = (hasUrl: boolean) => {
    if (hasUrl) {
      return 'text-green-600 bg-green-50 border-green-200';
    }
    return 'text-gray-500 bg-gray-50 border-gray-200';
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mb-4"></div>
        <p className="text-gray-500">Chargement des documents juridiques...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 bg-red-50 border border-red-200 rounded-md">
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <AlertCircle className="h-5 w-5 text-red-500 mr-2" />
            <div>
              <span className="text-red-700 font-medium">Erreur de chargement</span>
              <p className="text-red-600 text-sm mt-1">{error}</p>
            </div>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={handleRefresh}
            disabled={refreshing}
            className="text-red-600 border-red-300 hover:bg-red-50"
          >
            {refreshing ? (
              <RefreshCw className="h-4 w-4 animate-spin" />
            ) : (
              'Réessayer'
            )}
          </Button>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="text-center py-8 text-gray-500">
        <FileText className="h-12 w-12 text-gray-300 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">Documents juridiques non traités</h3>
        <p className="text-gray-500 mb-4">
          Les documents juridiques n'ont pas encore été générés par l'administrateur.
        </p>
        <Button
          variant="outline"
          onClick={handleRefresh}
          disabled={refreshing}
          className="text-blue-600 border-blue-300 hover:bg-blue-50"
        >
          {refreshing ? (
            <>
              <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
              Actualisation...
            </>
          ) : (
            <>
              <RefreshCw className="h-4 w-4 mr-2" />
              Actualiser
            </>
          )}
        </Button>
      </div>
    );
  }

  const documents = getDocuments();
  const availableDocuments = documents.filter(doc => doc.url);
  const totalDocuments = documents.length;
  const complementaryDocuments = getComplementaryDocuments();

  return (
    <div className="space-y-6">
      {/* Header Summary */}
      <div className="bg-gradient-to-r from-blue-50 to-blue-50 p-6 rounded-lg border border-blue-200">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-gray-800 mb-2">Documents juridiques</h3>
            <p className="text-sm text-gray-600">
              Généré le {new Date(data.created_at).toLocaleDateString('fr-FR')} 
              {data.updated_at !== data.created_at && (
                <span className="ml-2 text-gray-500">
                  (Mis à jour le {new Date(data.updated_at).toLocaleDateString('fr-FR')})
                </span>
              )}
            </p>
          </div>
          <div className="text-right">
            <div className="flex items-center space-x-2 mb-1">
              <CheckCircle className="h-5 w-5 text-green-600" />
              <span className="text-sm font-medium text-gray-700">
                {availableDocuments.length + complementaryDocuments.length}/{totalDocuments + (complementaryDocuments.length > 0 ? 1 : 0)} documents disponibles
              </span>
            </div>
            <div className="flex items-center space-x-2">
              <div className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium border ${
                data.statuts_processed 
                  ? 'text-green-600 bg-green-50 border-green-200' 
                  : 'text-yellow-600 bg-yellow-50 border-yellow-200'
              }`}>
                {data.statuts_processed ? 'Traité' : 'En cours'}
              </div>
              <Button
                size="sm"
                variant="ghost"
                onClick={handleRefresh}
                disabled={refreshing}
                className="text-gray-500 hover:text-gray-700"
              >
                <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Documents Grid */}
      <div className="grid gap-4">
        {documents.map((document) => (
          <div key={document.id} className="border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between">
              <div className="flex items-start space-x-4 flex-1">
                <div className={`p-3 rounded-full bg-${document.color}-50 flex-shrink-0`}>
                  {document.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="font-medium text-gray-900 mb-1">{document.name}</h4>
                  <p className="text-sm text-gray-500 mb-3">{document.description}</p>
                  
                  <div className="flex items-center space-x-3 mb-2">
                    {getStatusIcon(!!document.url)}
                    <span className={`text-xs font-medium px-2 py-1 rounded-full border ${getStatusColor(!!document.url)}`}>
                      {getStatusText(!!document.url)}
                    </span>
                    {document.url && (
                      <span className="text-xs text-gray-400 flex items-center">
                        <FileText className="h-3 w-3 mr-1" />
                        PDF • {document.fileName}
                      </span>
                    )}
                  </div>

                  {/* Show URL for debugging */}
                  {document.url && (
                    <div className="text-xs text-gray-400 mt-1">
                      <span className="font-mono break-all">{document.url}</span>
                    </div>
                  )}
                </div>
              </div>
              
              {/* Action Buttons */}
              <div className="flex space-x-2 flex-shrink-0 ml-4">
                {document.url ? (
                  <>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleView(document.url!)}
                      className="text-blue-600 hover:text-blue-700 border-blue-200 hover:border-blue-300"
                    >
                      <ExternalLink className="h-4 w-4 mr-1" />
                      Ouvrir
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => handleDownload(document.url!, document.fileName)}
                      className="bg-blue-600 hover:bg-blue-700 text-white"
                    >
                      <Download className="h-4 w-4 mr-1" />
                      Télécharger
                    </Button>
                  </>
                ) : (
                  <div className="flex items-center text-sm text-gray-500 bg-gray-50 px-3 py-2 rounded">
                    <Clock className="h-4 w-4 mr-1" />
                    Non disponible
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Complementary Documents Section */}
      {complementaryDocuments.length > 0 && (
        <div className="mt-6">
          <div className="border border-purple-200 rounded-lg p-6 bg-gradient-to-r from-purple-50 to-purple-50">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-3">
                <div className="p-3 rounded-full bg-purple-100 flex-shrink-0">
                  <FileText className="h-6 w-6 text-purple-600" />
                </div>
                <div>
                  <h4 className="font-medium text-gray-900">Documents Complémentaires</h4>
                  <p className="text-sm text-gray-500">
                    {complementaryDocuments.length} document(s) complémentaire(s) disponible(s)
                  </p>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <CheckCircle className="h-5 w-5 text-green-600" />
                <span className="text-xs font-medium px-2 py-1 rounded-full border text-green-600 bg-green-50 border-green-200">
                  Disponible
                </span>
              </div>
            </div>

            <div className="space-y-3 mt-4">
              {complementaryDocuments.map((compDoc) => (
                <div
                  key={compDoc.index}
                  className="flex items-center justify-between p-4 bg-white rounded-lg border border-purple-200 hover:shadow-md transition-shadow"
                >
                  <div className="flex items-center space-x-3 flex-1 min-w-0">
                    <FileText className="h-5 w-5 text-purple-600 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {compDoc.fileName}
                      </p>
                      <p className="text-xs text-gray-500 mt-1">
                        Document complémentaire {compDoc.index}
                      </p>
                    </div>
                  </div>
                  <div className="flex space-x-2 flex-shrink-0 ml-4">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleView(compDoc.url)}
                      className="text-purple-600 hover:text-purple-700 border-purple-200 hover:border-purple-300"
                    >
                      <ExternalLink className="h-4 w-4 mr-1" />
                      Ouvrir
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => handleDownload(compDoc.url, compDoc.fileName)}
                      className="bg-purple-600 hover:bg-purple-700 text-white"
                    >
                      <Download className="h-4 w-4 mr-1" />
                      Télécharger
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* No documents message */}
      {availableDocuments.length === 0 && complementaryDocuments.length === 0 && (
        <div className="text-center py-8 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
          <FileText className="h-12 w-12 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Aucun document disponible</h3>
          <p className="text-gray-500 max-w-md mx-auto mb-4">
            Les documents juridiques sont en cours de traitement par notre équipe. 
            Vous recevrez une notification lorsqu'ils seront prêts.
          </p>
          <Button
            variant="outline"
            onClick={handleRefresh}
            disabled={refreshing}
            className="text-blue-600 border-blue-300 hover:bg-blue-50"
          >
            {refreshing ? (
              <>
                <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                Vérifier à nouveau
              </>
            ) : (
              <>
                <RefreshCw className="h-4 w-4 mr-2" />
                Vérifier à nouveau
              </>
            )}
          </Button>
        </div>
      )}

      {/* Processing info */}
      {data.statuts_processed && (availableDocuments.length > 0 || complementaryDocuments.length > 0) && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <div className="flex items-center">
            <CheckCircle className="h-5 w-5 text-green-600 mr-2" />
            <div>
              <h4 className="font-medium text-green-800">Documents traités avec succès</h4>
              <p className="text-sm text-green-700 mt-1">
                Vos documents juridiques ont été générés et sont maintenant disponibles au téléchargement.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Debug Info - Enhanced */}
      {process.env.NODE_ENV === 'development' && (
        <div className="mt-4 p-4 bg-gray-100 rounded text-xs text-gray-600 font-mono">
          <strong className="text-gray-800">🔧 Debug Info:</strong>
          <br />
          <strong>Demande ID:</strong> {demandeId}
          <br />
          <strong>Data loaded:</strong> {data ? '✅ Yes' : '❌ No'}
          <br />
          {data && (
            <>
              <strong>Statuts processed:</strong> {data.statuts_processed ? '✅ Yes' : '❌ No'}
              <br />
              <strong>Available URLs:</strong> {availableDocuments.length}/{totalDocuments}
              <br />
              <strong>Complementary Documents:</strong> {complementaryDocuments.length}
              <br />
              <strong>URLs found:</strong>
              <ul className="ml-4 mt-1">
                <li>• Statuts: {data.statuts_url ? '✅' : '❌'}</li>
                <li>• Contrat: {data.contrat_domiciliation_url ? '✅' : '❌'}</li>
                <li>• PV: {data.pv_sas_sasau_url ? '✅' : '❌'}</li>
                <li>• Mandat: {data.mandat_url ? '✅' : '❌'}</li>
                <li>• Documents Complémentaires: {complementaryDocuments.length > 0 ? `✅ (${complementaryDocuments.length})` : '❌'}</li>
              </ul>
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default Step2Documents; 