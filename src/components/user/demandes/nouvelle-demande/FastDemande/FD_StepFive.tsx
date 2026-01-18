import React, { useState, useEffect } from 'react';
import { ArrowLeft, ArrowRight, X, CreditCard, Building, CheckCircle } from 'lucide-react';
import { User } from '../../../../../utils/userService';
import { savePaymentInfo, getPaymentInfo } from '../../../../../services/paymentService';
import { PayzonePayment } from '../steps/Payment';
import { toast } from 'sonner';

interface FD_StepFiveProps {
  formData: { paymentMethod?: 'card' | 'transfer'; paymentStatus?: string };
  setFormData: React.Dispatch<React.SetStateAction<{ paymentMethod?: 'card' | 'transfer'; paymentStatus?: string }>>;
  onNext: () => void;
  onPrevious: () => void;
  onSave: () => void;
  onCancel: () => void;
  user: User;
  demandeId: string;
  formeJuridique: string;
  city: string;
}

// Simplified pricing for Fast Demande
const JURIDIQUE_PRICING: { [key: string]: number } = {
  sas: 5400,
  sarl: 3480,
};

const DOMICILIATION_PRICING: { [key: string]: number } = {
  casablanca: 2000,
  rabat: 2800,
  tanger: 2300,
  marrakech: 2200,
  agadir: 5200,
  fes: 2500,
  dakhla: 3000,
};

const REGISTRATION_FEES = 1800;

const FD_StepFive: React.FC<FD_StepFiveProps> = ({
  formData,
  setFormData,
  onNext,
  onPrevious,
  onSave,
  onCancel,
  user,
  demandeId,
  formeJuridique,
  city
}) => {
  const [loading, setLoading] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'transfer' | null>(null);
  const [isPaymentCompleted, setIsPaymentCompleted] = useState(false);

  useEffect(() => {
    const loadPaymentInfo = async () => {
      if (!demandeId) return;

      try {
        setLoading(true);
        const { data, error } = await getPaymentInfo(demandeId);
        
        if (!error && data) {
          setPaymentMethod(data.payment_method as 'card' | 'transfer');
          setFormData(prev => ({
            ...prev,
            paymentMethod: data.payment_method as 'card' | 'transfer',
            paymentStatus: data.status
          }));
          
          if (data.status === 'completed') {
            setIsPaymentCompleted(true);
          }
        }
      } catch (error) {
        console.error('Error loading payment info:', error);
      } finally {
        setLoading(false);
      }
    };

    loadPaymentInfo();
  }, [demandeId, setFormData]);

  const calculateTotal = () => {
    const juridiquePrice = JURIDIQUE_PRICING[formeJuridique.toLowerCase()] || 0;
    const domiciliationPrice = DOMICILIATION_PRICING[city.toLowerCase()] || 0;
    return juridiquePrice + domiciliationPrice + REGISTRATION_FEES;
  };

  const total = calculateTotal();

  const handlePaymentMethodSelect = (method: 'card' | 'transfer') => {
    setPaymentMethod(method);
    setFormData(prev => ({ ...prev, paymentMethod: method }));
  };

  const handlePaymentSuccess = async (response?: any) => {
    // Strict validation: demandeId must be a non-empty string
    if (!demandeId || typeof demandeId !== 'string' || demandeId.trim() === '') {
      console.error('❌ [FD_StepFive] Cannot save payment: demandeId is missing or invalid:', demandeId);
      toast.error('ID de demande manquant. Veuillez actualiser la page.');
      return;
    }

    try {
      console.log('🟡 [FD_StepFive] Saving payment for demande:', demandeId);
      await savePaymentInfo(demandeId, {
        payment_method: paymentMethod!,
        amount: total,
        status: 'completed'
      }, user.id);
      
      setIsPaymentCompleted(true);
      setFormData(prev => ({ ...prev, paymentStatus: 'completed' }));
      toast.success('Paiement effectué avec succès !');
      onSave();
    } catch (error) {
      console.error('Error saving payment:', error);
      toast.error('Erreur lors de l\'enregistrement du paiement');
    }
  };

  return (
    <div className="space-y-8">
      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
        <h2 className="text-xl font-semibold text-gray-900 mb-6">Paiement</h2>
        
        {/* Price Summary */}
        <div className="bg-gray-50 rounded-lg p-6 mb-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Récapitulatif des frais</h3>
          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="text-gray-600">Forme juridique ({formeJuridique.toUpperCase()})</span>
              <span className="font-medium">{JURIDIQUE_PRICING[formeJuridique.toLowerCase()] || 0} MAD</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Domiciliation ({city})</span>
              <span className="font-medium">{DOMICILIATION_PRICING[city.toLowerCase()] || 0} MAD</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Frais d'immatriculation</span>
              <span className="font-medium">{REGISTRATION_FEES} MAD</span>
            </div>
            <div className="border-t pt-2 mt-2">
              <div className="flex justify-between">
                <span className="text-lg font-bold text-gray-900">Total</span>
                <span className="text-lg font-bold text-blue-600">{total} MAD</span>
              </div>
            </div>
          </div>
        </div>

        {isPaymentCompleted ? (
          <div className="bg-green-50 border border-green-200 rounded-lg p-6 text-center">
            <CheckCircle className="h-12 w-12 text-green-600 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-green-900 mb-2">Paiement effectué avec succès !</h3>
            <p className="text-green-700">Votre demande sera traitée après vérification du paiement.</p>
          </div>
        ) : (
          <>
            {/* Payment Method Selection */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-3">
                Choisissez votre méthode de paiement
              </label>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div
                  onClick={() => handlePaymentMethodSelect('card')}
                  className={`border-2 rounded-lg p-4 cursor-pointer transition-all duration-200 ${
                    paymentMethod === 'card'
                      ? 'border-blue-500 bg-blue-50 shadow-md'
                      : 'border-gray-200 hover:border-blue-300 hover:shadow-sm'
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <CreditCard className={`h-6 w-6 ${
                      paymentMethod === 'card' ? 'text-blue-600' : 'text-gray-400'
                    }`} />
                    <div>
                      <h3 className="font-semibold text-gray-900">Carte bancaire</h3>
                      <p className="text-sm text-gray-500">Paiement sécurisé en ligne</p>
                    </div>
                  </div>
                </div>

                <div
                  onClick={() => handlePaymentMethodSelect('transfer')}
                  className={`border-2 rounded-lg p-4 cursor-pointer transition-all duration-200 ${
                    paymentMethod === 'transfer'
                      ? 'border-blue-500 bg-blue-50 shadow-md'
                      : 'border-gray-200 hover:border-blue-300 hover:shadow-sm'
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <Building className={`h-6 w-6 ${
                      paymentMethod === 'transfer' ? 'text-blue-600' : 'text-gray-400'
                    }`} />
                    <div>
                      <h3 className="font-semibold text-gray-900">Virement bancaire</h3>
                      <p className="text-sm text-gray-500">Paiement par virement</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Payment Component */}
            {paymentMethod === 'card' && (
              <div className="mt-6">
                <PayzonePayment
                  paymentData={{
                    amount: total,
                    orderId: `FD_${demandeId}_${Date.now()}`,
                    customerName: `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.email || '',
                    customerEmail: user.email || '',
                    description: `Demande Rapide - Création ${formeJuridique.toUpperCase()}`,
                    returnUrl: `${window.location.origin}/payment/success?demandeId=${demandeId}`,
                    cancelUrl: `${window.location.origin}/payment/cancel?demandeId=${demandeId}`,
                    notificationUrl: `${window.location.origin}/api/payment/notification`
                  }}
                  onSuccess={handlePaymentSuccess}
                  onError={(error) => {
                    console.error('Payment error:', error);
                    toast.error(`Erreur de paiement: ${error}`);
                  }}
                  onCancel={() => {
                    toast.info('Paiement annulé');
                  }}
                />
              </div>
            )}

            {paymentMethod === 'transfer' && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
                <p className="text-sm text-blue-800 mb-4">
                  Veuillez effectuer un virement bancaire. Les détails vous seront communiqués après la soumission.
                </p>
                <button
                  onClick={handlePaymentSuccess}
                  className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  Confirmer le paiement par virement
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Action buttons */}
      <div className="flex items-center justify-between pt-4">
        <div className="flex space-x-3">
          {onPrevious && (
            <button
              onClick={onPrevious}
              className="inline-flex items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
              disabled={loading}
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Précédent
            </button>
          )}
        </div>
        
        <div className="flex space-x-3">
          {onCancel && (
            <button
              onClick={onCancel}
              className="inline-flex items-center px-4 py-2 border border-red-300 shadow-sm text-sm font-medium rounded-md text-red-700 bg-red-50 hover:bg-red-100"
              disabled={loading}
            >
              <X className="h-4 w-4 mr-2" />
              Annuler
            </button>
          )}
          
          {onNext && (
            <button
              onClick={onNext}
              disabled={!isPaymentCompleted || loading}
              className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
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

export default FD_StepFive;

