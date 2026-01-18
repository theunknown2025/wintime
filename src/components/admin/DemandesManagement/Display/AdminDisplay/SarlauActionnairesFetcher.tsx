import React, { useState, useEffect } from 'react';
import { getSarlauAssocieByDemandeId } from '../../../../../services/sarlauService';
import { supabase } from '../../../../../utils/supabaseClient';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

interface SarlauActionnairesFetcherProps {
  demandeId: string;
}

interface AdminEdit {
  data?: any;
  updated_at: string;
  admin_user_name: string;
}

const SarlauActionnairesFetcher: React.FC<SarlauActionnairesFetcherProps> = ({ 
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
      
      // Fetch original SARLAU associate data
      const { data: sarlauData, error: sarlauError } = await getSarlauAssocieByDemandeId(demandeId);
      if (sarlauError) throw sarlauError;
      
      setOriginalData(sarlauData);

      // Fetch admin edits for SARLAU associate
      const { data: adminData, error: adminError } = await supabase
        .from('sarlau_associes')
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
      console.error('Error fetching SARLAU associé:', err);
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

  const renderSarlauAssocie = (associe: any) => (
    <div className="border-l-2 border-green-200 pl-3 mb-3">
      <div className="font-medium text-green-800">Associé Unique SARLAU</div>
      <div className="text-sm space-y-1 mt-1">
        {associe.capital_social && <div><strong>Capital social:</strong> {associe.capital_social} MAD</div>}
        <div><strong>Nom:</strong> {associe.nom} {associe.prenom}</div>
        <div><strong>Nationalité:</strong> {associe.nationalite}</div>
        <div><strong>Date de naissance:</strong> {associe.date_naissance}</div>
        <div><strong>Lieu de naissance:</strong> {associe.lieu_naissance}</div>
        <div><strong>Type d'identité:</strong> {associe.type_identite}</div>
        <div><strong>Numéro d'identité:</strong> {associe.numero_identite}</div>
        <div><strong>Date de validité:</strong> {associe.date_validite}</div>
        <div><strong>Adresse:</strong> {associe.adresse_postale}</div>
        {associe.is_gerant && <div className="text-blue-600 font-medium">Gérant</div>}
        
        {/* Files section */}
        <div className="mt-2 pt-2 border-t border-gray-100">
          <div className="text-xs font-medium text-gray-600 mb-1">Documents:</div>
          {renderFileLink(associe.piece_identite_url, "pièce d'identité")}
          {renderFileLink(associe.justificatif_domicile_url, "justificatif de domicile")}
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
        Aucune information SARLAU disponible.
      </div>
    );
  }

  const displayData = getDisplayData();

  return (
    <div className="text-sm">
      <div className="font-medium mb-2">
        Associé Unique (SARLAU):
        {isEdited() && (
          <span className="ml-2 text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded">
            Modifié par {adminEdit?.admin_user_name} le {adminEdit && formatDate(adminEdit.updated_at)}
          </span>
        )}
      </div>
      {renderSarlauAssocie(displayData)}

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

export default SarlauActionnairesFetcher; 