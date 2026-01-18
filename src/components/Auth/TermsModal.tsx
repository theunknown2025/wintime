import React from 'react';

interface TermsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const TermsModal: React.FC<TermsModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-2xl font-bold text-gray-800">Termes et références</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
          <div className="prose prose-sm max-w-none">
            <h3 className="text-lg font-semibold mb-4">1. Acceptation des termes</h3>
            <p className="mb-4 text-gray-700">
              En utilisant nos services, vous acceptez d'être lié par ces termes et conditions. 
              Si vous n'acceptez pas ces termes, veuillez ne pas utiliser nos services.
            </p>

            <h3 className="text-lg font-semibold mb-4">2. Description des services</h3>
            <p className="mb-4 text-gray-700">
              Wintime fournit des services de création d'entreprise et d'accompagnement juridique. 
              Nos services incluent l'assistance à la création de sociétés, la gestion de demandes 
              administratives et le support juridique.
            </p>

            <h3 className="text-lg font-semibold mb-4">3. Utilisation du service</h3>
            <p className="mb-4 text-gray-700">
              Vous vous engagez à utiliser nos services uniquement à des fins légales et conformément 
              à ces termes. Vous êtes responsable de maintenir la confidentialité de votre compte.
            </p>

            <h3 className="text-lg font-semibold mb-4">4. Protection des données</h3>
            <p className="mb-4 text-gray-700">
              Nous nous engageons à protéger vos données personnelles conformément au RGPD. 
              Vos informations ne seront utilisées que dans le cadre de la prestation de nos services.
            </p>

            <h3 className="text-lg font-semibold mb-4">5. Responsabilité</h3>
            <p className="mb-4 text-gray-700">
              Wintime s'efforce de fournir des services de qualité mais ne peut garantir 
              l'exactitude absolue de toutes les informations. Nous déclinons toute responsabilité 
              pour les dommages indirects.
            </p>

            <h3 className="text-lg font-semibold mb-4">6. Propriété intellectuelle</h3>
            <p className="mb-4 text-gray-700">
              Tout le contenu de notre plateforme, y compris les textes, images et logiciels, 
              est protégé par les droits de propriété intellectuelle de Wintime.
            </p>

            <h3 className="text-lg font-semibold mb-4">7. Modifications des termes</h3>
            <p className="mb-4 text-gray-700">
              Nous nous réservons le droit de modifier ces termes à tout moment. 
              Les modifications seront notifiées aux utilisateurs par email ou via la plateforme.
            </p>

            <h3 className="text-lg font-semibold mb-4">8. Droit applicable</h3>
            <p className="mb-4 text-gray-700">
              Ces termes sont régis par le droit français. Tout litige sera soumis 
              à la compétence des tribunaux français.
            </p>

            <h3 className="text-lg font-semibold mb-4">9. Contact</h3>
            <p className="mb-4 text-gray-700">
              Pour toute question concernant ces termes, vous pouvez nous contacter à l'adresse 
              suivante : contact@wintime.fr
            </p>

            <div className="mt-8 p-4 bg-gray-50 rounded-lg">
              <p className="text-sm text-gray-600">
                <strong>Date de dernière mise à jour :</strong> {new Date().toLocaleDateString('fr-FR')}
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end p-6 border-t border-gray-200">
          <button
            onClick={onClose}
            className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-6 rounded-lg transition-colors"
          >
            J'ai compris
          </button>
        </div>
      </div>
    </div>
  );
};

export default TermsModal; 