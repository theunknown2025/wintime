import React from 'react';
import { User } from '../../../utils/userService';
import AssistantDashboardLayout from '../DashboardLayout';
import { UserCircle, Mail, Phone, MapPin } from 'lucide-react';

interface ProfileProps {
  user: User;
  onLogout: () => void;
}

const Profile: React.FC<ProfileProps> = ({ user, onLogout }) => {
  return (
    <AssistantDashboardLayout user={user} onLogout={onLogout}>
      <div className="space-y-6">
        <div className="bg-white rounded-lg shadow-sm p-6">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Mon Profil</h1>
          <p className="text-gray-600">Gérez vos informations personnelles</p>
        </div>

        <div className="bg-white rounded-lg shadow-sm p-6">
          <div className="flex items-center space-x-6 mb-6">
            <div className="w-24 h-24 rounded-full overflow-hidden bg-gray-200 flex items-center justify-center">
              <UserCircle className="w-16 h-16 text-gray-400" />
            </div>
            <div>
              <h2 className="text-2xl font-semibold text-gray-800">
                {user.firstName} {user.lastName}
              </h2>
              <p className="text-gray-500">{user.email}</p>
              <span className="mt-2 inline-block px-3 py-1 bg-green-100 text-green-700 rounded-full text-xs font-medium">
                Assistant
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div className="flex items-center space-x-3">
                <Mail className="w-5 h-5 text-gray-400" />
                <div>
                  <p className="text-sm text-gray-500">Email</p>
                  <p className="text-gray-800 font-medium">{user.email}</p>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center space-x-3">
                <UserCircle className="w-5 h-5 text-gray-400" />
                <div>
                  <p className="text-sm text-gray-500">Nom complet</p>
                  <p className="text-gray-800 font-medium">
                    {user.firstName} {user.lastName}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AssistantDashboardLayout>
  );
};

export default Profile;

