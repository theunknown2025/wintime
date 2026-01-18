import React from 'react';
import { User } from '../../utils/userService';
import AdminDashboardLayout from './DashboardLayout';
import { AdminMessagerie } from './Messagerie';

interface AdminMessagingPageProps {
  user: User;
  onLogout: () => void;
}

const AdminMessagingPage: React.FC<AdminMessagingPageProps> = ({ user, onLogout }) => {
  const adminUser = {
    id: user.id,
    firstName: user.firstName || 'Admin',
    lastName: user.lastName || 'User',
    email: user.email,
    role: user.role
  };

  return (
    <AdminDashboardLayout user={user} onLogout={onLogout}>
      <div className="h-[calc(100vh-200px)]">
        <AdminMessagerie adminUser={adminUser} />
      </div>
    </AdminDashboardLayout>
  );
};

export default AdminMessagingPage; 