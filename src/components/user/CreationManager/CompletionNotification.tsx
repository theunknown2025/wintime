import React, { useState, useEffect } from 'react';
import { supabase } from '../../../utils/supabaseClient';
import { FileText, Download, CheckCircle, Gift } from 'lucide-react';
import { Button } from '../../ui/button';

interface CompletionNotificationProps {
  demandeId: string;
  isVisible: boolean;
  onClose: () => void;
}

interface DocumentData {
  // Step 1: Denomination files
  certificat_file_url?: string;
  
  // Step 3: Enregistrement Fiscale
  quittance_file_url?: string;
  contrat_domiciliation_file_url?: string;
  
  // Step 4: Immatriculation
  extrait_kbis_file_url?: string;
  
  // Step 5: Publications Légales
  annonce_journal_file_url?: string;
  annonce_bulletin_file_url?: string;
  
  // Step 6: Finalisation
  modele_j_file_url?: string;
  attestation_tp_file_url?: string;
  bulletin_notification_file_url?: string;
  affiliation_cnss_file_url?: string;
}

const CompletionNotification: React.FC<CompletionNotificationProps> = ({ 
  demandeId, 
  isVisible, 
  onClose 
}) => {
  const [loading, setLoading] = useState(true);
  const [documents, setDocuments] = useState<DocumentData>({});
  const [error, setError] = useState('');

  useEffect(() => {
    if (isVisible && demandeId) {
      fetchAllDocuments();
    }
  }, [isVisible, demandeId]);

  const fetchAllDocuments = async () => {
    try {
      setLoading(true);
      setError('');

      // Fetch documents from all steps except step 2 (documents juridiques)
      const [denominationData, enregistrementData, immatriculationData, publicationsData, finalisationData] = await Promise.all([
        // Step 1: Denomination
        supabase
          .from('denomination')
          .select('certificat_file_url')
          .eq('demande_id', demandeId)
          .single(),
        
        // Step 3: Enregistrement Fiscale
        supabase
          .from('enregistrement_fiscale')
          .select('quittance_file_url, contrat_domiciliation_file_url')
          .eq('demande_id', demandeId)
          .single(),
        
        // Step 4: Immatriculation
        supabase
          .from('immatriculation')
          .select('extrait_kbis_file_url')
          .eq('demande_id', demandeId)
          .single(),
        
        // Step 5: Publications Légales
        supabase
          .from('publications_legales')
          .select('annonce_journal_file_url, annonce_bulletin_file_url')
          .eq('demande_id', demandeId)
          .single(),
        
        // Step 6: Finalisation
        supabase
          .from('finalisation')
          .select('modele_j_file_url, attestation_tp_file_url, bulletin_notification_file_url, affiliation_cnss_file_url')
          .eq('demande_id', demandeId)
          .single(),
      ]);

      // Combine all document URLs into one object
      const allDocuments: DocumentData = {
        ...(denominationData.data || {}),
        ...(enregistrementData.data || {}),
        ...(immatriculationData.data || {}),
        ...(publicationsData.data || {}),
        ...(finalisationData.data || {}),
      };

      setDocuments(allDocuments);
    } catch (error: any) {
      console.error('Error fetching documents:', error);
      setError('Erreur lors du chargement des documents.');
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = (fileUrl: string, fileName: string) => {
    if (fileUrl) {
      const link = document.createElement('a');
      link.href = fileUrl;
      link.download = fileName;
      link.target = '_blank';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const downloadAllDocuments = () => {
    const documentList = [
      { url: documents.certificat_file_url, name: 'certificat_negatif.pdf' },
      { url: documents.quittance_file_url, name: 'quittance.pdf' },
      { url: documents.contrat_domiciliation_file_url, name: 'contrat_domiciliation.pdf' },
      { url: documents.extrait_kbis_file_url, name: 'extrait_kbis.pdf' },
      { url: documents.annonce_journal_file_url, name: 'annonce_journal.pdf' },
      { url: documents.annonce_bulletin_file_url, name: 'annonce_bulletin.pdf' },
      { url: documents.modele_j_file_url, name: 'modele_j.pdf' },
      { url: documents.attestation_tp_file_url, name: 'attestation_tp.pdf' },
      { url: documents.bulletin_notification_file_url, name: 'bulletin_notification.pdf' },
      { url: documents.affiliation_cnss_file_url, name: 'affiliation_cnss.pdf' },
    ].filter(doc => doc.url);

    documentList.forEach((doc, index) => {
      setTimeout(() => {
        handleDownload(doc.url!, doc.name);
      }, index * 500); // Stagger downloads
    });
  };

  if (!isVisible) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-auto">
        <div className="p-6">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                <CheckCircle className="h-8 w-8 text-green-600" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-gray-800">Création terminée !</h2>
                <p className="text-gray-600">Félicitations, votre entreprise est maintenant créée</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Content */}
          {loading ? (
            <div className="flex justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
          ) : error ? (
            <div className="p-4 bg-red-50 border border-red-200 rounded-md">
              <p className="text-red-700">{error}</p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Success message */}
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <div className="flex items-center space-x-3">
                  <Gift className="h-6 w-6 text-green-600" />
                  <div>
                    <h3 className="font-semibold text-green-800">Tous vos documents sont prêts !</h3>
                    <p className="text-green-700 text-sm">
                      Vous pouvez maintenant télécharger tous vos documents officiels. 
                      Les documents juridiques restent confidentiels et ne sont pas inclus dans ce téléchargement.
                    </p>
                  </div>
                </div>
              </div>

              {/* Available documents */}
              <div>
                <h3 className="font-semibold text-gray-800 mb-4">Documents disponibles</h3>
                <div className="grid gap-3">
                  {[
                    { url: documents.certificat_file_url, name: 'Certificat négatif', fileName: 'certificat_negatif.pdf' },
                    { url: documents.quittance_file_url, name: 'Quittance', fileName: 'quittance.pdf' },
                    { url: documents.contrat_domiciliation_file_url, name: 'Contrat de domiciliation', fileName: 'contrat_domiciliation.pdf' },
                    { url: documents.extrait_kbis_file_url, name: 'Extrait Kbis', fileName: 'extrait_kbis.pdf' },
                    { url: documents.annonce_journal_file_url, name: 'Annonce journal', fileName: 'annonce_journal.pdf' },
                    { url: documents.annonce_bulletin_file_url, name: 'Annonce bulletin', fileName: 'annonce_bulletin.pdf' },
                    { url: documents.modele_j_file_url, name: 'Modèle J', fileName: 'modele_j.pdf' },
                    { url: documents.attestation_tp_file_url, name: 'Attestation TP', fileName: 'attestation_tp.pdf' },
                    { url: documents.bulletin_notification_file_url, name: 'Bulletin notification', fileName: 'bulletin_notification.pdf' },
                    { url: documents.affiliation_cnss_file_url, name: 'Affiliation CNSS', fileName: 'affiliation_cnss.pdf' },
                  ].filter(doc => doc.url).map((doc, index) => (
                    <div key={index} className="flex items-center justify-between p-3 border border-gray-200 rounded-lg hover:bg-gray-50">
                      <div className="flex items-center space-x-3">
                        <FileText className="h-5 w-5 text-blue-600" />
                        <span className="text-gray-800">{doc.name}</span>
                      </div>
                      <Button
                        size="sm"
                        onClick={() => handleDownload(doc.url!, doc.fileName)}
                        className="bg-blue-600 hover:bg-blue-700 text-white"
                      >
                        <Download className="h-4 w-4 mr-1" />
                        Télécharger
                      </Button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Download all button */}
              <div className="border-t border-gray-200 pt-6">
                <div className="text-center">
                  <Button
                    onClick={downloadAllDocuments}
                    className="bg-gradient-to-r from-blue-600 to-blue-600 hover:from-blue-700 hover:to-blue-700 text-white px-8 py-3 text-lg font-medium shadow-lg"
                  >
                    <Download className="h-5 w-5 mr-2" />
                    Télécharger tous les documents
                  </Button>
                  <p className="text-sm text-gray-500 mt-2">
                    Note: Les documents juridiques ne sont pas inclus dans ce téléchargement pour des raisons de confidentialité.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CompletionNotification; 