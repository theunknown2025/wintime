import React, { useState, useEffect } from 'react';
import { getSasActionnaires } from '../../../../../services/sasService';
import { supabase } from '../../../../../utils/supabaseClient';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

interface SasActionnairesFetcherProps {
  demandeId: string;
}

interface AdminEdit {
  data?: any;
  updated_at: string;
  admin_user_name: string;
}

const SasActionnairesFetcher: React.FC<SasActionnairesFetcherProps> = ({ 
  demandeId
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
  }, [demandeId]);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Fetch original SAS shareholders data
      const sasData = await getSasActionnaires(demandeId);
      setOriginalData(sasData);

      // Fetch admin edits for SAS shareholders (checking both physical and moral persons tables)
      const [physicalEdits, moralEdits] = await Promise.all([
        // Check for admin edits in physical persons
        supabase
          .from('sas_actionnaires_physiques')
          .select(`
            *,
            admin_users!inner(full_name)
          `)
          .eq('demande_id', demandeId)
          .not('edited_by', 'is', null)
          .order('updated_at', { ascending: false })
          .limit(1)
          .maybeSingle(),
        
        // Check for admin edits in moral persons
        supabase
          .from('sas_actionnaires_morales')
          .select(`
            *,
            admin_users!inner(full_name)
          `)
          .eq('demande_id', demandeId)
          .not('edited_by', 'is', null)
          .order('updated_at', { ascending: false })
          .limit(1)
          .maybeSingle()
      ]);

      // Determine the latest admin edit
      let latestEdit: AdminEdit | null = null;

      if (physicalEdits.data && moralEdits.data) {
        // Compare dates to find the latest
        const physicalDate = new Date(physicalEdits.data.updated_at);
        const moralDate = new Date(moralEdits.data.updated_at);
        
        if (physicalDate > moralDate) {
          latestEdit = {
            data: { hasPhysicalEdits: true },
            updated_at: physicalEdits.data.updated_at,
            admin_user_name: (physicalEdits.data.admin_users as any)?.full_name || 'Admin'
          };
        } else {
          latestEdit = {
            data: { hasMoralEdits: true },
            updated_at: moralEdits.data.updated_at,
            admin_user_name: (moralEdits.data.admin_users as any)?.full_name || 'Admin'
          };
        }
      } else if (physicalEdits.data) {
        latestEdit = {
          data: { hasPhysicalEdits: true },
          updated_at: physicalEdits.data.updated_at,
          admin_user_name: (physicalEdits.data.admin_users as any)?.full_name || 'Admin'
        };
      } else if (moralEdits.data) {
        latestEdit = {
          data: { hasMoralEdits: true },
          updated_at: moralEdits.data.updated_at,
          admin_user_name: (moralEdits.data.admin_users as any)?.full_name || 'Admin'
        };
      }

      setAdminEdit(latestEdit);
    } catch (err) {
      console.error('Error fetching SAS actionnaires:', err);
      setError(err instanceof Error ? err.message : 'Erreur lors du chargement');
    } finally {
      setLoading(false);
    }
  };

  const getDisplayData = () => {
    return originalData; // For now, we display original data but show edit indicators
  };

  const isEdited = () => {
    return adminEdit !== null;
  };

  const renderFileLink = (url: string | undefined, label: string) => {
    if (!url) return null;
    
    return (
      <div className="mt-1">
        <a 
          href={url} 
          target="_blank" 
          rel="noopener noreferrer"
          className="text-blue-600 hover:text-blue-800 text-sm underline"
        >
          📎 Voir {label}
        </a>
      </div>
    );
  };

  const renderPersonnePhysique = (personne: any, index: number) => (
    <div key={personne.id} className="border-l-2 border-blue-200 pl-3 mb-3">
      <div className="font-medium text-blue-800">Actionnaire Physique {index + 1}</div>
      <div className="text-sm space-y-1 mt-1">
        <div><strong>Nom:</strong> {personne.nom} {personne.prenom}</div>
        <div><strong>Nationalité:</strong> {personne.nationalite}</div>
        <div><strong>Date de naissance:</strong> {personne.date_naissance}</div>
        <div><strong>Lieu de naissance:</strong> {personne.lieu_naissance}</div>
        <div><strong>Type d'identité:</strong> {personne.type_identite}</div>
        <div><strong>Numéro d'identité:</strong> {personne.numero_identite}</div>
        <div><strong>Date de validité:</strong> {personne.date_validite}</div>
        <div><strong>Adresse:</strong> {personne.adresse_postale}</div>
        {personne.pourcentage && <div><strong>Pourcentage:</strong> {personne.pourcentage}%</div>}
        {personne.is_president && <div className="text-blue-600 font-medium">Président</div>}
        {personne.is_directeur_general && <div className="text-blue-600 font-medium">Directeur Général</div>}
        
        {/* Files section */}
        <div className="mt-2 pt-2 border-t border-gray-100">
          <div className="text-xs font-medium text-gray-600 mb-1">Documents:</div>
          {renderFileLink(personne.piece_identite_url, "pièce d'identité")}
          {renderFileLink(personne.justificatif_domicile_url, "justificatif de domicile")}
        </div>
      </div>
    </div>
  );

  const renderPersonneMorale = (personne: any, index: number) => (
    <div key={personne.id} className="border-l-2 border-orange-200 pl-3 mb-3">
      <div className="font-medium text-orange-800">Actionnaire Moral {index + 1}</div>
      <div className="text-sm space-y-1 mt-1">
        <div><strong>Nom de la société:</strong> {personne.nom_societe}</div>
        <div><strong>Numéro RC:</strong> {personne.numero_rc}</div>
        <div><strong>Activité:</strong> {personne.activite}</div>
        <div><strong>Pourcentage:</strong> {personne.pourcentage}%</div>
        {personne.is_president && <div className="text-orange-600 font-medium">Président</div>}
        {personne.is_directeur_general && <div className="text-orange-600 font-medium">Directeur Général</div>}
        
        {/* Représentant légal */}
        <div className="mt-2 pt-2 border-t border-gray-200">
          <div className="font-medium text-gray-700">Représentant légal:</div>
          <div><strong>Nom:</strong> {personne.representant_nom} {personne.representant_prenom}</div>
          <div><strong>Nationalité:</strong> {personne.representant_nationalite}</div>
          <div><strong>Date de naissance:</strong> {personne.representant_date_naissance}</div>
          <div><strong>Lieu de naissance:</strong> {personne.representant_lieu_naissance}</div>
          <div><strong>Type d'identité:</strong> {personne.representant_type_identite}</div>
          <div><strong>Numéro d'identité:</strong> {personne.representant_numero_identite}</div>
          <div><strong>Date de validité:</strong> {personne.representant_date_validite}</div>
          <div><strong>Adresse:</strong> {personne.representant_adresse_postale}</div>
        </div>
        
        {/* Files section */}
        <div className="mt-2 pt-2 border-t border-gray-100">
          <div className="text-xs font-medium text-gray-600 mb-1">Documents:</div>
          {renderFileLink(personne.representant_piece_identite_url, "pièce d'identité du représentant")}
          {renderFileLink(personne.registre_commerce_url, "registre de commerce")}
          {renderFileLink(personne.statut_url, "statuts de la société")}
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
        Aucune information SAS disponible.
      </div>
    );
  }

  const displayData = getDisplayData();

  return (
    <div className="text-sm space-y-4">
      <div className="font-medium text-gray-700 mb-2">
        Structure SAS - Multiples actionnaires
        {isEdited() && (
          <span className="ml-2 text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded">
            Modifié par {adminEdit?.admin_user_name} le {adminEdit && formatDate(adminEdit.updated_at)}
          </span>
        )}
      </div>
      
      {displayData.personnesPhysiques && displayData.personnesPhysiques.length > 0 && (
        <div>
          <div className="font-medium mb-2">
            Actionnaires physiques ({displayData.personnesPhysiques.length}):
            {isEdited() && adminEdit?.data?.hasPhysicalEdits && (
              <span className="ml-2 text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded">
                Modifié par {adminEdit?.admin_user_name} le {adminEdit && formatDate(adminEdit.updated_at)}
              </span>
            )}
          </div>
          {displayData.personnesPhysiques.map((personne: any, index: number) => 
            renderPersonnePhysique(personne, index)
          )}
        </div>
      )}

      {displayData.personnesMorales && displayData.personnesMorales.length > 0 && (
        <div>
          <div className="font-medium mb-2">
            Actionnaires moraux ({displayData.personnesMorales.length}):
            {isEdited() && adminEdit?.data?.hasMoralEdits && (
              <span className="ml-2 text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded">
                Modifié par {adminEdit?.admin_user_name} le {adminEdit && formatDate(adminEdit.updated_at)}
              </span>
            )}
          </div>
          {displayData.personnesMorales.map((personne: any, index: number) => 
            renderPersonneMorale(personne, index)
          )}
        </div>
      )}

      {(!displayData.personnesPhysiques || displayData.personnesPhysiques.length === 0) && 
       (!displayData.personnesMorales || displayData.personnesMorales.length === 0) && (
        <div className="text-gray-500">Aucun actionnaire enregistré.</div>
      )}

      {isEdited() && (
        <div className="mt-4 pt-2 border-t border-gray-200">
          <div className="text-xs text-blue-600">
            Dernière modification administrative: {formatDate(adminEdit!.updated_at)} par {adminEdit!.admin_user_name}
          </div>
        </div>
      )}
    </div>
  );
};

export default SasActionnairesFetcher; 