import React, { useState, useEffect } from 'react';
import { User } from '../../../../../utils/userService';
import { ArrowLeft, ArrowRight, Save, X, CheckCircle, MapPin, CreditCard, Upload, FileText, Download, Copy, Check, Clock } from 'lucide-react';
import { savePaymentInfo, getPaymentInfo, getBankInfo, getSignedUrlForPaymentProof, extractPaymentProofFilePath } from '../../../../../services/paymentService';
import { PaymentData } from './Payment/types';
import { generatePayzonePayload } from './Payment/PaymentConfig';
import { PAYZONE_CONFIG } from './Payment/PaymentConfig';

interface StepEightProps {
  formData: any;
  setFormData: React.Dispatch<React.SetStateAction<any>>;
  onNext: () => void;
  onPrevious: () => void;
  onSave: () => void;
  onCancel: () => void;
  user: User;
  demandeId?: string | null;
}

// Price configurations
const JURIDIQUE_PRICING = {
  sas: 5400,
  sarl: 3480,
  sa: 6500,
  sci: 3800,
  succursale: 4500
} as const;

const DOMICILIATION_PRICING = {
  casablanca: 2000,
  rabat: 2800,
  tanger: 2300,
  marrakech: 2200,
  agadir: 5200,
  fes: 2500,
  dakhla: 3000,
} as const;

const BAIL_PRICE = 1800;
const REGISTRATION_FEES = 1800;

// Add types for valid keys
type ValidFormeJuridique = keyof typeof JURIDIQUE_PRICING;
type ValidCity = keyof typeof DOMICILIATION_PRICING;

const Step_eight: React.FC<StepEightProps> = ({
  formData,
  setFormData,
  onNext,
  onPrevious,
  onCancel,
  onSave,
  user,
  demandeId
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'transfer' | null>(null);
  const [paymentProofFile, setPaymentProofFile] = useState<File | undefined>();
  const [existingPaymentProof, setExistingPaymentProof] = useState<string | undefined>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [paymentStatus, setPaymentStatus] = useState<string | null>(null);
  const [isPaymentCompleted, setIsPaymentCompleted] = useState(false);
  
  const cities = [
    { name: 'Casablanca', value: 'casablanca' as ValidCity },
    { name: 'Rabat', value: 'rabat' as ValidCity },
    { name: 'Marrakech', value: 'marrakech' as ValidCity },
    { name: 'Tanger', value: 'tanger' as ValidCity },
    { name: 'Fès', value: 'fes' as ValidCity },
    { name: 'Dakhla', value: 'dakhla' as ValidCity },
    { name: 'Agadir', value: 'agadir' as ValidCity }
  ];

  // Load existing payment info on component mount
  useEffect(() => {
    const loadPaymentInfo = async () => {
      // Only load payment info if we have a specific demande ID
      if (!demandeId) {
        // Clear any existing payment info for new demande
        setPaymentMethod(null);
        setExistingPaymentProof(undefined);
        return;
      }
      
      try {
        const { data, error } = await getPaymentInfo(demandeId);
        
        if (!error && data) {
          setPaymentMethod(data.payment_method as 'card' | 'transfer');
          setExistingPaymentProof(data.payment_proof_url);
          setPaymentStatus(data.status);
          
          // Check if payment is completed
          if (data.status === 'completed') {
            setIsPaymentCompleted(true);
            setSuccess('Paiement effectué avec succès !');
          } else {
            setIsPaymentCompleted(false);
          }
        } else {
          // Clear payment info if no data found for this demande
          setPaymentMethod(null);
          setExistingPaymentProof(undefined);
          setPaymentStatus(null);
          setIsPaymentCompleted(false);
        }
      } catch (error) {
        console.error('Error loading payment info:', error);
        // Clear payment info on error
        setPaymentMethod(null);
        setExistingPaymentProof(undefined);
        setPaymentStatus(null);
        setIsPaymentCompleted(false);
      }
    };
    
    loadPaymentInfo();
  }, [demandeId]);

  const handleCityChange = (city: ValidCity) => {
    setFormData({
      ...formData,
      city: city
    });
    setIsModalOpen(false);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setPaymentProofFile(file);
      setExistingPaymentProof(undefined);
    }
  };

  const handleViewPaymentProof = async (fileUrl: string) => {
    try {
      console.log('Original fileUrl:', fileUrl);
      const filePath = extractPaymentProofFilePath(fileUrl);
      console.log('Extracted filePath:', filePath);
      
      if (!filePath) {
        setError('Chemin de fichier invalide.');
        return;
      }
      
      const { signedUrl, error } = await getSignedUrlForPaymentProof(filePath);
      
      if (error) {
        console.error('Error getting signed URL:', error);
        setError('Erreur lors de l\'accès au fichier. Veuillez réessayer.');
        return;
      }
      
      if (signedUrl) {
        window.open(signedUrl, '_blank');
      }
    } catch (error) {
      console.error('Error viewing payment proof:', error);
      setError('Erreur lors de l\'accès au fichier. Veuillez réessayer.');
    }
  };

  const getFileNameFromUrl = (url: string): string => {
    const filePath = extractPaymentProofFilePath(url);
    const cleanName = filePath.replace(/^\d+-\d+\./, '');
    return cleanName || 'Justificatif de paiement';
  };

  const copyToClipboard = async (text: string, field: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    } catch (error) {
      console.error('Error copying to clipboard:', error);
    }
  };

  const handlePaymentSubmit = async () => {
    // Prevent payment if already completed
    if (isPaymentCompleted) {
      setError('Le paiement a déjà été effectué. Vous ne pouvez plus payer.');
      return;
    }

    if (!paymentMethod) {
      setError('Veuillez sélectionner une méthode de paiement.');
      return;
    }

    if (!demandeId) {
      setError('Aucune demande en cours trouvée. Veuillez enregistrer votre demande d\'abord.');
      return;
    }

    if (paymentMethod === 'transfer' && !paymentProofFile && !existingPaymentProof) {
      setError('Veuillez télécharger le justificatif de paiement pour un virement bancaire.');
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const pricing = calculatePricing();
      
      const { error: saveError } = await savePaymentInfo({
        demande_id: demandeId,
        payment_method: paymentMethod,
        amount: pricing.total,
        payment_proof: paymentProofFile
      });

      if (saveError) {
        throw saveError;
      }

      setSuccess('Informations de paiement enregistrées avec succès !');
      
      // Refresh payment status after saving
      const { data: updatedPaymentData } = await getPaymentInfo(demandeId);
      if (updatedPaymentData) {
        setPaymentStatus(updatedPaymentData.status);
        if (updatedPaymentData.status === 'completed') {
          setIsPaymentCompleted(true);
          setSuccess('Paiement effectué avec succès !');
        }
      }
      
      // For card payment, open Payzone in a new tab
      if (paymentMethod === 'card' && !isPaymentCompleted) {
        setTimeout(() => {
          openPayzonePaymentInNewTab();
        }, 1500);
      }
    } catch (error) {
      console.error('Error saving payment info:', error);
      setError('Une erreur est survenue lors de l\'enregistrement des informations de paiement.');
    } finally {
      setLoading(false);
    }
  };

  // Open Payzone payment in a new tab
  const openPayzonePaymentInNewTab = async () => {
    try {
      const paymentData = preparePayzonePaymentData();
      
      // Generate Payzone payload and signature
      const { payload, signature } = await generatePayzonePayload({
        orderId: paymentData.orderId,
        amount: paymentData.amount,
        description: paymentData.description,
        customerName: paymentData.customerName,
        customerEmail: paymentData.customerEmail,
        successUrl: paymentData.returnUrl,
        failureUrl: paymentData.cancelUrl,
        cancelUrl: paymentData.cancelUrl,
        callbackUrl: paymentData.notificationUrl,
      });

      // Create a new window
      const paymentWindow = window.open('', '_blank', 'width=800,height=600');
      
      if (!paymentWindow) {
        setError('Impossible d\'ouvrir une nouvelle fenêtre. Veuillez autoriser les pop-ups pour ce site.');
        return;
      }

      // Write the form HTML to the new window
      paymentWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
          <title>Redirection vers Payzone</title>
          <style>
            body {
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
              display: flex;
              flex-direction: column;
              align-items: center;
              justify-content: center;
              min-height: 100vh;
              margin: 0;
              background: #f9fafb;
            }
            .container {
              background: white;
              padding: 2rem;
              border-radius: 0.5rem;
              box-shadow: 0 1px 3px rgba(0,0,0,0.1);
              max-width: 28rem;
              width: 100%;
              margin: 1rem;
            }
            .spinner {
              border: 3px solid #f3f4f6;
              border-top: 3px solid #2563eb;
              border-radius: 50%;
              width: 3rem;
              height: 3rem;
              animation: spin 1s linear infinite;
              margin: 0 auto 1rem;
            }
            @keyframes spin {
              0% { transform: rotate(0deg); }
              100% { transform: rotate(360deg); }
            }
            h2 {
              text-align: center;
              font-size: 1.25rem;
              font-weight: 600;
              color: #111827;
              margin-bottom: 0.5rem;
            }
            p {
              text-align: center;
              color: #6b7280;
              margin-bottom: 1.5rem;
            }
            .details {
              background: #eff6ff;
              border: 1px solid #bfdbfe;
              border-radius: 0.5rem;
              padding: 1rem;
              margin-bottom: 1.5rem;
            }
            .details h3 {
              font-size: 0.875rem;
              font-weight: 500;
              color: #1e40af;
              margin-bottom: 0.5rem;
            }
            .detail-row {
              display: flex;
              justify-content: space-between;
              font-size: 0.875rem;
              color: #1e3a8a;
              margin-bottom: 0.25rem;
            }
            .detail-value {
              font-weight: 500;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="spinner"></div>
            <h2>Redirection vers Payzone</h2>
            <p>Vous allez être redirigé vers la page de paiement sécurisée...</p>
            <div class="details">
              <h3>Détails du paiement</h3>
              <div class="detail-row">
                <span>Montant:</span>
                <span class="detail-value">${paymentData.amount.toLocaleString()} DH</span>
              </div>
              <div class="detail-row">
                <span>Commande:</span>
                <span class="detail-value">#${paymentData.orderId}</span>
              </div>
              <div class="detail-row">
                <span>Description:</span>
                <span class="detail-value">${paymentData.description}</span>
              </div>
            </div>
            <form id="payzoneForm" method="POST" action="${PAYZONE_CONFIG.paywallUrl}">
              <input type="hidden" name="payload" value="${payload.replace(/"/g, '&quot;')}" />
              <input type="hidden" name="signature" value="${signature}" />
            </form>
            <script>
              // Auto-submit the form after a short delay
              setTimeout(function() {
                document.getElementById('payzoneForm').submit();
              }, 1000);
            </script>
          </div>
        </body>
        </html>
      `);
      paymentWindow.document.close();
      
      // Start polling for payment status after opening payment window
      startPaymentStatusPolling();
      
    } catch (error) {
      console.error('Error opening Payzone payment:', error);
      setError('Erreur lors de l\'ouverture de la page de paiement. Veuillez réessayer.');
    }
  };

  // Poll payment status to check if payment is completed
  const startPaymentStatusPolling = () => {
    if (!demandeId) return;
    
    let pollCount = 0;
    const maxPolls = 60; // Poll for up to 5 minutes (60 * 5 seconds)
    
    const pollInterval = setInterval(async () => {
      pollCount++;
      
      try {
        const { data, error } = await getPaymentInfo(demandeId);
        
        if (!error && data && data.status === 'completed') {
          setPaymentStatus('completed');
          setIsPaymentCompleted(true);
          setSuccess('Paiement effectué avec succès !');
          clearInterval(pollInterval);
        } else if (pollCount >= maxPolls) {
          // Stop polling after max attempts
          clearInterval(pollInterval);
        }
      } catch (error) {
        console.error('Error polling payment status:', error);
        if (pollCount >= maxPolls) {
          clearInterval(pollInterval);
        }
      }
    }, 5000); // Poll every 5 seconds
    
    // Cleanup on unmount
    return () => clearInterval(pollInterval);
  };

  // Calculate pricing based on user selections
  const calculatePricing = () => {
    let total = 0;
    let basePrice = 0;
    let locationPrice = 0;
    let itemizedCosts = [];
    
    // Base price from forme juridique
    const formeJuridique = (formData.formeJuridique?.toLowerCase() || '') as ValidFormeJuridique;
    if (formeJuridique && formeJuridique in JURIDIQUE_PRICING) {
      basePrice = JURIDIQUE_PRICING[formeJuridique];
      total += basePrice;
      itemizedCosts.push({
        name: `Honoraire de création d'entreprise (${formeJuridique.toUpperCase()})`,
        price: basePrice
      });
    }
    
    // Location price (domiciliation or bail) - only if user chose "Oui"
    const city = (formData.city?.toLowerCase() || '') as ValidCity;
    const locationType = formData.locationType || '';
    
    if (locationType === 'domiciliation' && formData.domiciliationTrustUs === true) {
      if (city && city in DOMICILIATION_PRICING) {
        locationPrice = DOMICILIATION_PRICING[city];
        itemizedCosts.push({
          name: `Domiciliation ${city.charAt(0).toUpperCase() + city.slice(1)} (12 mois)`,
          price: locationPrice
        });
      }
    } else if (locationType === 'bail' && formData.bailAssistance === true) {
      locationPrice = BAIL_PRICE;
      itemizedCosts.push({
        name: 'Contrat de bail',
        price: locationPrice
      });
    }
    
    total += locationPrice;
    
    // Add registration fees
    total += REGISTRATION_FEES;
    itemizedCosts.push({
      name: 'Frais d\'enregistrement (Débours)',
      price: REGISTRATION_FEES
    });
    
    return {
      total,
      basePrice,
      locationPrice,
      itemizedCosts
    };
  };
  
  const pricing = calculatePricing();
  const bankInfo = getBankInfo();

  const getDomiciliationServices = () => {
    return (
      <div className="pl-4 mt-2 space-y-1">
        <div className="flex items-center text-gray-700">
          <CheckCircle className="h-4 w-4 text-green-500 mr-2" /> Rédaction des statuts adaptés à votre activité
        </div>
        <div className="flex items-center text-gray-700">
          <CheckCircle className="h-4 w-4 text-green-500 mr-2" /> Domiciliation pour une période de 12 mois
        </div>
        <div className="flex items-center text-gray-700">
          <CheckCircle className="h-4 w-4 text-green-500 mr-2" /> Enregistrement auprès du Tribunal de Commerce (RC)
        </div>
        <div className="flex items-center text-gray-700">
          <CheckCircle className="h-4 w-4 text-green-500 mr-2" /> Enregistrement fiscale auprès de la DGI (IF)
        </div>
        <div className="flex items-center text-gray-700">
          <CheckCircle className="h-4 w-4 text-green-500 mr-2" /> Publication légale au Bulletin Officiel et dans un journal
        </div>
        <div className="flex items-center text-gray-700">
          <CheckCircle className="h-4 w-4 text-green-500 mr-2" /> Suivi de dossier jusqu'à l'obtention complète de tous les documents
        </div>
        <div className="flex items-center text-gray-700">
          <CheckCircle className="h-4 w-4 text-green-500 mr-2" /> RDV personnalisé avec un conseiller juridique
        </div>
      </div>
    );
  };

  const getBailServices = () => {
    return (
      <div className="pl-4 mt-2 space-y-1">
        <div className="flex items-center text-gray-700">
          <CheckCircle className="h-4 w-4 text-green-500 mr-2" /> Rédaction du contrat de bail
        </div>
        <div className="flex items-center text-gray-700">
          <CheckCircle className="h-4 w-4 text-green-500 mr-2" /> Rédaction des statuts adaptés à votre activité
        </div>
        <div className="flex items-center text-gray-700">
          <CheckCircle className="h-4 w-4 text-green-500 mr-2" /> Enregistrement auprès du Tribunal de Commerce (RC)
        </div>
        <div className="flex items-center text-gray-700">
          <CheckCircle className="h-4 w-4 text-green-500 mr-2" /> Enregistrement fiscale auprès de la DGI (IF)
        </div>
        <div className="flex items-center text-gray-700">
          <CheckCircle className="h-4 w-4 text-green-500 mr-2" /> Publication légale au Bulletin Officiel et dans un journal
        </div>
        <div className="flex items-center text-gray-700">
          <CheckCircle className="h-4 w-4 text-green-500 mr-2" /> Suivi de dossier jusqu'à l'obtention complète de tous les documents
        </div>
        <div className="flex items-center text-gray-700">
          <CheckCircle className="h-4 w-4 text-green-500 mr-2" /> RDV personnalisé avec un conseiller juridique
        </div>
      </div>
    );
  };

  const getBasicServices = () => {
    return (
      <div className="pl-4 mt-2 space-y-1">
        <div className="flex items-center text-gray-700">
          <CheckCircle className="h-4 w-4 text-green-500 mr-2" /> Rédaction des statuts adaptés à votre activité
        </div>
        <div className="flex items-center text-gray-700">
          <CheckCircle className="h-4 w-4 text-green-500 mr-2" /> Immatriculation auprès du Tribunal de Commerce (RC)
        </div>
        <div className="flex items-center text-gray-700">
          <CheckCircle className="h-4 w-4 text-green-500 mr-2" /> Enregistrement fiscale auprès de la DGI (IF)
        </div>
        <div className="flex items-center text-gray-700">
          <CheckCircle className="h-4 w-4 text-green-500 mr-2" /> Publication au journal d’annonce légale et au bulletin officiel
        </div>
        <div className="flex items-center text-gray-700">
          <CheckCircle className="h-4 w-4 text-green-500 mr-2" /> Suivi de dossier jusqu'à l'obtention complète de tous les documents
        </div>
        <div className="flex items-center text-gray-700">
          <CheckCircle className="h-4 w-4 text-green-500 mr-2" /> RDV personnalisé avec un conseiller juridique
        </div>
      </div>
    );
  };

  const CitySelectionModal = () => {
    if (!isModalOpen) return null;

    return (
      <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-medium text-gray-900">Choisir une ville</h3>
            <button
              onClick={() => setIsModalOpen(false)}
              className="text-gray-400 hover:text-gray-500"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="grid grid-cols-1 gap-3">
            {cities.map((city) => (
              <button
                key={city.value}
                onClick={() => handleCityChange(city.value)}
                className="flex items-center justify-between px-4 py-3 border rounded-lg hover:bg-blue-50 hover:border-blue-500 transition-all duration-200"
              >
                <div className="flex items-center">
                  <MapPin className="h-5 w-5 text-gray-400 mr-2" />
                  <span className="text-gray-900">{city.name}</span>
                </div>
                <span className="font-medium text-gray-900">
                  {DOMICILIATION_PRICING[city.value].toLocaleString()} DH
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  };

  // Prepare Payzone payment data
  const preparePayzonePaymentData = (): PaymentData => {
    const pricing = calculatePricing();
    return {
      amount: pricing.total,
      orderId: `ORDER_${demandeId}_${Date.now()}`,
      customerName: `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.email,
      customerEmail: user.email,
      description: `Création d'entreprise ${formData.formeJuridique?.toUpperCase()} - ${formData.denomination || 'Sans dénomination'}`,
      returnUrl: `${window.location.origin}/payment/success?demandeId=${demandeId}`,
      cancelUrl: `${window.location.origin}/payment/cancel?demandeId=${demandeId}`,
      notificationUrl: `${window.location.origin}/api/payment/notification`
    };
  };

  return (
    <div className="space-y-8">
      <h2 className="text-2xl font-semibold text-gray-900">Récapitulatif et Paiement</h2>
      
      {/* Error and Success Messages */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md">
          {error}
        </div>
      )}
      
      {success && (
        <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-md">
          {success}
        </div>
      )}
      
      {/* Payment Completed Message */}
      {isPaymentCompleted && (
        <div className="bg-emerald-50 border-2 border-emerald-300 text-emerald-800 px-6 py-4 rounded-lg">
          <div className="flex items-start">
            <CheckCircle className="h-6 w-6 text-emerald-600 mr-3 mt-0.5 flex-shrink-0" />
            <div className="flex-1">
              <h3 className="text-lg font-semibold text-emerald-900 mb-1">
                Paiement effectué avec succès !
              </h3>
              <p className="text-emerald-700">
                Votre paiement a été confirmé. Vous pouvez maintenant continuer vers l'étape suivante.
              </p>
            </div>
          </div>
        </div>
      )}
      
      {/* Service Summary */}
      <div className="bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden">
        <div className="p-6 bg-blue-50 border-b border-blue-100">
          <h3 className="text-xl font-semibold text-blue-900">Voici notre offre pour la création de votre entreprise</h3>
          <p className="mt-2 text-blue-700">
            Résumé des services pour la création de votre {formData.formeJuridique?.toUpperCase() || ''} 
            {formData.structure ? ` (${formData.structure === 'seul' ? 'Associé unique' : 'Plusieurs associés'})` : ''} à {formData.city?.charAt(0).toUpperCase() + formData.city?.slice(1) || ''}
            {(formData.locationType === 'domiciliation' && formData.domiciliationTrustUs) ? ' avec domiciliation' : 
             (formData.locationType === 'bail' && formData.bailAssistance) ? ' avec contrat de bail' : ''}.
          </p>
        </div>
        
        <div className="p-6">
          <h4 className="text-lg font-medium text-gray-900 mb-4">Services inclus</h4>
          
          {(formData.locationType === 'domiciliation' && formData.domiciliationTrustUs) ? getDomiciliationServices() : 
           (formData.locationType === 'bail' && formData.bailAssistance) ? getBailServices() : 
           getBasicServices()}
          
          <div className="mt-8">
            <h4 className="text-lg font-medium text-gray-900 mb-4">Détail du prix</h4>
            
            <div className="border rounded-md overflow-hidden">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Description
                    </th>
                    <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Montant (DH TTC)
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {pricing.itemizedCosts.map((item, index) => (
                    <tr key={index}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                        <div className="flex items-center justify-between">
                          <span>{item.name}</span>
                          {item.name.toLowerCase().includes('domiciliation') && formData.domiciliationTrustUs && (
                            <button
                              onClick={() => setIsModalOpen(true)}
                              className="ml-4 inline-flex items-center px-3 py-1 border border-blue-300 text-sm font-medium rounded-md text-blue-700 bg-blue-50 hover:bg-blue-100"
                            >
                              Changer Domiciliation
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-700">
                        {item.price.toLocaleString()} DH
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-900">
                      Total à payer
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-right text-gray-900">
                      {pricing.total.toLocaleString()} DH
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Payment Method Selection */}
      <div className="bg-white border border-gray-200 rounded-lg shadow-sm p-6">
        <h3 className="text-xl font-semibold text-gray-900 mb-4">Méthode de paiement</h3>
        
        {isPaymentCompleted && (
          <div className="mb-4 p-4 bg-gray-50 border border-gray-200 rounded-lg">
            <p className="text-sm text-gray-600">
              <strong>Paiement déjà effectué.</strong> Vous ne pouvez plus modifier la méthode de paiement.
            </p>
          </div>
        )}
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <button
            onClick={() => !isPaymentCompleted && setPaymentMethod('card')}
            disabled={isPaymentCompleted}
            className={`p-4 border rounded-lg transition-all duration-200 ${
              isPaymentCompleted
                ? 'border-gray-200 bg-gray-50 text-gray-400 cursor-not-allowed'
                : paymentMethod === 'card' 
                  ? 'border-blue-500 bg-blue-50 text-blue-700' 
                  : 'border-gray-300 hover:border-blue-300'
            }`}
          >
            <div className="flex items-center justify-center space-x-2">
              <CreditCard className="h-5 w-5" />
              <span className="font-medium">Paiement par carte</span>
            </div>
            <p className="text-sm text-gray-600 mt-2">Paiement sécurisé par carte bancaire</p>
          </button>
          
          <button
            onClick={() => !isPaymentCompleted && setPaymentMethod('transfer')}
            disabled={isPaymentCompleted}
            className={`p-4 border rounded-lg transition-all duration-200 ${
              isPaymentCompleted
                ? 'border-gray-200 bg-gray-50 text-gray-400 cursor-not-allowed'
                : paymentMethod === 'transfer' 
                  ? 'border-blue-500 bg-blue-50 text-blue-700' 
                  : 'border-gray-300 hover:border-blue-300'
            }`}
          >
            <div className="flex items-center justify-center space-x-2">
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
              </svg>
              <span className="font-medium">Virement bancaire</span>
            </div>
            <p className="text-sm text-gray-600 mt-2">Transfert direct depuis votre banque</p>
          </button>
        </div>

        {/* Bank Transfer Information */}
        {paymentMethod === 'transfer' && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mb-6">
            <h4 className="text-lg font-medium text-blue-900 mb-4">Informations de virement</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-blue-700 mb-1">Nom de la banque</label>
                <div className="flex items-center justify-between bg-white border border-blue-300 rounded-md px-3 py-2">
                  <span className="text-gray-900">{bankInfo.bankName}</span>
                  <button
                    onClick={() => copyToClipboard(bankInfo.bankName, 'bankName')}
                    className="text-blue-600 hover:text-blue-800"
                  >
                    {copiedField === 'bankName' ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-blue-700 mb-1">Bénéficiaire</label>
                <div className="flex items-center justify-between bg-white border border-blue-300 rounded-md px-3 py-2">
                  <span className="text-gray-900">{bankInfo.accountName}</span>
                  <button
                    onClick={() => copyToClipboard(bankInfo.accountName, 'accountName')}
                    className="text-blue-600 hover:text-blue-800"
                  >
                    {copiedField === 'accountName' ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-blue-700 mb-1">IBAN</label>
                <div className="flex items-center justify-between bg-white border border-blue-300 rounded-md px-3 py-2">
                  <span className="text-gray-900 font-mono text-sm">{bankInfo.iban}</span>
                  <button
                    onClick={() => copyToClipboard(bankInfo.iban, 'iban')}
                    className="text-blue-600 hover:text-blue-800"
                  >
                    {copiedField === 'iban' ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-blue-700 mb-1">Code SWIFT</label>
                <div className="flex items-center justify-between bg-white border border-blue-300 rounded-md px-3 py-2">
                  <span className="text-gray-900">{bankInfo.swiftCode}</span>
                  <button
                    onClick={() => copyToClipboard(bankInfo.swiftCode, 'swiftCode')}
                    className="text-blue-600 hover:text-blue-800"
                  >
                    {copiedField === 'swiftCode' ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-blue-700 mb-1">Agence</label>
                <div className="flex items-center justify-between bg-white border border-blue-300 rounded-md px-3 py-2">
                  <span className="text-gray-900">{bankInfo.branch}</span>
                  <button
                    onClick={() => copyToClipboard(bankInfo.branch, 'branch')}
                    className="text-blue-600 hover:text-blue-800"
                  >
                    {copiedField === 'branch' ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-blue-700 mb-1">Montant à virer</label>
                <div className="bg-white border border-blue-300 rounded-md px-3 py-2">
                  <span className="text-lg font-bold text-gray-900">{pricing.total.toLocaleString()} DH</span>
                </div>
              </div>
            </div>
            
            <div className="mt-4 p-4 bg-yellow-50 border border-yellow-200 rounded-md">
              <p className="text-sm text-yellow-800">
                <strong>Important:</strong> Veuillez mentionner votre nom complet dans la référence du virement pour faciliter l'identification de votre paiement.
              </p>
            </div>
          </div>
        )}

        {/* Payment Proof Upload (for bank transfer) */}
        {paymentMethod === 'transfer' && (
          <div className="mt-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Justificatif de paiement *
            </label>
            {existingPaymentProof && !paymentProofFile ? (
              <div className="border-2 border-green-300 bg-green-50 rounded-lg p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <FileText className="h-8 w-8 text-green-600" />
                    <div>
                      <p className="text-sm font-medium text-green-800">
                        {getFileNameFromUrl(existingPaymentProof)}
                      </p>
                      <p className="text-xs text-green-600">Justificatif déjà téléchargé</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <button
                      type="button"
                      onClick={() => handleViewPaymentProof(existingPaymentProof)}
                      className="inline-flex items-center px-3 py-1 border border-green-600 text-xs font-medium rounded text-green-700 bg-white hover:bg-green-50"
                    >
                      <Download className="h-3 w-3 mr-1" />
                      Voir
                    </button>
                    <label
                      htmlFor="paymentProof"
                      className="inline-flex items-center px-3 py-1 border border-blue-600 text-xs font-medium rounded text-blue-700 bg-white hover:bg-blue-50 cursor-pointer"
                    >
                      <Upload className="h-3 w-3 mr-1" />
                      Remplacer
                    </label>
                  </div>
                </div>
                <input
                  id="paymentProof"
                  name="paymentProof"
                  type="file"
                  className="sr-only"
                  onChange={handleFileChange}
                  accept=".jpg,.jpeg,.png,.pdf"
                />
              </div>
            ) : paymentProofFile ? (
              <div className="border-2 border-blue-300 bg-blue-50 rounded-lg p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <FileText className="h-8 w-8 text-blue-600" />
                    <div>
                      <p className="text-sm font-medium text-blue-800">
                        {paymentProofFile.name}
                      </p>
                      <p className="text-xs text-blue-600">
                        {Math.round(paymentProofFile.size / 1024)} KB - Prêt à être téléchargé
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPaymentProofFile(undefined)}
                    className="text-red-600 hover:text-red-800"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-lg hover:border-blue-300 transition-all duration-200">
                <div className="space-y-1 text-center">
                  <Upload className="mx-auto h-12 w-12 text-gray-400" />
                  <div className="flex text-sm text-gray-600">
                    <label htmlFor="paymentProof" className="relative cursor-pointer rounded-md font-medium text-blue-600 hover:text-blue-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-blue-500">
                      <span>Télécharger le justificatif</span>
                      <input
                        id="paymentProof"
                        name="paymentProof"
                        type="file"
                        className="sr-only"
                        onChange={handleFileChange}
                        accept=".jpg,.jpeg,.png,.pdf"
                      />
                    </label>
                  </div>
                  <p className="text-xs text-gray-500">PNG, JPG, PDF jusqu'à 10MB</p>
                </div>
              </div>
            )}
            
            {/* Message for pending approval - Show when proof is uploaded and waiting for admin approval */}
            {(() => {
              const status = paymentStatus?.toLowerCase() || '';
              const hasProof = !!(existingPaymentProof || paymentProofFile);
              const isNotApprovedOrRejected = status !== 'approuvé' && status !== 'rejeté';
              
              // Show message if proof exists and payment is not yet approved/rejected
              return hasProof && isNotApprovedOrRejected && !isPaymentCompleted;
            })() && (
              <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                <div className="flex items-start">
                  <Clock className="h-5 w-5 text-blue-600 mr-2 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-sm font-medium text-blue-900">
                      Paiement en attente d'approbation
                    </p>
                    <p className="text-xs text-blue-700 mt-1">
                      Votre justificatif de paiement a été reçu. Nous vérifions votre paiement et vous serez notifié une fois qu'il sera approuvé.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Payment Submit Button */}
        {paymentMethod && !isPaymentCompleted && (
          <div className="mt-6">
            <button
              onClick={handlePaymentSubmit}
              disabled={loading || isPaymentCompleted || (paymentMethod === 'transfer' && !paymentProofFile && !existingPaymentProof)}
              className="w-full inline-flex items-center justify-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Traitement en cours...
                </>
              ) : paymentMethod === 'card' ? (
                'Procéder au paiement par carte'
              ) : (
                'Confirmer le virement bancaire'
              )}
            </button>
          </div>
        )}
      </div>

      <CitySelectionModal />

      {/* Bottom action buttons */}
      <div className="flex items-center justify-between pt-4">
        <div className="flex space-x-3">
          <button
            type="button"
            onClick={onPrevious}
            className="inline-flex items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Précédent
          </button>
          <button
            type="button"
            onClick={onSave}
            className="inline-flex items-center px-4 py-2 border shadow-sm text-sm font-medium rounded-md text-blue-700 bg-blue-50 hover:bg-blue-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 border-blue-300"
          >
            <Save className="h-4 w-4 mr-2" />
            Enregistrer
          </button>
        </div>

        <div className="flex space-x-3">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center px-4 py-2 border border-red-300 shadow-sm text-sm font-medium rounded-md text-red-700 bg-red-50 hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
          >
            <X className="h-4 w-4 mr-2" />
            Annuler Demande
          </button>
          {paymentMethod === 'card' && success && (
            <button
              type="button"
              onClick={onNext}
              className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              Suivant
              <ArrowRight className="h-4 w-4 ml-2" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default Step_eight; 