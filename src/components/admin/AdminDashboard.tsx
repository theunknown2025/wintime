import React from 'react';
import { User } from '../../utils/userService';
import AdminDashboardLayout from './DashboardLayout';
import Dashboard from './Dashboard';

interface AdminDashboardProps {
  user: User;
  onLogout: () => void;
}

const AdminDashboard: React.FC<AdminDashboardProps> = ({ user, onLogout }) => {
  return (
    <AdminDashboardLayout user={user} onLogout={onLogout}>
      <Dashboard user={user} onLogout={onLogout} />
    </AdminDashboardLayout>
  );
};

export default AdminDashboard; 