import React, { useState, useEffect } from 'react';
import { getSasauActionnaireByDemandeId, getSignedUrlForPieceIdentite, getSignedUrlForJustificatifDomicile, extractFilePath } from '../../../../../services/sasauService';

interface SasauActionnairesFetcherProps {
  demandeId: string;
}

const SasauActionnairesFetcher: React.FC<SasauActionnairesFetcherProps> = ({ 
  demandeId
}) => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fileUrls, setFileUrls] = useState<{ [key: string]: string }>({});

  useEffect(() => {
    fetchSasauData();
  }, [demandeId]);

  const fetchSasauData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Fetch SASAU shareholder data
      const { data: sasauData, error: sasauError } = await getSasauActionnaireByDemandeId(demandeId);
      if (sasauError) throw sasauError;
      
      setData(sasauData);
      
      // Generate file URLs after setting data
      if (sasauData) {
        await generateFileUrls(sasauData);
      }
    } catch (err) {
      console.error('Error fetching SASAU actionnaire:', err);
      setError(err instanceof Error ? err.message : 'Erreur lors du chargement');
    } finally {
      setLoading(false);
    }
  };

  const generateFileUrls = async (data: any) => {
    const urls: { [key: string]: string } = {};
    
    try {
      // Generate signed URLs for SASAU files
      if (data.piece_identite_url) {
        const filePath = extractFilePath(data.piece_identite_url);
        const { signedUrl } = await getSignedUrlForPieceIdentite(filePath);
        if (signedUrl) urls[`piece_identite_${data.id || 'main'}`] = signedUrl;
      }
      
      if (data.justificatif_domicile_url) {
        const filePath = extractFilePath(data.justificatif_domicile_url);
        const { signedUrl } = await getSignedUrlForJustificatifDomicile(filePath);
        if (signedUrl) urls[`justificatif_domicile_${data.id || 'main'}`] = signedUrl;
      }
      
      setFileUrls(urls);
    } catch (error) {
      console.error('Error generating file URLs:', error);
    }
  };

  const renderFileLink = (url: string | undefined, label: string, fileKey: string) => {
    if (!url) return null;
    
    const finalUrl = fileUrls[fileKey] || url;
    
    return (
      <button
        type="button"
        className="inline-flex items-center px-2.5 py-1 rounded-full bg-blue-50 text-xs font-medium text-blue-700 hover:bg-blue-100 mr-2 mb-2"
        onClick={() => window.open(finalUrl, '_blank', 'noopener,noreferrer')}
      >
        <span className="mr-1">📎</span>
        <span>{label}</span>
      </button>
    );
  };

  const renderSasauActionnaire = (actionnaire: any) => (
    <div className="rounded-lg border border-blue-100 bg-blue-50/40 px-4 py-3 shadow-sm">
      <div className="flex items-center justify-between mb-2">
        <div>
          <div className="font-semibold text-blue-900">Actionnaire unique (SASAU)</div>
          {actionnaire.capital_social && (
            <p className="text-xs text-blue-700 mt-0.5">
              Capital social déclaré : {actionnaire.capital_social} MAD
            </p>
          )}
        </div>
      </div>
      <div className="text-sm grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-1">
        <div>
          <div><span className="font-medium">Nom:</span> {actionnaire.nom} {actionnaire.prenom}</div>
          <div><span className="font-medium">Nationalité:</span> {actionnaire.nationalite}</div>
          <div><span className="font-medium">Date de naissance:</span> {actionnaire.date_naissance}</div>
          <div><span className="font-medium">Lieu de naissance:</span> {actionnaire.lieu_naissance}</div>
        </div>
        <div>
          <div><span className="font-medium">Type d'identité:</span> {actionnaire.type_identite}</div>
          <div><span className="font-medium">Numéro d'identité:</span> {actionnaire.numero_identite}</div>
          <div><span className="font-medium">Date de validité:</span> {actionnaire.date_validite}</div>
          <div><span className="font-medium">Adresse:</span> {actionnaire.adresse_postale}</div>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-1">
        {renderFileLink(actionnaire.piece_identite_url, "Pièce d'identité", `piece_identite_${actionnaire.id || 'main'}`)}
        {renderFileLink(actionnaire.justificatif_domicile_url, "Justificatif de domicile", `justificatif_domicile_${actionnaire.id || 'main'}`)}
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="flex justify-center items-center p-4">
        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-500"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-red-500 text-sm p-4">
        Erreur: {error}
      </div>
    );
  }

  if (!data) {
    return (
      <div className="text-gray-500 text-sm">
        Aucune information SASAU disponible.
      </div>
    );
  }

  return (
    <div className="text-sm space-y-2">
      <div className="font-semibold text-gray-800">
        Structure SASAU - Actionnaire unique
      </div>
      {renderSasauActionnaire(data)}
    </div>
  );
};

export default SasauActionnairesFetcher; 