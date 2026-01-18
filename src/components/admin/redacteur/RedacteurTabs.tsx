import React, { useState } from 'react';
import NouvelleRedaction from './NouvelleRedaction';
import ListeRedactions from './ListeRedactions';
import { User } from '../../../utils/userService';
import AdminDashboardLayout from '../DashboardLayout';
import { Toaster } from 'react-hot-toast';

interface RedacteurTabsProps {
  user: User;
  onLogout: () => void;
}

const RedacteurTabs: React.FC<RedacteurTabsProps> = ({ user, onLogout }) => {
  const [activeTab, setActiveTab] = useState<'nouvelle' | 'liste'>('nouvelle');

  return (
    <AdminDashboardLayout user={user} onLogout={onLogout}>
      {/* Toast notifications container */}
      <Toaster position="top-right" />
      
      <div className="bg-white rounded-lg shadow-sm">
        <div className="p-6">
          <h1 className="text-2xl font-bold text-gray-800 mb-4">Outils - Rédacteur</h1>
          
          {/* Tabs */}
          <div className="border-b border-gray-200 mb-6">
            <nav className="-mb-px flex space-x-6">
              <button
                onClick={() => setActiveTab('nouvelle')}
                className={`py-4 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'nouvelle'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                Nouvelle Rédaction
              </button>
              <button
                onClick={() => setActiveTab('liste')}
                className={`py-4 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'liste'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                Liste Rédactions
              </button>
            </nav>
          </div>
        </div>
        
        {/* Tab Content - with full height for the content area */}
        <div className="h-[calc(100vh-250px)]">
          {activeTab === 'nouvelle' && <NouvelleRedaction user={user} />}
          {activeTab === 'liste' && <ListeRedactions user={user} />}
        </div>
      </div>
    </AdminDashboardLayout>
  );
};

export default RedacteurTabs; 