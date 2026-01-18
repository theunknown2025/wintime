import React from 'react';
import { User } from '../../utils/userService';
import DashboardLayout from './DashboardLayout';

interface UserDashboardProps {
  user: User;
  onLogout: () => void;
}

const UserDashboard: React.FC<UserDashboardProps> = ({ user, onLogout }) => {
  return (
    <DashboardLayout user={user} onLogout={onLogout}>
      <div className="bg-white rounded-lg shadow-sm p-6">
        <h1 className="text-2xl font-bold text-gray-800 mb-4">Tableau de bord</h1>
        <p className="text-gray-600">
          Bienvenue sur votre tableau de bord. Utilisez le menu à gauche pour naviguer entre les différentes sections.
        </p>
      </div>
    </DashboardLayout>
  );
};

export default UserDashboard; 