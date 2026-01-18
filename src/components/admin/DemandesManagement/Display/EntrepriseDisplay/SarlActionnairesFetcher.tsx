import React, { useState, useEffect } from 'react';
import { getSarlAssocies, getSignedUrlForPersonnePhysiquePieceIdentite, getSignedUrlForPersonnePhysiqueJustificatifDomicile, getSignedUrlForPersonneMoraleRepresentantPieceIdentite, getSignedUrlForPersonneMoraleRegistreCommerce, getSignedUrlForPersonneMoraleStatut, extractFilePath } from '../../../../../services/sarlService';

interface SarlActionnairesFetcherProps {
  demandeId: string;
}

const SarlActionnairesFetcher: React.FC<SarlActionnairesFetcherProps> = ({ 
  demandeId
}) => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fileUrls, setFileUrls] = useState<{ [key: string]: string }>({});

  useEffect(() => {
    fetchSarlData();
  }, [demandeId]);

  const fetchSarlData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Fetch SARL associates data
      const sarlData = await getSarlAssocies(demandeId);
      if (sarlData.error) throw sarlData.error;
      
      setData(sarlData);
      
      // Generate file URLs after setting data
      if (sarlData) {
        await generateFileUrls(sarlData);
      }
    } catch (err) {
      console.error('Error fetching SARL associés:', err);
      setError(err instanceof Error ? err.message : 'Erreur lors du chargement');
    } finally {
      setLoading(false);
    }
  };

  const generateFileUrls = async (data: any) => {
    const urls: { [key: string]: string } = {};
    
    try {
      // Generate signed URLs for SARL physical persons
      if (data.personnesPhysiques) {
        for (const personne of data.personnesPhysiques) {
          if (personne.piece_identite_url) {
            const filePath = extractFilePath(personne.piece_identite_url);
            const { signedUrl } = await getSignedUrlForPersonnePhysiquePieceIdentite(filePath);
            if (signedUrl) urls[`piece_identite_${personne.id}`] = signedUrl;
          }
          
          if (personne.justificatif_domicile_url) {
            const filePath = extractFilePath(personne.justificatif_domicile_url);
            const { signedUrl } = await getSignedUrlForPersonnePhysiqueJustificatifDomicile(filePath);
            if (signedUrl) urls[`justificatif_domicile_${personne.id}`] = signedUrl;
          }
        }
      }
      
      // Generate signed URLs for SARL legal entities
      if (data.personnesMorales) {
        for (const personne of data.personnesMorales) {
          if (personne.representant_piece_identite_url) {
            const filePath = extractFilePath(personne.representant_piece_identite_url);
            const { signedUrl } = await getSignedUrlForPersonneMoraleRepresentantPieceIdentite(filePath);
            if (signedUrl) urls[`representant_piece_identite_${personne.id}`] = signedUrl;
          }
          
          if (personne.registre_commerce_url) {
            const filePath = extractFilePath(personne.registre_commerce_url);
            const { signedUrl } = await getSignedUrlForPersonneMoraleRegistreCommerce(filePath);
            if (signedUrl) urls[`registre_commerce_${personne.id}`] = signedUrl;
          }
          
          if (personne.statut_url) {
            const filePath = extractFilePath(personne.statut_url);
            const { signedUrl } = await getSignedUrlForPersonneMoraleStatut(filePath);
            if (signedUrl) urls[`statut_${personne.id}`] = signedUrl;
          }
        }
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

  const renderPersonnePhysiqueRow = (personne: any, index: number) => (
    <tr key={personne.id || index} className="border-b last:border-0">
      <td className="px-3 py-2 align-top">
        <div className="font-semibold text-gray-900">
          {personne.nom} {personne.prenom}
        </div>
        <div className="text-xs text-gray-500">{personne.nationalite}</div>
      </td>
      <td className="px-3 py-2 text-sm align-top">
        <div>{personne.date_naissance} • {personne.lieu_naissance}</div>
        <div className="text-xs text-gray-500 mt-0.5">{personne.adresse_postale}</div>
      </td>
      <td className="px-3 py-2 text-sm align-top">
        <div>{personne.type_identite}</div>
        <div className="text-xs text-gray-500 mt-0.5">
          {personne.numero_identite} • {personne.date_validite}
        </div>
      </td>
      <td className="px-3 py-2 text-sm align-top">
        {personne.pourcentage && (
          <div className="mb-1">
            {personne.pourcentage}% du capital
          </div>
        )}
        {personne.role && (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700">
            {personne.role}
          </span>
        )}
      </td>
      <td className="px-3 py-2 text-sm align-top">
        <div className="flex flex-wrap gap-1">
          {renderFileLink(personne.piece_identite_url, "Pièce d'identité", `piece_identite_${personne.id}`)}
          {renderFileLink(personne.justificatif_domicile_url, "Justificatif de domicile", `justificatif_domicile_${personne.id}`)}
        </div>
      </td>
    </tr>
  );

  const renderPersonneMoraleRow = (personne: any, index: number) => (
    <tr key={personne.id || index} className="border-b last:border-0">
      <td className="px-3 py-2 align-top">
        <div className="font-semibold text-gray-900">
          {personne.nom_societe}
        </div>
        <div className="text-xs text-gray-500">RC {personne.numero_rc}</div>
      </td>
      <td className="px-3 py-2 text-sm align-top">
        <div>{personne.activite}</div>
        <div className="text-xs text-gray-500 mt-0.5">
          Représentant : {personne.representant_nom} {personne.representant_prenom}
        </div>
      </td>
      <td className="px-3 py-2 text-sm align-top">
        <div>{personne.representant_type_identite}</div>
        <div className="text-xs text-gray-500 mt-0.5">
          {personne.representant_numero_identite} • {personne.representant_date_validite}
        </div>
      </td>
      <td className="px-3 py-2 text-sm align-top">
        <div className="mb-1">
          {personne.pourcentage}% du capital
        </div>
        {personne.is_president && (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-600 text-white mr-1">
            Président
          </span>
        )}
      </td>
      <td className="px-3 py-2 text-sm align-top">
        <div className="flex flex-wrap gap-1">
          {renderFileLink(personne.representant_piece_identite_url, "Pièce d'identité représentant", `representant_piece_identite_${personne.id}`)}
          {renderFileLink(personne.registre_commerce_url, "Registre de commerce", `registre_commerce_${personne.id}`)}
          {renderFileLink(personne.statut_url, "Statuts de la société", `statut_${personne.id}`)}
        </div>
      </td>
    </tr>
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
        Aucune information SARL disponible.
      </div>
    );
  }

  const totalAssocies =
    (data.personnesPhysiques?.length || 0) + (data.personnesMorales?.length || 0);

  return (
    <div className="text-sm space-y-4">
      <div className="flex items-center justify-between mb-2">
        <div>
          <div className="font-semibold text-gray-800">Structure SARL - Associés multiples</div>
          <p className="text-xs text-gray-500 mt-0.5">
            Détail des associés personnes physiques et morales, avec leurs documents justificatifs.
          </p>
        </div>
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700">
          {totalAssocies} associé{totalAssocies > 1 ? 's' : ''}
        </span>
      </div>
      
      {data.personnesPhysiques && data.personnesPhysiques.length > 0 && (
        <div className="space-y-2">
          <div className="font-medium text-gray-700">
            Personnes physiques ({data.personnesPhysiques.length})
          </div>
          <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
            <table className="min-w-full text-xs md:text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-2 text-left font-semibold text-gray-700">Associé</th>
                  <th className="px-3 py-2 text-left font-semibold text-gray-700">Identité & adresse</th>
                  <th className="px-3 py-2 text-left font-semibold text-gray-700">Pièce d'identité</th>
                  <th className="px-3 py-2 text-left font-semibold text-gray-700">Participation / Rôle</th>
                  <th className="px-3 py-2 text-left font-semibold text-gray-700">Documents</th>
                </tr>
              </thead>
              <tbody>
                {data.personnesPhysiques.map((personne: any, index: number) =>
                  renderPersonnePhysiqueRow(personne, index)
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {data.personnesMorales && data.personnesMorales.length > 0 && (
        <div className="space-y-2">
          <div className="font-medium text-gray-700">
            Personnes morales ({data.personnesMorales.length})
          </div>
          <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
            <table className="min-w-full text-xs md:text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-2 text-left font-semibold text-gray-700">Société</th>
                  <th className="px-3 py-2 text-left font-semibold text-gray-700">Activité & représentant</th>
                  <th className="px-3 py-2 text-left font-semibold text-gray-700">Identité représentant</th>
                  <th className="px-3 py-2 text-left font-semibold text-gray-700">Participation / Rôle</th>
                  <th className="px-3 py-2 text-left font-semibold text-gray-700">Documents</th>
                </tr>
              </thead>
              <tbody>
                {data.personnesMorales.map((personne: any, index: number) =>
                  renderPersonneMoraleRow(personne, index)
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {(!data.personnesPhysiques || data.personnesPhysiques.length === 0) && 
       (!data.personnesMorales || data.personnesMorales.length === 0) && (
        <div className="text-gray-500">Aucun associé enregistré.</div>
      )}
    </div>
  );
};

export default SarlActionnairesFetcher; 