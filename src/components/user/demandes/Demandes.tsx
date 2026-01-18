import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import DashboardLayout from '../DashboardLayout';
import { User } from '../../../utils/userService';
import NouvelleDemande from './nouvelle-demande';
import ListeDemandes from './ListeDemandes';
import { getUserDemandes, DemandeStep1, createNewDemande, getDemandeById } from '../../../services/demandeService';
import { DemandeProvider } from '../../../contexts/DemandeContext';
import FD_DemandeTypeModal from './nouvelle-demande/FastDemande/FD_DemandeTypeModal';
import FD_FastDemande from './nouvelle-demande/FastDemande/FD_FastDemande';

interface DemandesProps {
  user: User;
  onLogout: () => void;
}

const Demandes: React.FC<DemandesProps> = ({ user, onLogout }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [activeView, setActiveView] = useState<'liste' | 'nouvelle' | 'fast'>('liste');
  const [currentDemande, setCurrentDemande] = useState<DemandeStep1 | null>(null);
  const [showTypeModal, setShowTypeModal] = useState(false);
  const [pendingNewDemande, setPendingNewDemande] = useState<boolean>(false);

  // Check for ?view= query parameter to set initial view
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const view = params.get('view');
    if (view === 'nouvelle') {
      setActiveView('nouvelle');
    } else if (view === 'fast') {
      setActiveView('fast');
    } else {
      setActiveView('liste');
    }
  }, [location]);

  // Load current demande when in nouvelle view
  useEffect(() => {
    const loadCurrentDemande = async () => {
      if (activeView === 'nouvelle' && user.id) {
        try {
          const params = new URLSearchParams(location.search);
          const continueDemandeId = params.get('continue');
          const editDemandeId = params.get('edit');
          
          if (continueDemandeId || editDemandeId) {
            // If specific demande ID is provided, load that specific demande
            const { demandes } = await getUserDemandes(user.id);
            const targetDemande = demandes.find(d => d.id === (continueDemandeId || editDemandeId));
            setCurrentDemande(targetDemande || null);
          } else {
            // For a truly new demande, don't load any existing demande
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
  }, [activeView, location.search, user.id]);

  // Update URL when view changes
  const handleViewChange = (view: 'liste' | 'nouvelle') => {
    setActiveView(view);
    navigate(`/dashboard/demandes?view=${view}`, { replace: true });
  };

  // Function to start a new demande - show modal first
  const handleNewDemande = () => {
    console.log('🟡 [Demandes.tsx] handleNewDemande called - showing type selection modal');
    // Ensure we're in liste view when showing modal
    setActiveView('liste');
    // Clear any URL parameters that might interfere
    navigate('/dashboard/demandes', { replace: true });
    // Set modal state after navigation
    setShowTypeModal(true);
    setPendingNewDemande(true);
  };

  // Function to handle standard demande selection
  const handleSelectStandard = async () => {
    setShowTypeModal(false);
    try {
      if (!user.id) {
        console.error('User ID not available');
        return;
      }

      // Create a new demande record in the database
      const { demande, error } = await createNewDemande(user.id);
      
      if (error) {
        console.error('Error creating new demande:', error);
        return;
      }

      if (demande) {
        setCurrentDemande(demande);
        setActiveView('nouvelle');
        navigate(`/dashboard/demandes?view=nouvelle&new=${demande.id}`, { replace: true });
      }
    } catch (error) {
      console.error('Error in handleSelectStandard:', error);
    } finally {
      setPendingNewDemande(false);
    }
  };

  // Function to handle fast demande selection
  const handleSelectFast = () => {
    setShowTypeModal(false);
    setPendingNewDemande(false);
    // Don't create demande here - let FD_FastDemande handle it
    // This prevents duplicate creation
    setActiveView('fast');
    navigate(`/dashboard/demandes?view=fast`, { replace: true });
  };

  // Function to close modal
  const handleCloseModal = () => {
    setShowTypeModal(false);
    setPendingNewDemande(false);
  };

  // Function to edit an existing demande
  const handleEditDemande = async (demandeId: string) => {
    console.log('🟢 [Demandes.tsx] handleEditDemande called with ID:', demandeId);
    
    // Check demande type to route correctly
    try {
      const { demande, error } = await getDemandeById(demandeId);
      if (!error && demande) {
        const demandeType = demande.demande_type || 'standard';
        if (demandeType === 'fast') {
          console.log('🟢 [Demandes.tsx] Fast demande detected, routing to fast view');
          setActiveView('fast');
          navigate(`/dashboard/demandes?view=fast&edit=${demandeId}`, { replace: true });
        } else {
          console.log('🟢 [Demandes.tsx] Standard demande, routing to nouvelle view');
          setActiveView('nouvelle');
          navigate(`/dashboard/demandes?view=nouvelle&edit=${demandeId}`, { replace: true });
        }
      } else {
        // Fallback to standard if error
        setActiveView('nouvelle');
        navigate(`/dashboard/demandes?view=nouvelle&edit=${demandeId}`, { replace: true });
      }
    } catch (error) {
      console.error('Error checking demande type:', error);
      // Fallback to standard
      setActiveView('nouvelle');
      navigate(`/dashboard/demandes?view=nouvelle&edit=${demandeId}`, { replace: true });
    }
  };

  // Function to continue an existing draft demande
  const handleContinueDemande = async (demandeId: string) => {
    console.log('🔵 [Demandes.tsx] handleContinueDemande called with ID:', demandeId);
    
    // Check demande type to route correctly
    try {
      const { demande, error } = await getDemandeById(demandeId);
      if (!error && demande) {
        const demandeType = demande.demande_type || 'standard';
        if (demandeType === 'fast') {
          console.log('🔵 [Demandes.tsx] Fast demande detected, routing to fast view');
          setActiveView('fast');
          navigate(`/dashboard/demandes?view=fast&continue=${demandeId}`, { replace: true });
        } else {
          console.log('🔵 [Demandes.tsx] Standard demande, routing to nouvelle view');
          setActiveView('nouvelle');
          navigate(`/dashboard/demandes?view=nouvelle&continue=${demandeId}`, { replace: true });
        }
      } else {
        // Fallback to standard if error
        setActiveView('nouvelle');
        navigate(`/dashboard/demandes?view=nouvelle&continue=${demandeId}`, { replace: true });
      }
    } catch (error) {
      console.error('Error checking demande type:', error);
      // Fallback to standard
      setActiveView('nouvelle');
      navigate(`/dashboard/demandes?view=nouvelle&continue=${demandeId}`, { replace: true });
    }
  };

  // Function to go back to list
  const handleBackToList = () => {
    setActiveView('liste');
    setCurrentDemande(null);
    setShowTypeModal(false);
    navigate('/dashboard/demandes', { replace: true });
  };

  // Function to handle fast demande completion
  const handleFastDemandeComplete = () => {
    handleBackToList();
  };

  // Function to handle demande changes from NouvelleDemande
  const handleDemandeChange = (demande: DemandeStep1 | null) => {
    setCurrentDemande(demande);
  };

  // Helper function to format forme juridique display
  const getFormeJuridiqueDisplay = (formeJuridique: string, structure?: string) => {
    const formeType = formeJuridique?.toLowerCase();
    const structureType = structure?.toLowerCase();

    // Handle SAS and SARL with structure differentiation
    if (formeType === 'sas') {
      return structureType === 'seul' ? 'SASAU' : 'SAS';
    } else if (formeType === 'sarl') {
      return structureType === 'seul' ? 'SARLAU' : 'SARL';
    }

    // Handle other forms
    const formeMap: Record<string, string> = {
      'sa': 'SA',
      'sci': 'SCI',
      'succursale': 'Succursale'
    };
    
    return formeMap[formeType] || formeJuridique;
  };

  return (
    <DashboardLayout user={user} onLogout={onLogout}>
      <DemandeProvider userId={user.id!}>
        <div className="bg-white rounded-lg shadow-sm p-6">
          {/* Demande Type Selection Modal - Always rendered, controlled by isOpen */}
          <FD_DemandeTypeModal
            isOpen={showTypeModal}
            onClose={handleCloseModal}
            onSelectStandard={handleSelectStandard}
            onSelectFast={handleSelectFast}
          />

          {activeView === 'liste' ? (
            <>
              <div className="flex items-center justify-between mb-6">
                <h1 className="text-2xl font-bold text-gray-800">Mes Demandes</h1>
                <button
                  onClick={handleNewDemande}
                  className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                >
                  Nouvelle Demande
                </button>
              </div>
              <ListeDemandes user={user} onNewDemande={handleNewDemande} onEditDemande={handleEditDemande} onContinueDemande={handleContinueDemande} />
            </>
          ) : activeView === 'fast' ? (
            <>
              <FD_FastDemande
                user={user}
                onBackToList={handleBackToList}
                demandeId={
                  new URLSearchParams(location.search).get('new') ||
                  new URLSearchParams(location.search).get('edit') ||
                  new URLSearchParams(location.search).get('continue')
                }
                onComplete={handleFastDemandeComplete}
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
                        <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800">
                          {getFormeJuridiqueDisplay(currentDemande.forme_juridique, currentDemande.structure)}
                        </span>
                        <span className="text-sm text-gray-500">ID: {currentDemande.id?.slice(-8) || 'N/A'}</span>
                      </div>
                    </div>
                  )}
                </div>
                <button
                  onClick={handleBackToList}
                  className="inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                >
                  Retour à la liste
                </button>
              </div>
              <NouvelleDemande 
                user={user} 
                onBackToList={handleBackToList} 
                newDemandeId={new URLSearchParams(location.search).get('new')} 
                onDemandeChange={handleDemandeChange}
              />
            </>
          )}
        </div>
      </DemandeProvider>
    </DashboardLayout>
  );
};

export default Demandes; 