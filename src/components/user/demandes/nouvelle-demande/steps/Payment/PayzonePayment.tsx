import React, { useRef, useEffect, useState } from 'react';
import { PaymentData } from './types';
import { PAYZONE_CONFIG, PAYMENT_URLS, generatePayzonePayload } from './PaymentConfig';

interface PayzonePaymentProps {
  paymentData: PaymentData;
  onSuccess?: (response: any) => void;
  onError?: (error: string) => void;
  onCancel?: () => void;
}

const PayzonePayment: React.FC<PayzonePaymentProps> = ({
  paymentData,
  onSuccess,
  onError,
  onCancel
}) => {
  const formRef = useRef<HTMLFormElement>(null);
  const [payzoneData, setPayzoneData] = useState<{payload: string; signature: string} | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const preparePayment = async () => {
      try {
        // Prepare the payload and signature for Payzone
        const data = await generatePayzonePayload({
          orderId: paymentData.orderId,
          amount: paymentData.amount,
          description: paymentData.description,
          customerName: paymentData.customerName,
          customerEmail: paymentData.customerEmail,
          successUrl: paymentData.returnUrl || PAYMENT_URLS.returnUrl,
          failureUrl: paymentData.cancelUrl || PAYMENT_URLS.cancelUrl,
          cancelUrl: paymentData.cancelUrl || PAYMENT_URLS.cancelUrl,
          callbackUrl: paymentData.notificationUrl || PAYMENT_URLS.notificationUrl,
        });

        setPayzoneData(data);
        setLoading(false);

        // Auto-submit the form after a short delay
        setTimeout(() => {
          if (formRef.current) {
            console.log('Submitting form to Payzone with payload:', data.payload);
            formRef.current.submit();
          }
        }, 1000);
      } catch (error) {
        console.error('Error preparing payment:', error);
        setLoading(false);
        if (onError) {
          onError('Erreur lors de la préparation du paiement');
        }
      }
    };

    preparePayment();
  }, [paymentData, onError]);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50">
      <div className="bg-white p-8 rounded-lg shadow-md max-w-md w-full mx-4">
        <div className="text-center mb-6">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">
            Redirection vers Payzone
          </h2>
          <p className="text-gray-600">
            Vous allez être redirigé vers la page de paiement sécurisée...
          </p>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
          <h3 className="text-sm font-medium text-blue-900 mb-2">Détails du paiement</h3>
          <div className="space-y-1 text-sm text-blue-800">
            <div className="flex justify-between">
              <span>Montant:</span>
              <span className="font-medium">{paymentData.amount.toLocaleString()} DH</span>
            </div>
            <div className="flex justify-between">
              <span>Commande:</span>
              <span className="font-medium">#{paymentData.orderId}</span>
            </div>
            <div className="flex justify-between">
              <span>Description:</span>
              <span className="font-medium">{paymentData.description}</span>
            </div>
          </div>
        </div>

        {/* Hidden form that auto-submits to Payzone */}
        {payzoneData && (
          <form
            ref={formRef}
            method="POST"
            action={PAYZONE_CONFIG.paywallUrl}
            style={{ display: 'none' }}
          >
            <input type="hidden" name="payload" value={payzoneData.payload} />
            <input type="hidden" name="signature" value={payzoneData.signature} />
          </form>
        )}

        {/* Manual submit button as fallback */}
        <div className="text-center">
          {loading ? (
            <div className="text-sm text-gray-600">Préparation du paiement...</div>
          ) : (
            <button
              onClick={() => formRef.current?.submit()}
              disabled={!payzoneData}
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
            >
              Continuer vers le paiement
            </button>
          )}
        </div>

        <div className="mt-6 text-center">
          <button
            onClick={onCancel}
            className="text-sm text-gray-500 hover:text-gray-700"
          >
            Annuler et retourner
          </button>
        </div>
      </div>

      {/* Security notice */}
      <div className="mt-6 text-center text-xs text-gray-500 max-w-md">
        <p>
          🔒 Paiement sécurisé par Payzone. Vos informations bancaires sont protégées 
          et ne transitent jamais par nos serveurs.
        </p>
      </div>

      {/* Payment footer logos (requested by Payzone) */}
      <div className="mt-6 mb-4 flex items-center justify-center">
        <img
          src="/images/Box2.png"
          alt="Ce site web est sécurisé 3D Secure - Payzone / Visa / Mastercard"
          className="max-h-10 w-auto"
        />
      </div>
    </div>
  );
};

export default PayzonePayment;
