import React from 'react';
import { FileText } from 'lucide-react';

const DemandeHeader: React.FC = () => {
  return (
    <div className="bg-blue-50 rounded-lg p-6">
      <div className="flex items-start space-x-4">
        <div className="bg-blue-100 rounded-lg p-2">
          <FileText className="w-6 h-6 text-blue-600" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-gray-800 mb-2">
            Créer une nouvelle demande
          </h2>
          <p className="text-gray-600">
            Remplissez le formulaire ci-dessous pour soumettre une nouvelle demande. 
            Assurez-vous de fournir tous les détails nécessaires pour un traitement rapide.
          </p>
        </div>
      </div>
    </div>
  );
};

export default DemandeHeader; 