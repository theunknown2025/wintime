import React, { useState, useEffect } from 'react';
import { supabase } from '../../../../../utils/supabaseClient';
import { fileUploadService } from '../../../../../utils/fileUploadService';
import { Button } from '../../../../ui/button';
import { Eye } from 'lucide-react';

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

interface DocumentCreationFetcherProps {
  demandeId: string;
}

const DocumentCreationFetcher: React.FC<DocumentCreationFetcherProps> = ({ demandeId }) => {
  const [documentData, setDocumentData] = useState<DocumentCreationData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchDocumentCreation();
  }, [demandeId]);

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

  const fetchDocumentCreation = async () => {
    try {
      setLoading(true);
      setError(null);

      // Find the original demande_id (in case the demande passed is admin-edited)
      const originalDemandeId = await findOriginalDemandeId(demandeId);

      const { data, error } = await supabase
        .from('document_creation')
        .select('*')
        .eq('demande_id', originalDemandeId)
        .is('edited_by', null)
        .single();

      if (error) {
        if (error.code === 'PGRST116') { // No rows returned
          setDocumentData(null);
          return;
        }
        throw error;
      }

      setDocumentData(data);
    } catch (err) {
      console.error('Error fetching document creation:', err);
      setError(err instanceof Error ? err.message : 'Erreur lors du chargement');
    } finally {
      setLoading(false);
    }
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

  if (!documentData) {
    return (
      <div className="text-gray-500 text-sm">
        Aucune information disponible.
      </div>
    );
  }

  return (
    <div className="space-y-3 text-sm">
      <div><strong>Certificat négatif:</strong> {documentData.has_certificate ? 'Oui' : 'Non'}</div>
      {documentData.certificate_file && (
        <div className="flex items-center gap-2">
          <strong>Fichier certificat:</strong>
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleDownloadFile(documentData.certificate_file!, getFileName(documentData.certificate_file!))}
            className="flex items-center gap-1 text-xs h-6"
          >
            <Eye className="h-3 w-3" />
            Voir
          </Button>
        </div>
      )}
      {documentData.company_names && documentData.company_names.length > 0 && (
        <div>
          <strong>Noms de société proposés:</strong>
          <ul className="list-disc list-inside ml-4 mt-1">
            {documentData.company_names.map((name, index) => (
              <li key={index}>{name}</li>
            ))}
          </ul>
        </div>
      )}
      <div><strong>Type de localisation:</strong> {documentData.location_type === 'domiciliation' ? 'Domiciliation' : 'Bail'}</div>
      {documentData.location_type === 'domiciliation' && (
        <>
          <div><strong>Nous faire confiance:</strong> {documentData.domiciliation_trust_us ? 'Oui' : 'Non'}</div>
          {documentData.domiciliation_file && (
            <div className="flex items-center gap-2">
              <strong>Fichier domiciliation:</strong>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleDownloadFile(documentData.domiciliation_file!, getFileName(documentData.domiciliation_file!))}
                className="flex items-center gap-1 text-xs h-6"
              >
                <Eye className="h-3 w-3" />
                Voir
              </Button>
            </div>
          )}
        </>
      )}
      {documentData.location_type === 'bail' && (
        <>
          <div><strong>Assistance pour le bail:</strong> {documentData.bail_assistance ? 'Oui' : 'Non'}</div>
          {documentData.bail_file && (
            <div className="flex items-center gap-2">
              <strong>Fichier bail:</strong>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleDownloadFile(documentData.bail_file!, getFileName(documentData.bail_file!))}
                className="flex items-center gap-1 text-xs h-6"
              >
                <Eye className="h-3 w-3" />
                Voir
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default DocumentCreationFetcher; 