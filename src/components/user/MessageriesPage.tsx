import React from 'react';
import { User } from '../../utils/userService';
import DashboardLayout from './DashboardLayout';
import { Messagerie } from './Messagerie';

interface MessageriesPageProps {
  user: User;
  onLogout: () => void;
}

const MessageriesPage: React.FC<MessageriesPageProps> = ({ user, onLogout }) => {
  return (
    <DashboardLayout user={user} onLogout={onLogout}>
      <div className="h-[calc(100vh-200px)]">
        <Messagerie user={user} />
      </div>
    </DashboardLayout>
  );
};

export default MessageriesPage; 