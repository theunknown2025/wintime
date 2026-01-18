import React, { useState, useEffect } from 'react';
import { getSarlauAssocieByDemandeId } from '../../../../../services/sarlauService';

interface SarlauActionnairesFetcherProps {
  demandeId: string;
}

const SarlauActionnairesFetcher: React.FC<SarlauActionnairesFetcherProps> = ({ 
  demandeId
}) => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchSarlauData();
  }, [demandeId]);

  const fetchSarlauData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Fetch SARLAU associate data
      const { data: sarlauData, error: sarlauError } = await getSarlauAssocieByDemandeId(demandeId);
      if (sarlauError) throw sarlauError;
      
      setData(sarlauData);
    } catch (err) {
      console.error('Error fetching SARLAU associé:', err);
      setError(err instanceof Error ? err.message : 'Erreur lors du chargement');
    } finally {
      setLoading(false);
    }
  };

  const renderFileLink = (url: string | undefined, label: string) => {
    if (!url) return null;
    
    return (
      <button
        type="button"
        className="inline-flex items-center px-2.5 py-1 rounded-full bg-blue-50 text-xs font-medium text-blue-700 hover:bg-blue-100 mr-2 mb-2"
        onClick={() => window.open(url, '_blank', 'noopener,noreferrer')}
      >
        <span className="mr-1">📎</span>
        <span>{label}</span>
      </button>
    );
  };

  const renderSarlauAssocie = (associe: any) => (
    <div className="rounded-lg border border-emerald-100 bg-emerald-50/40 px-4 py-3 shadow-sm">
      <div className="flex items-center justify-between mb-2">
        <div>
          <div className="font-semibold text-emerald-900">Associé unique (SARLAU)</div>
          {associe.capital_social && (
            <p className="text-xs text-emerald-700 mt-0.5">
              Capital social déclaré : {associe.capital_social} MAD
            </p>
          )}
        </div>
        {associe.is_gerant && (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-600 text-white">
            Gérant
          </span>
        )}
      </div>
      <div className="text-sm grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-1">
        <div>
          <div><span className="font-medium">Nom:</span> {associe.nom} {associe.prenom}</div>
          <div><span className="font-medium">Nationalité:</span> {associe.nationalite}</div>
          <div><span className="font-medium">Date de naissance:</span> {associe.date_naissance}</div>
          <div><span className="font-medium">Lieu de naissance:</span> {associe.lieu_naissance}</div>
        </div>
        <div>
          <div><span className="font-medium">Type d'identité:</span> {associe.type_identite}</div>
          <div><span className="font-medium">Numéro d'identité:</span> {associe.numero_identite}</div>
          <div><span className="font-medium">Date de validité:</span> {associe.date_validite}</div>
          <div><span className="font-medium">Adresse:</span> {associe.adresse_postale}</div>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-1">
        {renderFileLink(associe.piece_identite_url, "Pièce d'identité")}
        {renderFileLink(associe.justificatif_domicile_url, "Justificatif de domicile")}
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
        Aucune information SARLAU disponible.
      </div>
    );
  }

  return (
    <div className="text-sm space-y-2">
      <div className="font-semibold text-gray-800">
        Structure SARLAU - Associé unique
      </div>
      {renderSarlauAssocie(data)}
    </div>
  );
};

export default SarlauActionnairesFetcher; 