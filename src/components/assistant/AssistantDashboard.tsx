import React from 'react';
import { User } from '../../utils/userService';
import AssistantDashboardLayout from './DashboardLayout';
import Dashboard from './Dashboard';

interface AssistantDashboardProps {
  user: User;
  onLogout: () => void;
}

const AssistantDashboard: React.FC<AssistantDashboardProps> = ({ user, onLogout }) => {
  return (
    <AssistantDashboardLayout user={user} onLogout={onLogout}>
      <Dashboard user={user} onLogout={onLogout} />
    </AssistantDashboardLayout>
  );
};

export default AssistantDashboard;

