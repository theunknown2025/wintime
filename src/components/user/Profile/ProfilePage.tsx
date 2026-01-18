import React from 'react';
import { User } from '../../../utils/userService';
import DashboardLayout from '../DashboardLayout';
import ProfileForm from './ProfileForm';
import { Shield, User as UserIcon, MapPin, Phone } from 'lucide-react';

interface ProfilePageProps {
  user: User;
  onLogout: () => void;
}

const ProfilePage: React.FC<ProfilePageProps> = ({ user, onLogout }) => {
  return (
    <DashboardLayout user={user} onLogout={onLogout}>
      <div className="bg-white rounded-lg shadow-sm p-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-800 mb-2">Mon Profil</h1>
          <p className="text-gray-600">
            Complétez vos informations personnelles pour un traitement optimal de vos demandes.
          </p>
        </div>

        {/* Info Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="bg-blue-50 p-4 rounded-lg border border-blue-100">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <UserIcon className="h-6 w-6 text-blue-600" />
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-gray-900">
                  Informations Personnelles
                </h3>
                <p className="text-xs text-gray-500">
                  Nom, prénom, date de naissance
                </p>
              </div>
            </div>
          </div>

          <div className="bg-blue-50 p-4 rounded-lg border border-blue-100">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Shield className="h-6 w-6 text-blue-600" />
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-gray-900">
                  Pièce d'Identité
                </h3>
                <p className="text-xs text-gray-500">
                  Type et numéro de document
                </p>
              </div>
            </div>
          </div>

          <div className="bg-green-50 p-4 rounded-lg border border-green-100">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <MapPin className="h-6 w-6 text-green-600" />
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-gray-900">
                  Adresse
                </h3>
                <p className="text-xs text-gray-500">
                  Coordonnées complètes
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Security Notice */}
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
          <div className="flex items-start">
            <Shield className="h-5 w-5 text-yellow-600 mt-0.5 mr-3 flex-shrink-0" />
            <div>
              <h3 className="text-sm font-medium text-yellow-800">
                Sécurité et Confidentialité
              </h3>
              <p className="text-sm text-yellow-700 mt-1">
                Vos informations personnelles sont cryptées et stockées de manière sécurisée. 
                Elles ne seront utilisées que pour le traitement de vos demandes.
              </p>
            </div>
          </div>
        </div>

        {/* Profile Form */}
        <div className="bg-gray-50 rounded-lg p-6">
          <ProfileForm user={user} />
        </div>

        {/* Additional Information */}
        <div className="mt-6 bg-gray-50 rounded-lg p-4">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            Informations Importantes
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm text-gray-600">
            <div>
              <h4 className="font-medium text-gray-900 mb-2">Formats de Photo Acceptés</h4>
              <ul className="list-disc list-inside space-y-1">
                <li>JPEG (.jpg, .jpeg)</li>
                <li>PNG (.png)</li>
                <li>GIF (.gif)</li>
                <li>Taille maximale: 5MB</li>
                <li>Résolution recommandée: 400x400px minimum</li>
              </ul>
            </div>
            <div>
              <h4 className="font-medium text-gray-900 mb-2">Documents d'Identité Acceptés</h4>
              <ul className="list-disc list-inside space-y-1">
                <li>Passeport français ou étranger</li>
                <li>Carte nationale d'identité</li>
                <li>Permis de conduire</li>
                <li>Titre de séjour</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default ProfilePage; 