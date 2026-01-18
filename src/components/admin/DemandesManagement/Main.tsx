import React from 'react';
import ListDemandes from './ListDemandes';
import { User } from '../../../utils/userService';
import AdminDashboardLayout from '../DashboardLayout';
import { FileText } from 'lucide-react';

interface MainProps {
  user: User;
  onLogout?: () => void;
}

const Main: React.FC<MainProps> = ({ user, onLogout }) => {
  return (
    <AdminDashboardLayout user={user} onLogout={onLogout || (() => {})}>
      <div className="bg-white rounded-lg shadow-sm p-6">
        <h1 className="text-2xl font-bold text-gray-800 mb-6 flex items-center">
          <FileText className="h-7 w-7 mr-3 text-blue-600" />
          Gestion des Demandes
        </h1>
        <ListDemandes user={user} />
      </div>
    </AdminDashboardLayout>
  );
};

export default Main; 