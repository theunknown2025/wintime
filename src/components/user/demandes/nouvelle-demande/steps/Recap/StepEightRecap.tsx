import React from 'react';
import { CreditCard } from 'lucide-react';
import { AccordionItem, AccordionTrigger, AccordionContent } from '../../../../../../components/ui/accordion';

interface StepEightRecapProps {
  paymentMethod?: string;
  paymentAmount?: number;
  paymentStatus?: string;
  onEdit?: () => void;
}

const StepEightRecap: React.FC<StepEightRecapProps> = ({
  paymentMethod,
  paymentAmount = 0,
  paymentStatus,
  onEdit
}) => {
  const formatAmount = (amount: number) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'MAD'
    }).format(amount);
  };

  const getPaymentStatusLabel = (status?: string) => {
    switch (status?.toLowerCase()) {
      case 'pending':
        return 'En attente';
      case 'completed':
        return 'Complété';
      case 'failed':
        return 'Échoué';
      default:
        return 'Non initié';
    }
  };

  const getPaymentMethodLabel = (method?: string) => {
    switch (method?.toLowerCase()) {
      case 'card':
        return 'Carte bancaire';
      case 'transfer':
        return 'Virement bancaire';
      case 'cash':
        return 'Espèces';
      default:
        return 'Non sélectionné';
    }
  };

  return (
    <AccordionItem value="step-8">
      <AccordionTrigger className="hover:no-underline">
        <div className="flex items-center gap-2">
          <CreditCard className="h-5 w-5" />
          <span>PAIEMENT</span>
        </div>
      </AccordionTrigger>
      <AccordionContent>
        <div className="space-y-4 p-4">
          <div className="flex justify-between items-start">
            <div className="flex-1">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className="font-semibold">Montant total:</p>
                  <p className="text-lg text-blue-600">{formatAmount(paymentAmount)}</p>
                </div>

                <div>
                  <p className="font-semibold">Méthode de paiement:</p>
                  <p>{getPaymentMethodLabel(paymentMethod)}</p>
                </div>

                <div className="md:col-span-2">
                  <p className="font-semibold">Statut du paiement:</p>
                  <div className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-sm font-medium
                    ${paymentStatus === 'completed' ? 'bg-green-100 text-green-800' : 
                      paymentStatus === 'pending' ? 'bg-yellow-100 text-yellow-800' : 
                      paymentStatus === 'failed' ? 'bg-red-100 text-red-800' : 
                      'bg-gray-100 text-gray-800'}`}
                  >
                    {getPaymentStatusLabel(paymentStatus)}
                  </div>
                </div>
              </div>
            </div>
            {onEdit && (
              <button
                onClick={onEdit}
                className="text-blue-600 hover:text-blue-800"
              >
                Modifier
              </button>
            )}
          </div>
        </div>
      </AccordionContent>
    </AccordionItem>
  );
};

export default StepEightRecap; 