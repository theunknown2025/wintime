import React, { useState, useEffect } from 'react';
import { getSasauActionnaireByDemandeId, getSignedUrlForPieceIdentite, getSignedUrlForJustificatifDomicile, extractFilePath } from '../../../../../services/sasauService';
import { supabase } from '../../../../../utils/supabaseClient';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

interface SasauActionnairesFetcherProps {
  demandeId: string;
}

interface AdminEdit {
  data?: any;
  updated_at: string;
  admin_user_name: string;
}

const SasauActionnairesFetcher: React.FC<SasauActionnairesFetcherProps> = ({ 
  demandeId
}) => {
  const [originalData, setOriginalData] = useState<any>(null);
  const [adminEdit, setAdminEdit] = useState<AdminEdit | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fileUrls, setFileUrls] = useState<{ [key: string]: string }>({});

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
      
      // Fetch original SASAU shareholder data
      const { data: sasauData, error: sasauError } = await getSasauActionnaireByDemandeId(demandeId);
      if (sasauError) throw sasauError;
      
      setOriginalData(sasauData);
      
      // Generate file URLs after setting data
      if (sasauData) {
        await generateFileUrls(sasauData);
      }

      // Fetch admin edits for SASAU shareholder
      const { data: adminData, error: adminError } = await supabase
        .from('sasau_actionnaires')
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

  const getDisplayData = () => {
    return adminEdit?.data ?? originalData;
  };

  const isEdited = () => {
    return adminEdit !== null;
  };

  const renderFileLink = (url: string | undefined, label: string, fileKey: string) => {
    if (!url) return null;
    
    const finalUrl = fileUrls[fileKey] || url;
    
    return (
      <div className="mt-1">
        <a 
          href={finalUrl} 
          target="_blank" 
          rel="noopener noreferrer"
          className="text-blue-600 hover:text-blue-800 text-sm underline"
        >
          📎 Voir {label}
        </a>
      </div>
    );
  };

  const renderSasauActionnaire = (actionnaire: any) => (
    <div className="border-l-2 border-blue-200 pl-3 mb-3">
      <div className="font-medium text-blue-800">Actionnaire Unique SASAU</div>
      <div className="text-sm space-y-1 mt-1">
        {actionnaire.capital_social && <div><strong>Capital social:</strong> {actionnaire.capital_social} MAD</div>}
        <div><strong>Nom:</strong> {actionnaire.nom} {actionnaire.prenom}</div>
        <div><strong>Nationalité:</strong> {actionnaire.nationalite}</div>
        <div><strong>Date de naissance:</strong> {actionnaire.date_naissance}</div>
        <div><strong>Lieu de naissance:</strong> {actionnaire.lieu_naissance}</div>
        <div><strong>Type d'identité:</strong> {actionnaire.type_identite}</div>
        <div><strong>Numéro d'identité:</strong> {actionnaire.numero_identite}</div>
        <div><strong>Date de validité:</strong> {actionnaire.date_validite}</div>
        <div><strong>Adresse:</strong> {actionnaire.adresse_postale}</div>
        
        {/* Files section */}
        <div className="mt-2 pt-2 border-t border-gray-100">
          <div className="text-xs font-medium text-gray-600 mb-1">Documents:</div>
          {renderFileLink(actionnaire.piece_identite_url, "pièce d'identité", `piece_identite_${actionnaire.id || 'main'}`)}
          {renderFileLink(actionnaire.justificatif_domicile_url, "justificatif de domicile", `justificatif_domicile_${actionnaire.id || 'main'}`)}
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
        Aucune information SASAU disponible.
      </div>
    );
  }

  const displayData = getDisplayData();

  return (
    <div className="text-sm">
      <div className="font-medium mb-2">
        Actionnaire Unique (SASAU):
        {isEdited() && (
          <span className="ml-2 text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded">
            Modifié par {adminEdit?.admin_user_name} le {adminEdit && formatDate(adminEdit.updated_at)}
          </span>
        )}
      </div>
      {renderSasauActionnaire(displayData)}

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

export default SasauActionnairesFetcher; 