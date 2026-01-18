import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { User } from '../../../utils/userService';
import AssistantDashboardLayout from '../DashboardLayout';
import ListeDemandes from './ListeDemandes';
import NouvelleDemande from '../../user/demandes/nouvelle-demande/NouvelleDemande';
import { DemandeStep1, createNewDemande, getDemandeById } from '../../../services/demandeService';
import { DemandeProvider } from '../../../contexts/DemandeContext';

interface DemandesProps {
  user: User;
  onLogout: () => void;
}

const Demandes: React.FC<DemandesProps> = ({ user, onLogout }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [activeView, setActiveView] = useState<'liste' | 'nouvelle'>('liste');
  const [currentDemande, setCurrentDemande] = useState<DemandeStep1 | null>(null);

  // Check for ?view= query parameter to set initial view
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const view = params.get('view');
    if (view === 'nouvelle') {
      setActiveView('nouvelle');
    } else {
      setActiveView('liste');
    }
  }, [location]);

  // Load current demande when in nouvelle view
  useEffect(() => {
    const loadCurrentDemande = async () => {
      if (activeView === 'nouvelle') {
        try {
          const params = new URLSearchParams(location.search);
          const continueDemandeId = params.get('continue');
          const editDemandeId = params.get('edit');
          
          if (continueDemandeId || editDemandeId) {
            const { demande, error } = await getDemandeById(continueDemandeId || editDemandeId || '');
            if (!error && demande) {
              setCurrentDemande(demande);
            }
          } else {
            setCurrentDemande(null);
          }
        } catch (error) {
          console.error('Error loading current demande:', error);
          setCurrentDemande(null);
        }
      } else {
        setCurrentDemande(null);
      }
    };

    loadCurrentDemande();
  }, [activeView, location.search]);

  // Update URL when view changes
  const handleViewChange = (view: 'liste' | 'nouvelle') => {
    setActiveView(view);
    navigate(`/assistant/demandes?view=${view}`, { replace: true });
  };

  // Function to start a new demande
  const handleNewDemande = async () => {
    try {
      if (!user.id) {
        console.error('User ID not available');
        return;
      }

      // Create a new demande record in the database (for assistant)
      const { demande, error } = await createNewDemande(user.id);
      
      if (error) {
        console.error('Error creating new demande:', error);
        return;
      }

      if (demande) {
        setCurrentDemande(demande);
        setActiveView('nouvelle');
        navigate(`/assistant/demandes?view=nouvelle&new=${demande.id}`, { replace: true });
      }
    } catch (error) {
      console.error('Error in handleNewDemande:', error);
    }
  };

  // Function to edit an existing demande
  const handleEditDemande = async (demandeId: string) => {
    setActiveView('nouvelle');
    navigate(`/assistant/demandes?view=nouvelle&edit=${demandeId}`, { replace: true });
  };

  // Function to continue an existing draft demande
  const handleContinueDemande = async (demandeId: string) => {
    setActiveView('nouvelle');
    navigate(`/assistant/demandes?view=nouvelle&continue=${demandeId}`, { replace: true });
  };

  // Function to go back to list
  const handleBackToList = () => {
    setActiveView('liste');
    setCurrentDemande(null);
    navigate('/assistant/demandes', { replace: true });
  };

  // Function to handle demande changes from NouvelleDemande
  const handleDemandeChange = (demande: DemandeStep1 | null) => {
    setCurrentDemande(demande);
  };

  // Helper function to format forme juridique display
  const getFormeJuridiqueDisplay = (formeJuridique: string, structure?: string) => {
    const formeType = formeJuridique?.toLowerCase();
    const structureType = structure?.toLowerCase();

    if (formeType === 'sas') {
      return structureType === 'seul' ? 'SASAU' : 'SAS';
    } else if (formeType === 'sarl') {
      return structureType === 'seul' ? 'SARLAU' : 'SARL';
    }

    const formeMap: Record<string, string> = {
      'sa': 'SA',
      'sci': 'SCI',
      'succursale': 'Succursale'
    };
    
    return formeMap[formeType] || formeJuridique;
  };

  return (
    <AssistantDashboardLayout user={user} onLogout={onLogout}>
      <DemandeProvider userId={user.id!} allowAnyUser={true}>
        <div className="bg-white rounded-lg shadow-sm p-6">
          {activeView === 'liste' ? (
            <>
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h1 className="text-3xl font-bold text-gray-800 mb-2">Gestion des Demandes</h1>
                  <p className="text-gray-600">Consultez et gérez toutes les demandes d'entreprises</p>
                </div>
                <button
                  onClick={handleNewDemande}
                  className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500"
                >
                  <Plus className="w-5 h-5 mr-2" />
                  Nouvelle Demande
                </button>
              </div>
              <ListeDemandes 
                user={user} 
                onNewDemande={handleNewDemande} 
                onEditDemande={handleEditDemande} 
                onContinueDemande={handleContinueDemande} 
              />
            </>
          ) : (
            <>
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center space-x-4">
                  <h1 className="text-2xl font-bold text-gray-800">Nouvelle Demande</h1>
                  {currentDemande && currentDemande.forme_juridique && (
                    <div className="flex items-center space-x-3">
                      <div className="h-6 w-px bg-gray-300"></div>
                      <div className="flex items-center space-x-2">
                        <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800">
                          {getFormeJuridiqueDisplay(currentDemande.forme_juridique, currentDemande.structure)}
                        </span>
                        <span className="text-sm text-gray-500">ID: {currentDemande.id?.slice(-8) || 'N/A'}</span>
                      </div>
                    </div>
                  )}
                </div>
                <button
                  onClick={handleBackToList}
                  className="inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500"
                >
                  Retour à la liste
                </button>
              </div>
              <NouvelleDemande 
                user={user} 
                onBackToList={handleBackToList} 
                newDemandeId={new URLSearchParams(location.search).get('new')} 
                onDemandeChange={handleDemandeChange}
                allowAnyUser={true}
              />
            </>
          )}
        </div>
      </DemandeProvider>
    </AssistantDashboardLayout>
  );
};

export default Demandes;

