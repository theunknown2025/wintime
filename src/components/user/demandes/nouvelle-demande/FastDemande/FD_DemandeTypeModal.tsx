import React from 'react';
import { X, Clock, FileText, CheckCircle } from 'lucide-react';

interface DemandeTypeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectStandard: () => void;
  onSelectFast: () => void;
}

const FD_DemandeTypeModal: React.FC<DemandeTypeModalProps> = ({
  isOpen,
  onClose,
  onSelectStandard,
  onSelectFast
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black bg-opacity-50 transition-opacity"
        onClick={onClose}
      />
      
      {/* Modal */}
      <div className="flex min-h-full items-center justify-center p-4">
        <div className="relative bg-white rounded-lg shadow-xl max-w-4xl w-full p-6 md:p-8">
          {/* Close button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="h-6 w-6" />
          </button>

          {/* Header */}
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-2">
              Prière de choisir la demande que vous voulez saisir :
            </h2>
          </div>

          {/* Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            {/* Demande Rapide Card */}
            <div
              onClick={onSelectFast}
              className="relative border-2 border-blue-200 rounded-lg p-6 cursor-pointer hover:border-blue-400 hover:shadow-lg transition-all duration-200 bg-gradient-to-br from-blue-50 to-white"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <div className="bg-blue-100 p-3 rounded-lg">
                    <Clock className="h-6 w-6 text-blue-600" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-gray-900">Demande Rapide</h3>
                    <p className="text-sm text-blue-600 font-medium">5 minutes</p>
                  </div>
                </div>
              </div>
              
              <p className="text-gray-700 mb-4">
                Fournir les éléments initiaux
              </p>

              <div className="space-y-2 mb-4">
                <div className="flex items-center text-sm text-gray-600">
                  <CheckCircle className="h-4 w-4 text-blue-600 mr-2 flex-shrink-0" />
                  <span>Forme juridique</span>
                </div>
                <div className="flex items-center text-sm text-gray-600">
                  <CheckCircle className="h-4 w-4 text-blue-600 mr-2 flex-shrink-0" />
                  <span>Informations de création</span>
                </div>
                <div className="flex items-center text-sm text-gray-600">
                  <CheckCircle className="h-4 w-4 text-blue-600 mr-2 flex-shrink-0" />
                  <span>Secteur d'activité</span>
                </div>
                <div className="flex items-center text-sm text-gray-600">
                  <CheckCircle className="h-4 w-4 text-blue-600 mr-2 flex-shrink-0" />
                  <span>Documents de création</span>
                </div>
                <div className="flex items-center text-sm text-gray-600">
                  <CheckCircle className="h-4 w-4 text-blue-600 mr-2 flex-shrink-0" />
                  <span>Paiement et soumission</span>
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-blue-200">
                <p className="text-xs text-gray-500 italic">
                  NB: et on va vous accompagner une fois le paiement est effectué
                </p>
              </div>
            </div>

            {/* Demande Standard Card */}
            <div
              onClick={onSelectStandard}
              className="relative border-2 border-gray-200 rounded-lg p-6 cursor-pointer hover:border-gray-400 hover:shadow-lg transition-all duration-200 bg-gradient-to-br from-gray-50 to-white"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <div className="bg-gray-100 p-3 rounded-lg">
                    <FileText className="h-6 w-6 text-gray-600" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-gray-900">Demande Standard</h3>
                    <p className="text-sm text-gray-600 font-medium">30 minutes</p>
                  </div>
                </div>
              </div>
              
              <p className="text-gray-700 mb-4">
                Fournir tous les informations sur votre demande
              </p>

              <div className="space-y-2 mb-4">
                <div className="flex items-center text-sm text-gray-600">
                  <CheckCircle className="h-4 w-4 text-gray-600 mr-2 flex-shrink-0" />
                  <span>Formulaire complet</span>
                </div>
                <div className="flex items-center text-sm text-gray-600">
                  <CheckCircle className="h-4 w-4 text-gray-600 mr-2 flex-shrink-0" />
                  <span>Tous les détails</span>
                </div>
                <div className="flex items-center text-sm text-gray-600">
                  <CheckCircle className="h-4 w-4 text-gray-600 mr-2 flex-shrink-0" />
                  <span>Informations détaillées</span>
                </div>
                <div className="flex items-center text-sm text-gray-600">
                  <CheckCircle className="h-4 w-4 text-gray-600 mr-2 flex-shrink-0" />
                  <span>Documents complets</span>
                </div>
                <div className="flex items-center text-sm text-gray-600">
                  <CheckCircle className="h-4 w-4 text-gray-600 mr-2 flex-shrink-0" />
                  <span>Paiement et soumission</span>
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-gray-200">
                <p className="text-xs text-gray-500 italic">
                  NB: et on va vous accompagner une fois le paiement est effectué
                </p>
              </div>
            </div>
          </div>

          {/* Footer note */}
          <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
            <p className="text-sm text-blue-800 text-center">
              <strong>Note importante :</strong> Les deux options vous permettront de finaliser votre demande. 
              La demande rapide est idéale si vous souhaitez commencer rapidement, tandis que la demande standard 
              vous permet de fournir toutes les informations dès le départ.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FD_DemandeTypeModal;

