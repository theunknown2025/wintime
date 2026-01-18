import React, { useState, useEffect } from 'react';
import { getPaymentInfo, getSignedUrlForPaymentProof, extractPaymentProofFilePath } from '../../../../../services/paymentService';
import { ExternalLink } from 'lucide-react';

interface PaymentFetcherProps {
  demandeId: string;
}

interface PaymentInfo {
  payment_method: 'card' | 'transfer';
  amount: number;
  status: string;
  payment_proof_url: string | null;
  bank_info: {
    bankName: string;
    accountName: string;
    accountNumber: string;
    swiftCode: string;
    iban: string;
    branch: string;
  } | null;
}

const PaymentFetcher: React.FC<PaymentFetcherProps> = ({ demandeId }) => {
  const [paymentInfo, setPaymentInfo] = useState<PaymentInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [paymentProofImageUrl, setPaymentProofImageUrl] = useState<string | null>(null);
  const [loadingImage, setLoadingImage] = useState(false);

  useEffect(() => {
    fetchPaymentInfo();
  }, [demandeId]);

  const fetchPaymentInfo = async () => {
    try {
      setLoading(true);
      setError(null);

      const { data, error: fetchError } = await getPaymentInfo(demandeId);

      if (fetchError) {
        throw fetchError;
      }

      setPaymentInfo(data);
      
      // If payment proof exists and is an image, fetch the signed URL for display
      if (data?.payment_proof_url && isImageFile(data.payment_proof_url)) {
        await fetchPaymentProofImage(data.payment_proof_url);
      }
    } catch (err) {
      console.error('Error fetching payment info:', err);
      setError(err instanceof Error ? err.message : 'Erreur lors du chargement');
    } finally {
      setLoading(false);
    }
  };

  const isImageFile = (url: string): boolean => {
    const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp'];
    const lowerUrl = url.toLowerCase();
    return imageExtensions.some(ext => lowerUrl.includes(ext));
  };

  const fetchPaymentProofImage = async (fileUrl: string) => {
    try {
      setLoadingImage(true);
      const filePath = extractPaymentProofFilePath(fileUrl);
      
      if (!filePath) {
        return;
      }

      const { signedUrl, error: urlError } = await getSignedUrlForPaymentProof(filePath);
      
      if (!urlError && signedUrl) {
        setPaymentProofImageUrl(signedUrl);
      }
    } catch (err) {
      console.error('Error fetching payment proof image:', err);
    } finally {
      setLoadingImage(false);
    }
  };

  const handleViewPaymentProof = async (fileUrl: string) => {
    try {
      const filePath = extractPaymentProofFilePath(fileUrl);
      if (!filePath) {
        alert('Impossible d\'extraire le chemin du fichier');
        return;
      }

      const { signedUrl, error: urlError } = await getSignedUrlForPaymentProof(filePath);
      
      if (urlError || !signedUrl) {
        alert('Impossible de générer le lien de visualisation');
        return;
      }

      window.open(signedUrl, '_blank');
    } catch (err) {
      console.error('Error viewing payment proof:', err);
      alert('Erreur lors de l\'ouverture du justificatif');
    }
  };

  const getFileNameFromUrl = (url: string): string => {
    const filePath = extractPaymentProofFilePath(url);
    const parts = filePath.split('/');
    const fileName = parts[parts.length - 1];
    const cleanName = fileName.replace(/^\d+-/, ''); // Remove timestamp prefix
    return cleanName || 'Justificatif de paiement';
  };

  const getStatusLabel = (status: string) => {
    const statusMap: Record<string, { label: string; color: string }> = {
      'pending': { label: 'En attente', color: 'text-yellow-600' },
      'completed': { label: 'Complété', color: 'text-green-600' },
      'proof_uploaded': { label: 'Justificatif téléchargé', color: 'text-blue-600' },
      'failed': { label: 'Échoué', color: 'text-red-600' },
    };
    return statusMap[status] || { label: status, color: 'text-gray-600' };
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

  if (!paymentInfo) {
    return (
      <div className="text-gray-500 text-sm">
        Aucune information de paiement disponible.
      </div>
    );
  }

  const statusInfo = getStatusLabel(paymentInfo.status);

  return (
    <div className="text-sm space-y-4">
      {/* Payment Method */}
      <div>
        <strong>Méthode de paiement:</strong>{' '}
        <span className="capitalize">
          {paymentInfo.payment_method === 'card' ? 'Carte bancaire' : 'Virement bancaire'}
        </span>
      </div>

      {/* Amount */}
      <div>
        <strong>Montant:</strong> {paymentInfo.amount ? `${paymentInfo.amount.toLocaleString('fr-FR')} MAD` : 'Non spécifié'}
      </div>

      {/* Status */}
      <div>
        <strong>Statut:</strong>{' '}
        <span className={statusInfo.color}>{statusInfo.label}</span>
      </div>

      {/* Bank Info (for transfer) */}
      {paymentInfo.payment_method === 'transfer' && paymentInfo.bank_info && (
        <div className="mt-4 p-4 bg-gray-50 rounded-lg">
          <div className="font-medium mb-2">Informations bancaires:</div>
          <div className="space-y-1 text-sm">
            <div><strong>Banque:</strong> {paymentInfo.bank_info.bankName}</div>
            <div><strong>Nom du compte:</strong> {paymentInfo.bank_info.accountName}</div>
            <div><strong>Numéro de compte:</strong> {paymentInfo.bank_info.accountNumber}</div>
            <div><strong>IBAN:</strong> {paymentInfo.bank_info.iban}</div>
            <div><strong>SWIFT:</strong> {paymentInfo.bank_info.swiftCode}</div>
            <div><strong>Agence:</strong> {paymentInfo.bank_info.branch}</div>
          </div>
        </div>
      )}

      {/* Payment Proof */}
      {paymentInfo.payment_proof_url && (
        <div className="mt-4">
          <div className="font-medium mb-2">Justificatif de paiement:</div>
          
          {/* Display image inline if it's an image file */}
          {isImageFile(paymentInfo.payment_proof_url) ? (
            <div className="space-y-2">
              <div className="flex items-center space-x-2">
                <span className="text-sm text-gray-700">
                  {getFileNameFromUrl(paymentInfo.payment_proof_url)}
                </span>
                <button
                  onClick={() => handleViewPaymentProof(paymentInfo.payment_proof_url!)}
                  className="inline-flex items-center px-2 py-1 text-xs font-medium text-blue-600 hover:text-blue-800 hover:underline"
                  title="Ouvrir dans un nouvel onglet"
                >
                  <ExternalLink className="h-3 w-3 mr-1" />
                  Ouvrir
                </button>
              </div>
              
              {/* Image preview */}
              {loadingImage ? (
                <div className="flex justify-center items-center p-8 bg-gray-50 rounded-lg border border-gray-200">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                </div>
              ) : paymentProofImageUrl ? (
                <div className="border border-gray-300 rounded-lg overflow-hidden bg-gray-50 p-2">
                  <img 
                    src={paymentProofImageUrl} 
                    alt="Justificatif de paiement" 
                    className="max-w-full h-auto rounded shadow-sm cursor-pointer hover:opacity-90 transition-opacity"
                    onClick={() => handleViewPaymentProof(paymentInfo.payment_proof_url!)}
                    style={{ maxHeight: '600px', objectFit: 'contain' }}
                  />
                </div>
              ) : (
                <div className="text-sm text-gray-500 italic">
                  Impossible de charger l'aperçu de l'image
                </div>
              )}
            </div>
          ) : (
            // For non-image files (PDF), show link only
            <div className="flex items-center space-x-2">
              <span className="text-sm text-gray-700">
                {getFileNameFromUrl(paymentInfo.payment_proof_url)}
              </span>
              <button
                onClick={() => handleViewPaymentProof(paymentInfo.payment_proof_url!)}
                className="inline-flex items-center px-2 py-1 text-xs font-medium text-blue-600 hover:text-blue-800 hover:underline"
                title="Voir le justificatif"
              >
                <ExternalLink className="h-3 w-3 mr-1" />
                Voir
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default PaymentFetcher;

