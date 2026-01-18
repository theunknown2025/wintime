import React, { useState, useEffect } from 'react';
import { getSarlGeranceByDemandeId } from '../../../../../services/sarlGeranceService';
import { getSasGeranceByDemandeId } from '../../../../../services/sasGeranceService';
import { getSarlauGeranceByDemandeId } from '../../../../../services/sarlauGeranceService';
import { getSasauGeranceByDemandeId } from '../../../../../services/sasauGeranceService';

interface GeranceFetcherProps {
  demandeId: string;
  formeJuridique: string;
  structure: string;
}

const GeranceFetcher: React.FC<GeranceFetcherProps> = ({ 
  demandeId, 
  formeJuridique, 
  structure 
}) => {
  const [geranceData, setGeranceData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchGeranceData();
  }, [demandeId, formeJuridique, structure]);

  const fetchGeranceData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const isSarl = formeJuridique?.toLowerCase() === 'sarl';
      const isSas = formeJuridique?.toLowerCase() === 'sas';
      const isSeul = structure?.toLowerCase() === 'seul';

      let result = null;

      if (isSarl) {
        if (isSeul) {
          // SARLAU - Single partner SARL
          const { data, error } = await getSarlauGeranceByDemandeId(demandeId);
          if (error) throw error;
          result = data;
        } else {
          // SARL - Multiple partners SARL
          const { data, error } = await getSarlGeranceByDemandeId(demandeId);
          if (error) throw error;
          result = data;
        }
      } else if (isSas) {
        if (isSeul) {
          // SASAU - Single partner SAS
          const { data, error } = await getSasauGeranceByDemandeId(demandeId);
          if (error) throw error;
          result = data;
        } else {
          // SAS - Multiple partners SAS
          const { data, error } = await getSasGeranceByDemandeId(demandeId);
          if (error) throw error;
          result = data;
        }
      }

      setGeranceData(result);
    } catch (err) {
      console.error('Error fetching gérance data:', err);
      setError(err instanceof Error ? err.message : 'Erreur lors du chargement');
    } finally {
      setLoading(false);
    }
  };

  const renderGerantRow = (gerant: any, index?: number) => (
    <tr key={gerant.id || index || 0} className="border-b last:border-0">
      <td className="px-3 py-2 align-top">
        <div className="font-semibold text-gray-900">
          {gerant.nom} {gerant.prenom}
        </div>
      </td>
      <td className="px-3 py-2 text-sm align-top">
        <div>{(gerant.typeIdentite || gerant.type_identite) || '—'}</div>
        <div className="text-xs text-gray-500 mt-0.5">
          {(gerant.numeroIdentite || gerant.numero_identite) || '—'} • {(gerant.dateValidite || gerant.date_validite) || '—'}
        </div>
      </td>
      <td className="px-3 py-2 text-sm align-top">
        <div>{(gerant.adressePostale || gerant.adresse_postale) || '—'}</div>
      </td>
    </tr>
  );

  const renderPersonnePhysiqueRow = (personne: any, index?: number) => (
    <tr key={personne.id || index || 0} className="border-b last:border-0">
      <td className="px-3 py-2 align-top">
        <div className="font-semibold text-gray-900">
          {personne.nom} {personne.prenom}
        </div>
      </td>
      <td className="px-3 py-2 text-sm align-top">
        <div>{(personne.typeIdentite || personne.type_identite) || '—'}</div>
        <div className="text-xs text-gray-500 mt-0.5">
          {(personne.numeroIdentite || personne.numero_identite) || '—'} • {(personne.dateValidite || personne.date_validite) || '—'}
        </div>
      </td>
      <td className="px-3 py-2 text-sm align-top">
        <div>{(personne.adressePostale || personne.adresse_postale) || '—'}</div>
      </td>
      <td className="px-3 py-2 text-sm align-top">
        {personne.role || '—'}
      </td>
    </tr>
  );

  const renderPersonneMoraleRow = (personne: any, index?: number) => (
    <tr key={index || 0} className="border-b last:border-0">
      <td className="px-3 py-2 align-top">
        <div className="font-semibold text-gray-900">
          {personne.nomSociete || personne.nom_societe}
        </div>
        <div className="text-xs text-gray-500">
          {(personne.activiteSociete || personne.activite_societe || personne.activite) || '—'}
        </div>
      </td>
      <td className="px-3 py-2 text-sm align-top">
        <div>
          {(personne.representantLegal?.nomPrenom || personne.representant_nom_prenom || `${personne.representant_nom} ${personne.representant_prenom}`) || '—'}
        </div>
        <div className="text-xs text-gray-500 mt-0.5">
          {(personne.representant_type_identite) || '—'}
        </div>
      </td>
      <td className="px-3 py-2 text-sm align-top">
        <div>
          {(personne.representant_numero_identite) || '—'}
        </div>
        <div className="text-xs text-gray-500 mt-0.5">
          {(personne.representant_date_validite) || '—'}
        </div>
      </td>
      <td className="px-3 py-2 text-sm align-top">
        <div className="mb-1">
          {(personne.nombreParts || personne.nombre_parts) ?? '—'} parts
        </div>
        <div className="text-xs text-gray-500">
          Président : {(personne.estPresident || personne.est_president) ? 'Oui' : 'Non'}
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

  if (!geranceData) {
    return (
      <div className="text-gray-500 text-sm">
        Aucune information de gérance disponible.
      </div>
    );
  }

  const isSarl = formeJuridique?.toLowerCase() === 'sarl';
  const isSas = formeJuridique?.toLowerCase() === 'sas';
  const isSeul = structure?.toLowerCase() === 'seul';

  return (
    <div className="text-sm space-y-4">
      {/* Basic information */}
      <div className="space-y-2">
        <div><strong>Type de société:</strong> {formeJuridique?.toUpperCase()}{isSeul ? 'AU' : ''}</div>
        
        {isSarl && (
          <>
            <div><strong>Type de gérance:</strong> {geranceData.type_gerance || 'Non spécifié'}</div>
            <div><strong>Gérants non associés:</strong> {geranceData.has_gerants_non_associes ? 'Oui' : 'Non'}</div>
            <div><strong>Nombre de gérants:</strong> {geranceData.nombre_gerants}</div>
          </>
        )}
        
        {isSas && (
          <>
            <div><strong>Membres non actionnaires:</strong> {geranceData.has_membres_non_actionnaires ? 'Oui' : 'Non'}</div>
            <div><strong>Nombre de personnes physiques:</strong> {geranceData.nombre_personnes_physiques}</div>
            <div><strong>Nombre de personnes morales:</strong> {geranceData.nombre_personnes_morales}</div>
          </>
        )}
      </div>

      {/* SARL/SARLAU Gérants */}
      {isSarl && geranceData.gerants && geranceData.gerants.length > 0 && (
        <div className="space-y-2">
          <div className="font-medium mb-1">Gérants ({geranceData.gerants.length})</div>
          <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
            <table className="min-w-full text-xs md:text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-2 text-left font-semibold text-gray-700">Gérant</th>
                  <th className="px-3 py-2 text-left font-semibold text-gray-700">Identité</th>
                  <th className="px-3 py-2 text-left font-semibold text-gray-700">Adresse</th>
                </tr>
              </thead>
              <tbody>
                {geranceData.gerants.map((gerant: any, index: number) =>
                  renderGerantRow(gerant, index)
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SAS/SASAU Direction - Personnes Physiques */}
      {isSas && geranceData.personnesPhysiques && geranceData.personnesPhysiques.length > 0 && (
        <div className="space-y-2">
          <div className="font-medium mb-1">
            Direction - Personnes physiques ({geranceData.personnesPhysiques.length})
          </div>
          <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
            <table className="min-w-full text-xs md:text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-2 text-left font-semibold text-gray-700">Membre</th>
                  <th className="px-3 py-2 text-left font-semibold text-gray-700">Identité</th>
                  <th className="px-3 py-2 text-left font-semibold text-gray-700">Adresse</th>
                  <th className="px-3 py-2 text-left font-semibold text-gray-700">Rôle</th>
                </tr>
              </thead>
              <tbody>
                {geranceData.personnesPhysiques.map((personne: any, index: number) =>
                  renderPersonnePhysiqueRow(personne, index)
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SAS/SASAU Direction - Personnes Morales */}
      {isSas && geranceData.personnesMorales && geranceData.personnesMorales.length > 0 && (
        <div className="space-y-2">
          <div className="font-medium mb-1">
            Direction - Personnes morales ({geranceData.personnesMorales.length})
          </div>
          <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
            <table className="min-w-full text-xs md:text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-2 text-left font-semibold text-gray-700">Société</th>
                  <th className="px-3 py-2 text-left font-semibold text-gray-700">Représentant</th>
                  <th className="px-3 py-2 text-left font-semibold text-gray-700">Identité représentant</th>
                  <th className="px-3 py-2 text-left font-semibold text-gray-700">Participation</th>
                </tr>
              </thead>
              <tbody>
                {geranceData.personnesMorales.map((personne: any, index: number) =>
                  renderPersonneMoraleRow(personne, index)
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* No data messages */}
      {isSarl && (!geranceData.gerants || geranceData.gerants.length === 0) && (
        <div className="text-gray-500">Aucun gérant enregistré.</div>
      )}

      {isSas && 
       (!geranceData.personnesPhysiques || geranceData.personnesPhysiques.length === 0) && 
       (!geranceData.personnesMorales || geranceData.personnesMorales.length === 0) && (
        <div className="text-gray-500">Aucun membre de direction enregistré.</div>
      )}
    </div>
  );
};

export default GeranceFetcher; 