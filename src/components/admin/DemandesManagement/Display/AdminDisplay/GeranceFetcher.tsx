import React, { useState, useEffect } from 'react';
import { getSarlGeranceByDemandeId } from '../../../../../services/sarlGeranceService';
import { getSasGeranceByDemandeId } from '../../../../../services/sasGeranceService';
import { getSarlauGeranceByDemandeId } from '../../../../../services/sarlauGeranceService';
import { getSasauGeranceByDemandeId } from '../../../../../services/sasauGeranceService';
import { supabase } from '../../../../../utils/supabaseClient';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

interface GeranceFetcherProps {
  demandeId: string;
  formeJuridique: string;
  structure: string;
}

interface AdminEdit {
  data?: any;
  updated_at: string;
  admin_user_name: string;
}

const GeranceFetcher: React.FC<GeranceFetcherProps> = ({ 
  demandeId, 
  formeJuridique, 
  structure 
}) => {
  const [originalData, setOriginalData] = useState<any>(null);
  const [adminEdit, setAdminEdit] = useState<AdminEdit | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const formatDate = (date: string) => {
    return format(new Date(date), 'dd MMM yyyy HH:mm', { locale: fr });
  };

  useEffect(() => {
    fetchData();
  }, [demandeId, formeJuridique, structure]);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const isSarl = formeJuridique?.toLowerCase() === 'sarl';
      const isSas = formeJuridique?.toLowerCase() === 'sas';
      const isSeul = structure?.toLowerCase() === 'seul';

      let originalResult = null;
      let tableName = '';

      // Fetch original data based on company type
      if (isSarl) {
        if (isSeul) {
          // SARLAU - Single partner SARL
          const { data, error } = await getSarlauGeranceByDemandeId(demandeId);
          if (error) throw error;
          originalResult = data;
          tableName = 'sarlau_gerance';
        } else {
          // SARL - Multiple partners SARL
          const { data, error } = await getSarlGeranceByDemandeId(demandeId);
          if (error) throw error;
          originalResult = data;
          tableName = 'sarl_gerance';
        }
      } else if (isSas) {
        if (isSeul) {
          // SASAU - Single partner SAS
          const { data, error } = await getSasauGeranceByDemandeId(demandeId);
          if (error) throw error;
          originalResult = data;
          tableName = 'sasau_gerance';
        } else {
          // SAS - Multiple partners SAS
          const { data, error } = await getSasGeranceByDemandeId(demandeId);
          if (error) throw error;
          originalResult = data;
          tableName = 'sas_gerance';
        }
      }

      setOriginalData(originalResult);

      // Fetch admin edits based on table name
      if (tableName) {
        const { data: adminData, error: adminError } = await supabase
          .from(tableName)
          .select(`
            *,
            admin_users!inner(full_name)
          `)
          .eq('demande_id', demandeId)
          .not('edited_by', 'is', null)
          .order('updated_at', { ascending: false })
          .limit(1)
          .maybeSingle();

        if (adminError && adminError.code !== 'PGRST116') {
          console.warn('Error fetching admin edits:', adminError);
        }

        if (adminData) {
          setAdminEdit({
            data: adminData,
            updated_at: adminData.updated_at,
            admin_user_name: (adminData.admin_users as any)?.full_name || 'Admin'
          });
        }
      }
    } catch (err) {
      console.error('Error fetching gérance data:', err);
      setError(err instanceof Error ? err.message : 'Erreur lors du chargement');
    } finally {
      setLoading(false);
    }
  };

  const getDisplayData = () => {
    return adminEdit?.data ?? originalData;
  };

  const isEdited = () => {
    return adminEdit !== null;
  };

  const renderGerant = (gerant: any, index?: number) => (
    <div key={gerant.id || index || 0} className="border-l-2 border-gray-200 pl-3 mb-3">
      <div className="font-medium text-gray-800">Gérant {index !== undefined ? `${index + 1}` : ''}</div>
      <div className="text-sm space-y-1 mt-1">
        <div><strong>Nom:</strong> {gerant.nom} {gerant.prenom}</div>
        <div><strong>Nationalité:</strong> {gerant.nationalite}</div>
        <div><strong>Date de naissance:</strong> {gerant.dateNaissance || gerant.date_naissance}</div>
        <div><strong>Lieu de naissance:</strong> {gerant.lieuNaissance || gerant.lieu_naissance}</div>
        <div><strong>Type d'identité:</strong> {gerant.typeIdentite || gerant.type_identite}</div>
        <div><strong>Numéro d'identité:</strong> {gerant.numeroIdentite || gerant.numero_identite}</div>
        <div><strong>Date de validité:</strong> {gerant.dateValidite || gerant.date_validite}</div>
        <div><strong>Adresse:</strong> {gerant.adressePostale || gerant.adresse_postale}</div>
      </div>
    </div>
  );

  const renderPersonnePhysique = (personne: any, index?: number) => (
    <div key={personne.id || index || 0} className="border-l-2 border-gray-200 pl-3 mb-3">
      <div className="font-medium text-gray-800">Personne Physique {index !== undefined ? `${index + 1}` : ''}</div>
      <div className="text-sm space-y-1 mt-1">
        <div><strong>Nom:</strong> {personne.nom} {personne.prenom}</div>
        <div><strong>Nationalité:</strong> {personne.nationalite}</div>
        <div><strong>Date de naissance:</strong> {personne.dateNaissance || personne.date_naissance}</div>
        <div><strong>Lieu de naissance:</strong> {personne.lieuNaissance || personne.lieu_naissance}</div>
        <div><strong>Type d'identité:</strong> {personne.typeIdentite || personne.type_identite}</div>
        <div><strong>Numéro d'identité:</strong> {personne.numeroIdentite || personne.numero_identite}</div>
        <div><strong>Date de validité:</strong> {personne.dateValidite || personne.date_validite}</div>
        <div><strong>Adresse:</strong> {personne.adressePostale || personne.adresse_postale}</div>
        {personne.role && <div><strong>Rôle:</strong> {personne.role}</div>}
      </div>
    </div>
  );

  const renderPersonneMorale = (personne: any, index?: number) => (
    <div key={index || 0} className="border-l-2 border-gray-200 pl-3 mb-3">
      <div className="font-medium text-gray-800">Personne Morale {index !== undefined ? `${index + 1}` : ''}</div>
      <div className="text-sm space-y-1 mt-1">
        <div><strong>Nom de la société:</strong> {personne.nomSociete || personne.nom_societe}</div>
        <div><strong>Activité:</strong> {personne.activiteSociete || personne.activite_societe || personne.activite}</div>
        <div><strong>Nombre de parts:</strong> {personne.nombreParts || personne.nombre_parts}</div>
        <div><strong>Est président:</strong> {personne.estPresident || personne.est_president ? 'Oui' : 'Non'}</div>
        
        {/* Représentant légal */}
        <div className="mt-2 pt-2 border-t border-gray-200">
          <div className="font-medium text-gray-700">Représentant légal:</div>
          <div><strong>Nom:</strong> {personne.representantLegal?.nomPrenom || personne.representant_nom_prenom || `${personne.representant_nom} ${personne.representant_prenom}`}</div>
          <div><strong>Type d'identité:</strong> {personne.representantLegal?.typeIdentite || personne.representant_type_identite}</div>
          <div><strong>Numéro d'identité:</strong> {personne.representantLegal?.numeroIdentite || personne.representant_numero_identite}</div>
          <div><strong>Adresse:</strong> {personne.representantLegal?.adressePostale || personne.representant_adresse_postale}</div>
        </div>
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

  if (!originalData) {
    return (
      <div className="text-gray-500 text-sm">
        Aucune information de gérance disponible.
      </div>
    );
  }

  const displayData = getDisplayData();
  const isSarl = formeJuridique?.toLowerCase() === 'sarl';
  const isSas = formeJuridique?.toLowerCase() === 'sas';
  const isSeul = structure?.toLowerCase() === 'seul';

  return (
    <div className="text-sm space-y-4">
      {/* Admin edit notification at the top */}
      {isEdited() && (
        <div className="text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded mb-2">
          Modifié par {adminEdit?.admin_user_name} le {adminEdit && formatDate(adminEdit.updated_at)}
        </div>
      )}

      {/* Basic information */}
      <div className="space-y-2">
        <div><strong>Type de société:</strong> {formeJuridique?.toUpperCase()}{isSeul ? 'AU' : ''}</div>
        
        {isSarl && (
          <>
            <div><strong>Type de gérance:</strong> {displayData.type_gerance || 'Non spécifié'}</div>
            <div><strong>Gérants non associés:</strong> {displayData.has_gerants_non_associes ? 'Oui' : 'Non'}</div>
            <div><strong>Nombre de gérants:</strong> {displayData.nombre_gerants}</div>
          </>
        )}
        
        {isSas && (
          <>
            <div><strong>Membres non actionnaires:</strong> {displayData.has_membres_non_actionnaires ? 'Oui' : 'Non'}</div>
            <div><strong>Nombre de personnes physiques:</strong> {displayData.nombre_personnes_physiques}</div>
            <div><strong>Nombre de personnes morales:</strong> {displayData.nombre_personnes_morales}</div>
          </>
        )}
      </div>

      {/* SARL/SARLAU Gérants */}
      {isSarl && displayData.gerants && displayData.gerants.length > 0 && (
        <div>
          <div className="font-medium mb-2">Gérants ({displayData.gerants.length}):</div>
          {displayData.gerants.map((gerant: any, index: number) => 
            renderGerant(gerant, index)
          )}
        </div>
      )}

      {/* SAS/SASAU Direction - Personnes Physiques */}
      {isSas && displayData.personnesPhysiques && displayData.personnesPhysiques.length > 0 && (
        <div>
          <div className="font-medium mb-2">Direction - Personnes physiques ({displayData.personnesPhysiques.length}):</div>
          {displayData.personnesPhysiques.map((personne: any, index: number) => 
            renderPersonnePhysique(personne, index)
          )}
        </div>
      )}

      {/* SAS/SASAU Direction - Personnes Morales */}
      {isSas && displayData.personnesMorales && displayData.personnesMorales.length > 0 && (
        <div>
          <div className="font-medium mb-2">Direction - Personnes morales ({displayData.personnesMorales.length}):</div>
          {displayData.personnesMorales.map((personne: any, index: number) => 
            renderPersonneMorale(personne, index)
          )}
        </div>
      )}

      {/* No data messages */}
      {isSarl && (!displayData.gerants || displayData.gerants.length === 0) && (
        <div className="text-gray-500">Aucun gérant enregistré.</div>
      )}

      {isSas && 
       (!displayData.personnesPhysiques || displayData.personnesPhysiques.length === 0) && 
       (!displayData.personnesMorales || displayData.personnesMorales.length === 0) && (
        <div className="text-gray-500">Aucun membre de direction enregistré.</div>
      )}
    </div>
  );
};

export default GeranceFetcher; 