import React, { useState, useEffect } from 'react';
import { getSasauGeranceByDemandeId } from '../../../../../services/sasauGeranceService';
import { supabase } from '../../../../../utils/supabaseClient';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
interface SasauGeranceFetcherProps {
  demandeId: string;
}

interface AdminEdit {
  data?: any;
  updated_at: string;
  admin_user_name: string;
}

const SasauGeranceFetcher: React.FC<SasauGeranceFetcherProps> = ({ demandeId }) => {
  const [originalData, setOriginalData] = useState<any>(null);
  const [adminEdit, setAdminEdit] = useState<AdminEdit | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const formatDate = (date: string) => {
    return format(new Date(date), 'dd MMM yyyy HH:mm', { locale: fr });
  };

  useEffect(() => {
    fetchData();
  }, [demandeId]);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Fetch original SASAU specific gérance data
      const { data, error } = await getSasauGeranceByDemandeId(demandeId);
      if (error) throw error;
      
      setOriginalData(data);

      // Fetch admin edits for SASAU gerance
      const { data: adminData, error: adminError } = await supabase
        .from('sasau_gerance')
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
    } catch (err) {
      console.error('Error fetching SASAU gérance data:', err);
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

  const renderPersonnePhysique = (personne: any, index: number) => (
    <div key={personne.id || index} className="border-l-2 border-gray-200 pl-3 mb-3">
      <div className="font-medium text-gray-800 mb-2">
        Personne Physique {index + 1} - {personne.nom || 'N/A'} {personne.prenom || 'N/A'}
      </div>
      
      <div className="text-sm space-y-1">
        <div><strong>Type d'identité:</strong> {personne.typeIdentite || personne.type_identite || 'N/A'}</div>
        <div><strong>Numéro d'identité:</strong> {personne.numeroIdentite || personne.numero_identite || 'N/A'}</div>
        <div><strong>Date de validité:</strong> {personne.dateValidite || personne.date_validite || 'N/A'}</div>
        <div><strong>Adresse:</strong> {personne.adressePostale || personne.adresse_postale || 'N/A'}</div>
        <div><strong>Rôle:</strong> {personne.role || 'N/A'}</div>
        <div><strong>Est président:</strong> {personne.is_president ? 'Oui' : 'Non'}</div>
      </div>
    </div>
  );

  const renderPersonneMorale = (personne: any, index: number) => (
    <div key={personne.id || index} className="border-l-2 border-gray-200 pl-3 mb-3">
      <div className="font-medium text-gray-800 mb-2">
        Personne Morale {index + 1} - {personne.nomSociete || personne.nom_societe || 'N/A'}
      </div>
      
      <div className="text-sm space-y-1">
        <div><strong>Activité:</strong> {personne.activiteSociete || personne.activite_societe || 'N/A'}</div>
        <div><strong>Nombre de parts:</strong> {personne.nombreParts || personne.nombre_parts || 'N/A'}</div>
        <div><strong>Est président:</strong> {personne.estPresident || personne.est_president ? 'Oui' : 'Non'}</div>
        
        {/* Représentant légal */}
        <div className="mt-2 pt-2 border-t border-gray-200">
          <div className="font-medium text-gray-700">Représentant légal:</div>
          <div><strong>Nom:</strong> {personne.representantLegal?.nomPrenom || personne.representant_nom_prenom || 'N/A'}</div>
          <div><strong>Type d'identité:</strong> {personne.representantLegal?.typeIdentite || personne.representant_type_identite || 'N/A'}</div>
          <div><strong>Numéro d'identité:</strong> {personne.representantLegal?.numeroIdentite || personne.representant_numero_identite || 'N/A'}</div>
          <div><strong>Adresse:</strong> {personne.representantLegal?.adressePostale || personne.representant_adresse_postale || 'N/A'}</div>
        </div>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="flex justify-center items-center p-4">
        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-500"></div>
        <span className="ml-2 text-gray-600">Chargement de la gérance SASAU...</span>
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
        Aucune information de gérance SASAU disponible.
      </div>
    );
  }

  const displayData = getDisplayData();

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
        <div><strong>Type de société:</strong> SASAU</div>
        <div><strong>Membres non actionnaires:</strong> {displayData.has_membres_non_actionnaires ? 'Oui' : 'Non'}</div>
        <div><strong>Nombre de personnes physiques:</strong> {displayData.nombre_personnes_physiques || 0}</div>
        <div><strong>Nombre de personnes morales:</strong> {displayData.nombre_personnes_morales || 0}</div>
      </div>

      {/* Physical persons in management */}
      {displayData.personnesPhysiques && displayData.personnesPhysiques.length > 0 && (
        <div>
          <div className="font-medium mb-2">Direction - Personnes physiques ({displayData.personnesPhysiques.length}):</div>
          {displayData.personnesPhysiques.map((personne: any, index: number) => 
            renderPersonnePhysique(personne, index)
          )}
        </div>
      )}

      {/* Legal entities in management */}
      {displayData.personnesMorales && displayData.personnesMorales.length > 0 && (
        <div>
          <div className="font-medium mb-2">Direction - Personnes morales ({displayData.personnesMorales.length}):</div>
          {displayData.personnesMorales.map((personne: any, index: number) => 
            renderPersonneMorale(personne, index)
          )}
        </div>
      )}

      {/* No data messages */}
      {(!displayData.personnesPhysiques || displayData.personnesPhysiques.length === 0) && 
       (!displayData.personnesMorales || displayData.personnesMorales.length === 0) && (
        <div className="text-gray-500">Aucun membre de direction enregistré.</div>
      )}
    </div>
  );
};

export default SasauGeranceFetcher; 