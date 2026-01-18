import React, { useState } from 'react';
import { ArrowLeft, X, CheckCircle, Send } from 'lucide-react';
import { User } from '../../../../../utils/userService';
import { updateDemandeStatus } from '../../../../../services/demandeService';
import { toast } from 'sonner';

interface FD_StepSixProps {
  formData: any;
  onPrevious: () => void;
  onCancel: () => void;
  user: User;
  demandeId: string;
  onComplete: () => void;
}

const FD_StepSix: React.FC<FD_StepSixProps> = ({
  formData,
  onPrevious,
  onCancel,
  user,
  demandeId,
  onComplete
}) => {
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    // Strict validation: demandeId must be a non-empty string
    if (!demandeId || typeof demandeId !== 'string' || demandeId.trim() === '') {
      console.error('❌ [FD_StepSix] Cannot submit: demandeId is missing or invalid:', demandeId);
      toast.error('ID de demande manquant. Veuillez actualiser la page.');
      return;
    }

    try {
      setSubmitting(true);
      
      console.log('🟡 [FD_StepSix] Submitting demande:', demandeId);
      // Update demande status to submitted
      const { error } = await updateDemandeStatus(demandeId, 'submitted');
      
      if (error) {
        throw error;
      }

      toast.success('Votre demande a été soumise avec succès !');
      onComplete();
    } catch (error) {
      console.error('Error submitting demande:', error);
      toast.error('Erreur lors de la soumission de la demande');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
        <div className="text-center mb-8">
          <CheckCircle className="h-16 w-16 text-green-600 mx-auto mb-4" />
          <h2 className="text-2xl font-semibold text-gray-900 mb-2">
            Soumission de votre demande
          </h2>
          <p className="text-gray-600">
            Vérifiez les informations ci-dessous avant de soumettre votre demande
          </p>
        </div>

        {/* Summary */}
        <div className="bg-gray-50 rounded-lg p-6 mb-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Récapitulatif</h3>
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-gray-600">Forme juridique:</span>
              <span className="font-medium">{formData.formeJuridique?.toUpperCase() || 'N/A'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Ville:</span>
              <span className="font-medium">{formData.city || 'N/A'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Secteur d'activité:</span>
              <span className="font-medium">{formData.secteur || 'N/A'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Statut du paiement:</span>
              <span className="font-medium text-green-600">
                {formData.paymentStatus === 'completed' ? 'Payé' : 'En attente'}
              </span>
            </div>
          </div>
        </div>

        {/* Important Note */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mb-6">
          <h4 className="font-semibold text-blue-900 mb-2">Note importante</h4>
          <p className="text-sm text-blue-800">
            Une fois votre demande soumise, notre équipe vous accompagnera pour finaliser 
            les étapes restantes. Vous recevrez un email de confirmation avec les prochaines étapes.
          </p>
        </div>

        {/* Submit Button */}
        <div className="text-center">
          <button
            onClick={handleSubmit}
            disabled={submitting || formData.paymentStatus !== 'completed'}
            className="inline-flex items-center px-8 py-3 border border-transparent shadow-sm text-base font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {submitting ? (
              <>
                <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-white mr-2"></div>
                Soumission en cours...
              </>
            ) : (
              <>
                <Send className="h-5 w-5 mr-2" />
                Soumettre la demande
              </>
            )}
          </button>
        </div>
      </div>

      {/* Action buttons */}
      <div className="flex items-center justify-between pt-4">
        <div className="flex space-x-3">
          {onPrevious && (
            <button
              onClick={onPrevious}
              className="inline-flex items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
              disabled={submitting}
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
              disabled={submitting}
            >
              <X className="h-4 w-4 mr-2" />
              Annuler
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default FD_StepSix;

