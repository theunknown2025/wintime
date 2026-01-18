import React from 'react';
import { User } from '../../../utils/userService';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../ui/tabs';
import { FileText, Users, TrendingUp } from 'lucide-react';
import DemandesDashboard from './DemandesDashboard';
import CreationsDashboard from './CreationsDashboard';
import MainOverview from './MainOverview';

interface DashboardProps {
  user: User;
  onLogout: () => void;
}

const Dashboard: React.FC<DashboardProps> = () => {
  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-sm p-6">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">Dashboard Administrateur</h1>
        <p className="text-gray-600">Vue d'ensemble des demandes et créations d'entreprises</p>
      </div>

      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3 bg-white rounded-lg shadow-sm p-1">
          <TabsTrigger value="overview">
            <div className="flex items-center space-x-2 py-2 px-3">
              <TrendingUp size={20} />
              <span>Vue d'ensemble</span>
            </div>
          </TabsTrigger>
          <TabsTrigger value="demandes">
            <div className="flex items-center space-x-2 py-2 px-3">
              <FileText size={20} />
              <span>Demandes</span>
            </div>
          </TabsTrigger>
          <TabsTrigger value="creations">
            <div className="flex items-center space-x-2 py-2 px-3">
              <Users size={20} />
              <span>Créations</span>
            </div>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <MainOverview />
        </TabsContent>

        <TabsContent value="demandes" className="space-y-6">
          <DemandesDashboard />
        </TabsContent>

        <TabsContent value="creations" className="space-y-6">
          <CreationsDashboard />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Dashboard; 