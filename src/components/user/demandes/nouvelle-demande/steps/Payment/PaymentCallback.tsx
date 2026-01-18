import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { CheckCircle, XCircle, AlertCircle, ArrowLeft } from 'lucide-react';
import { PaymentResponse } from './types';
import { validateNotificationSignature } from './PaymentConfig';
import { savePaymentTransaction, PaymentTransaction } from './PaymentStatusService';

interface PaymentCallbackProps {
  onPaymentComplete?: (response: PaymentResponse) => void;
}

const PaymentCallback: React.FC<PaymentCallbackProps> = ({
  onPaymentComplete
}) => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [paymentResult, setPaymentResult] = useState<PaymentResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const processPaymentCallback = async () => {
      try {
        // Extract parameters from URL
        const status = searchParams.get('status');
        const orderId = searchParams.get('orderId');
        const transactionId = searchParams.get('transactionId');
        const amount = searchParams.get('amount');
        const signature = searchParams.get('signature');
        const error = searchParams.get('error');

        console.log('Payment callback parameters:', {
          status,
          orderId,
          transactionId,
          amount,
          signature,
          error
        });

        let result: PaymentResponse;

        if (status === 'success' && orderId && transactionId) {
          // Validate signature (in production, this should be done server-side)
          const isValidSignature = signature ? validateNotificationSignature(signature, {
            status,
            orderId,
            transactionId,
            amount
          }) : true; // For demo purposes, we'll assume valid

          if (isValidSignature) {
            // Save successful payment transaction
            const paymentAmount = amount ? parseFloat(amount) : 5400; // Default amount
            const demandeId = orderId.replace('ORDER_', '').split('_')[0]; // Extract demande ID from order ID
            
            try {
              await savePaymentTransaction({
                demande_id: demandeId,
                transaction_id: transactionId,
                payzone_order_id: orderId,
                amount: paymentAmount,
                currency: 'MAD',
                status: 'completed',
                payment_method: 'card',
                customer_name: 'Customer', // Should be passed from payment initiation
                customer_email: 'customer@example.com', // Should be passed from payment initiation
                payzone_response: {
                  status,
                  orderId,
                  transactionId,
                  amount,
                  signature,
                  timestamp: new Date().toISOString()
                }
              });
              
              console.log('Payment transaction saved successfully');
            } catch (error) {
              console.error('Error saving payment transaction:', error);
            }

            result = {
              success: true,
              status: 'success',
              orderId,
              transactionId,
              amount: paymentAmount
            };
          } else {
            result = {
              success: false,
              status: 'failed',
              error: 'Signature de paiement invalide'
            };
          }
        } else if (status === 'cancelled') {
          result = {
            success: false,
            status: 'cancelled',
            orderId: orderId || undefined,
            error: 'Paiement annulé par l\'utilisateur'
          };
        } else if (status === 'failed' || error) {
          result = {
            success: false,
            status: 'failed',
            orderId: orderId || undefined,
            error: error || 'Échec du paiement'
          };
        } else {
          result = {
            success: false,
            status: 'failed',
            error: 'Réponse de paiement invalide'
          };
        }

        setPaymentResult(result);
        
        // Call the callback function if provided
        if (onPaymentComplete) {
          onPaymentComplete(result);
        }

      } catch (err) {
        console.error('Error processing payment callback:', err);
        setPaymentResult({
          success: false,
          status: 'failed',
          error: 'Erreur lors du traitement de la réponse de paiement'
        });
      } finally {
        setLoading(false);
      }
    };

    processPaymentCallback();
  }, [searchParams, onPaymentComplete]);

  const handleReturnToDemande = () => {
    // Navigate back to the demande or dashboard
    navigate('/user/demandes');
  };

  const handleRetryPayment = () => {
    // Navigate back to payment step
    navigate(-2); // Go back 2 steps to return to payment selection
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50">
        <div className="bg-white p-8 rounded-lg shadow-md max-w-md w-full mx-4 text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">
            Traitement du paiement...
          </h2>
          <p className="text-gray-600">
            Veuillez patienter pendant que nous vérifions votre paiement.
          </p>
        </div>
      </div>
    );
  }

  if (!paymentResult) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50">
        <div className="bg-white p-8 rounded-lg shadow-md max-w-md w-full mx-4 text-center">
          <AlertCircle className="h-16 w-16 text-yellow-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">
            Erreur de traitement
          </h2>
          <p className="text-gray-600 mb-6">
            Aucune information de paiement trouvée.
          </p>
          <button
            onClick={handleReturnToDemande}
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Retourner aux demandes
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50">
      <div className="bg-white p-8 rounded-lg shadow-md max-w-md w-full mx-4 text-center">
        {paymentResult.success ? (
          <>
            <CheckCircle className="h-16 w-16 text-green-500 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-green-900 mb-2">
              Paiement réussi !
            </h2>
            <p className="text-gray-600 mb-6">
              Votre paiement a été traité avec succès. Votre demande de création d'entreprise 
              va maintenant être traitée par notre équipe.
            </p>
            
            {paymentResult.orderId && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
                <div className="text-sm text-green-800">
                  <div className="flex justify-between mb-1">
                    <span>Numéro de commande:</span>
                    <span className="font-medium">#{paymentResult.orderId}</span>
                  </div>
                  {paymentResult.transactionId && (
                    <div className="flex justify-between mb-1">
                      <span>ID de transaction:</span>
                      <span className="font-medium">{paymentResult.transactionId}</span>
                    </div>
                  )}
                  {paymentResult.amount && (
                    <div className="flex justify-between">
                      <span>Montant payé:</span>
                      <span className="font-medium">{paymentResult.amount.toLocaleString()} DH</span>
                    </div>
                  )}
                </div>
              </div>
            )}
            
            <button
              onClick={handleReturnToDemande}
              className="inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-white bg-green-600 hover:bg-green-700"
            >
              Voir mes demandes
            </button>
          </>
        ) : paymentResult.status === 'cancelled' ? (
          <>
            <AlertCircle className="h-16 w-16 text-yellow-500 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-yellow-900 mb-2">
              Paiement annulé
            </h2>
            <p className="text-gray-600 mb-6">
              Vous avez annulé le paiement. Votre demande est toujours en attente. 
              Vous pouvez reprendre le paiement à tout moment.
            </p>
            
            <div className="flex flex-col space-y-3">
              <button
                onClick={handleRetryPayment}
                className="inline-flex items-center justify-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700"
              >
                Reprendre le paiement
              </button>
              <button
                onClick={handleReturnToDemande}
                className="inline-flex items-center justify-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Retourner aux demandes
              </button>
            </div>
          </>
        ) : (
          <>
            <XCircle className="h-16 w-16 text-red-500 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-red-900 mb-2">
              Échec du paiement
            </h2>
            <p className="text-gray-600 mb-4">
              Le paiement n'a pas pu être traité.
            </p>
            
            {paymentResult.error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
                <p className="text-sm text-red-800">
                  <strong>Erreur:</strong> {paymentResult.error}
                </p>
              </div>
            )}
            
            <div className="flex flex-col space-y-3">
              <button
                onClick={handleRetryPayment}
                className="inline-flex items-center justify-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-white bg-red-600 hover:bg-red-700"
              >
                Réessayer le paiement
              </button>
              <button
                onClick={handleReturnToDemande}
                className="inline-flex items-center justify-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Retourner aux demandes
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default PaymentCallback;
