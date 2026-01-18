import React from 'react';
import { ArrowRight, ClipboardList, Clock, CheckCircle } from 'lucide-react';

interface FD_StepZeroProps {
  onNext: () => void;
}

const FD_StepZero: React.FC<FD_StepZeroProps> = ({ onNext }) => {
  return (
    <div className="space-y-8">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">
          Processus de création d'une nouvelle demande rapide
        </h2>
        <p className="text-gray-600 max-w-2xl mx-auto">
          Suivez les étapes ci-dessous pour soumettre votre demande rapide. Nous vous guiderons tout au long du processus.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center mb-4">
            <ClipboardList className="h-6 w-6 text-blue-600 mr-2" />
            <h3 className="font-semibold text-gray-900">1. Remplir le formulaire</h3>
          </div>
          <p className="text-gray-600 text-sm">
            Fournissez les informations nécessaires concernant votre demande.
          </p>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center mb-4">
            <Clock className="h-6 w-6 text-blue-600 mr-2" />
            <h3 className="font-semibold text-gray-900">2. Vérification</h3>
          </div>
          <p className="text-gray-600 text-sm">
          Contrôlez les données saisies pour vous assurer de leur exactitude avant validation.
          </p>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center mb-4">
            <CheckCircle className="h-6 w-6 text-blue-600 mr-2" />
            <h3 className="font-semibold text-gray-900">3. Soumission</h3>
          </div>
          <p className="text-gray-600 text-sm">
          Envoyez votre dossier pour qu'il soit pris en charge par notre équipe.
          </p>
        </div>
      </div>

      <div className="flex justify-center mt-8">
        <button
          onClick={onNext}
          className="inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
        >
          Commencer
          <ArrowRight className="ml-2 h-5 w-5" />
        </button>
      </div>
    </div>
  );
};

export default FD_StepZero;

