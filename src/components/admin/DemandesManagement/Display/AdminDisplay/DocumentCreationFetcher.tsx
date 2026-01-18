import React, { useState, useEffect } from 'react';
import { supabase } from '../../../../../utils/supabaseClient';
import { fileUploadService } from '../../../../../utils/fileUploadService';
import { Button } from '../../../../ui/button';
import { Eye } from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

interface DocumentCreationData {
  has_certificate: boolean;
  certificate_file?: string;
  company_names: string[];
  location_type: 'domiciliation' | 'bail';
  domiciliation_trust_us: boolean;
  domiciliation_file?: string;
  bail_assistance: boolean;
  bail_file?: string;
}

interface AdminEdit {
  has_certificate?: boolean;
  certificate_file?: string;
  company_names?: string[];
  location_type?: 'domiciliation' | 'bail';
  domiciliation_trust_us?: boolean;
  domiciliation_file?: string;
  bail_assistance?: boolean;
  bail_file?: string;
  updated_at: string;
  admin_user_name: string;
}

interface DocumentCreationFetcherProps {
  demandeId: string;
  refreshKey?: number; // Add refresh key to trigger refetch
}

const DocumentCreationFetcher: React.FC<DocumentCreationFetcherProps> = ({ demandeId, refreshKey }) => {
  const [originalData, setOriginalData] = useState<DocumentCreationData | null>(null);
  const [adminEdit, setAdminEdit] = useState<AdminEdit | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const formatDate = (date: string) => {
    return format(new Date(date), 'dd MMM yyyy HH:mm', { locale: fr });
  };

  // Helper function to find the original demande_id
  const findOriginalDemandeId = async (currentDemandeId: string): Promise<string> => {
    try {
      // First, check if current demande is admin-edited
      const { data: currentDemande, error: demandeError } = await supabase
        .from('demandes')
        .select('user_id, edited_by')
        .eq('id', currentDemandeId)
        .single();
      
      if (demandeError || !currentDemande) {
        return currentDemandeId; // Fallback to current ID
      }
      
      // If it's admin-edited, find the original demande
      if (currentDemande.edited_by) {
        const { data: originalDemande, error: originalError } = await supabase
          .from('demandes')
          .select('id')
          .eq('user_id', currentDemande.user_id)
          .is('edited_by', null)
          .order('created_at', { ascending: true })
          .limit(1)
          .maybeSingle();
        
        if (!originalError && originalDemande) {
          return originalDemande.id;
        }
      }
      
      return currentDemandeId; // Return current ID if no original found
    } catch (error) {
      console.error('Error finding original demande_id:', error);
      return currentDemandeId; // Fallback to current ID
    }
  };

  useEffect(() => {
    fetchData();
  }, [demandeId, refreshKey]); // Add refreshKey as dependency

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Find the original demande_id
      const originalDemandeId = await findOriginalDemandeId(demandeId);

      // Fetch original document creation data
      const { data: originalDocData, error: originalError } = await supabase
        .from('document_creation')
        .select('*')
        .eq('demande_id', originalDemandeId)
        .is('edited_by', null)
        .single();

      if (originalError && originalError.code !== 'PGRST116') {
        throw originalError;
      }

      if (originalDocData) {
        console.log('Original document data:', originalDocData);
        setOriginalData(originalDocData);
      }

      // Fetch admin edits - get the latest admin-edited record
      const { data: adminData, error: adminError } = await supabase
        .from('document_creation')
        .select(`
          has_certificate,
          certificate_file,
          company_names,
          location_type,
          domiciliation_trust_us,
          domiciliation_file,
          bail_assistance,
          bail_file,
          updated_at,
          edited_by,
          users!document_creation_edited_by_fkey(first_name, last_name)
        `)
        .eq('demande_id', originalDemandeId)
        .not('edited_by', 'is', null)
        .order('updated_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (adminError && adminError.code !== 'PGRST116') {
        console.warn('Error fetching admin edits:', adminError);
      }

      if (adminData) {
        console.log('Admin edit data:', adminData);
        // Handle user data - it might be an object or array depending on the relationship
        let adminUserName = 'Admin';
        if (adminData.users) {
          if (Array.isArray(adminData.users) && adminData.users.length > 0) {
            adminUserName = `${adminData.users[0].first_name} ${adminData.users[0].last_name}`;
          } else if (typeof adminData.users === 'object' && adminData.users.first_name) {
            adminUserName = `${adminData.users.first_name} ${adminData.users.last_name}`;
          }
        }
        
        setAdminEdit({
          has_certificate: adminData.has_certificate,
          certificate_file: adminData.certificate_file,
          company_names: adminData.company_names,
          location_type: adminData.location_type,
          domiciliation_trust_us: adminData.domiciliation_trust_us,
          domiciliation_file: adminData.domiciliation_file,
          bail_assistance: adminData.bail_assistance,
          bail_file: adminData.bail_file,
          updated_at: adminData.updated_at,
          admin_user_name: adminUserName
        });
      } else {
        // Clear admin edit if no admin-edited record exists
        setAdminEdit(null);
      }
    } catch (err) {
      console.error('Error fetching document creation:', err);
      setError(err instanceof Error ? err.message : 'Erreur lors du chargement');
    } finally {
      setLoading(false);
    }
  };

  const getDisplayValue = <T extends keyof DocumentCreationData>(field: T): DocumentCreationData[T] | undefined => {
    // Priority: admin edit > original data
    // Only use admin edit if it exists and is not null/undefined
    if (adminEdit && adminEdit[field] !== undefined && adminEdit[field] !== null) {
      return adminEdit[field] as DocumentCreationData[T];
    }
    // Fallback to original data if available
    if (originalData && originalData[field] !== undefined) {
      return originalData[field] as DocumentCreationData[T];
    }
    // Return undefined if neither exists
    return undefined;
  };

  const isEdited = (field: keyof DocumentCreationData) => {
    // Only show as edited if admin edit exists and is different from original
    return adminEdit?.[field] !== undefined && 
           adminEdit[field] !== null && 
           adminEdit[field] !== originalData?.[field];
  };

  const handleDownloadFile = async (filePath: string, fileName: string) => {
    try {
      const url = await fileUploadService.getFileUrl(filePath);
      if (url) {
        window.open(url, '_blank');
      } else {
        alert('Impossible d\'ouvrir le fichier');
      }
    } catch (error) {
      console.error('Error opening file:', error);
      alert('Erreur lors de l\'ouverture du fichier');
    }
  };

  const getFileName = (filePath: string) => {
    return filePath.split('/').pop() || 'document';
  };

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

  // Show admin edit data even if original data doesn't exist
  if (!originalData && !adminEdit) {
    return (
      <div className="text-gray-500 text-sm">
        Aucune information disponible.
      </div>
    );
  }

  // Get the effective data (admin edit or original)
  const effectiveData = {
    has_certificate: getDisplayValue('has_certificate') ?? false,
    certificate_file: getDisplayValue('certificate_file'),
    company_names: getDisplayValue('company_names') ?? [],
    location_type: getDisplayValue('location_type') ?? 'domiciliation',
    domiciliation_trust_us: getDisplayValue('domiciliation_trust_us'),
    domiciliation_file: getDisplayValue('domiciliation_file'),
    bail_assistance: getDisplayValue('bail_assistance'),
    bail_file: getDisplayValue('bail_file')
  };

  console.log('Effective data:', effectiveData);
  console.log('Original data:', originalData);
  console.log('Admin edit:', adminEdit);

  return (
    <div className="space-y-3 text-sm">
      <div>
        <strong>Certificat négatif:</strong> {effectiveData.has_certificate !== undefined && effectiveData.has_certificate !== null ? (effectiveData.has_certificate ? 'Oui' : 'Non') : 'Non spécifié'}
        {isEdited('has_certificate') && (
          <span className="ml-2 text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded">
            Modifié par {adminEdit?.admin_user_name} le {adminEdit && formatDate(adminEdit.updated_at)}
          </span>
        )}
      </div>
      
      {effectiveData.certificate_file && (
        <div className="flex items-center gap-2">
          <strong>Fichier certificat:</strong>
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleDownloadFile(effectiveData.certificate_file!, getFileName(effectiveData.certificate_file!))}
            className="flex items-center gap-1 text-xs h-6"
          >
            <Eye className="h-3 w-3" />
            Voir
          </Button>
          {isEdited('certificate_file') && (
            <span className="text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded">
              Modifié par {adminEdit?.admin_user_name} le {adminEdit && formatDate(adminEdit.updated_at)}
            </span>
          )}
        </div>
      )}
      
      {effectiveData.company_names && effectiveData.company_names.length > 0 && (
        <div>
          <strong>Noms de société proposés:</strong>
          {isEdited('company_names') && (
            <span className="ml-2 text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded">
              Modifié par {adminEdit?.admin_user_name} le {adminEdit && formatDate(adminEdit.updated_at)}
            </span>
          )}
          <ul className="list-disc list-inside ml-4 mt-1">
            {effectiveData.company_names.map((name, index) => (
              <li key={index}>{name}</li>
            ))}
          </ul>
        </div>
      )}
      
      <div>
        <strong>Type de localisation:</strong> {effectiveData.location_type === 'domiciliation' ? 'Domiciliation' : 'Bail'}
        {isEdited('location_type') && (
          <span className="ml-2 text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded">
            Modifié par {adminEdit?.admin_user_name} le {adminEdit && formatDate(adminEdit.updated_at)}
          </span>
        )}
      </div>
      
      {effectiveData.location_type === 'domiciliation' && (
        <>
          <div>
            <strong>Nous faire confiance:</strong> {effectiveData.domiciliation_trust_us ? 'Oui' : 'Non'}
            {isEdited('domiciliation_trust_us') && (
              <span className="ml-2 text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded">
                Modifié par {adminEdit?.admin_user_name} le {adminEdit && formatDate(adminEdit.updated_at)}
              </span>
            )}
          </div>
          {effectiveData.domiciliation_file && (
            <div className="flex items-center gap-2">
              <strong>Fichier domiciliation:</strong>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleDownloadFile(effectiveData.domiciliation_file!, getFileName(effectiveData.domiciliation_file!))}
                className="flex items-center gap-1 text-xs h-6"
              >
                <Eye className="h-3 w-3" />
                Voir
              </Button>
              {isEdited('domiciliation_file') && (
                <span className="text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded">
                  Modifié par {adminEdit?.admin_user_name} le {adminEdit && formatDate(adminEdit.updated_at)}
                </span>
              )}
            </div>
          )}
        </>
      )}
      
      {effectiveData.location_type === 'bail' && (
        <>
          <div>
            <strong>Assistance pour le bail:</strong> {effectiveData.bail_assistance ? 'Oui' : 'Non'}
            {isEdited('bail_assistance') && (
              <span className="ml-2 text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded">
                Modifié par {adminEdit?.admin_user_name} le {adminEdit && formatDate(adminEdit.updated_at)}
              </span>
            )}
          </div>
          {effectiveData.bail_file && (
            <div className="flex items-center gap-2">
              <strong>Fichier bail:</strong>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleDownloadFile(effectiveData.bail_file!, getFileName(effectiveData.bail_file!))}
                className="flex items-center gap-1 text-xs h-6"
              >
                <Eye className="h-3 w-3" />
                Voir
              </Button>
              {isEdited('bail_file') && (
                <span className="text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded">
                  Modifié par {adminEdit?.admin_user_name} le {adminEdit && formatDate(adminEdit.updated_at)}
                </span>
              )}
            </div>
          )}
        </>
      )}
      
      {adminEdit && (
        <div className="mt-2 pt-2 border-t border-gray-200">
          <div className="text-xs text-blue-600">
            Dernière modification administrative: {formatDate(adminEdit.updated_at)} par {adminEdit.admin_user_name}
          </div>
        </div>
      )}
    </div>
  );
};

export default DocumentCreationFetcher; 