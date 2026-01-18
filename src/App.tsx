import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import SubscriptionPage from './components/Auth/SubscriptionPage';
import LoginForm from './components/Auth/LoginForm';
import UserDashboard from './components/user/UserDashboard';
import AdminDashboard from './components/admin/AdminDashboard';
import AssistantDashboard from './components/assistant/AssistantDashboard';
import Profile from './components/assistant/Profile';
import Demandes from './components/assistant/Demandes';
import Création from './components/assistant/Création';
import UserDemandes from './components/user/demandes';
import MesCreations from './components/user/MesCreations';
import ProfilePage from './components/user/Profile/ProfilePage';
import { PaymentsPage } from './components/user/paiement';
import CreationManagement from './components/admin/creations/CreationManagement';
import RedacteurTabs from './components/admin/redacteur';
import ViewRedaction from './components/admin/redacteur/ViewRedaction';
import EditRedaction from './components/admin/redacteur/EditRedaction';
import Main from './components/admin/DemandesManagement/Main';
import MessageriesPage from './components/user/MessageriesPage';
import AdminMessagingPage from './components/admin/MessagingPage';
import PersonnelManagement from './components/admin/personnel';
import GestionPaiement from './components/admin/GestionPaiement';
import { PaymentSuccess, PaymentCancel } from './components/user/demandes/nouvelle-demande/steps/Payment';
import PaymentStatusDashboard from './components/user/demandes/PaymentStatusDashboard';
import EmailConfirmation from './components/Auth/EmailConfirmation';
import AuthCallback from './components/Auth/AuthCallback';
import PasswordReset from './components/Auth/PasswordReset';
import { User, userService } from './utils/userService';
import './styles/redaction.css';

const App: React.FC = () => {
  const [showLogin, setShowLogin] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Check for existing user session on app load
  useEffect(() => {
    const checkExistingSession = async () => {
      try {
        // Ensure admin user exists in both auth systems
        await userService.ensureAdminExists();
        
        const user = await userService.getCurrentUser();
        if (user) {
          setCurrentUser(user);
          setShowLogin(false);
        } else {
          // No user found, show subscription page
          setShowLogin(false);
        }
      } catch (error) {
        console.error('Error checking session:', error);
        setShowLogin(false);
      } finally {
        setIsLoading(false);
      }
    };

    checkExistingSession();
  }, []);

  const handleLoginSuccess = (user: User) => {
    setCurrentUser(user);
    setShowLogin(false);
  };

  const handleLogout = async () => {
    console.log('Logging out');
    try {
      await userService.logout();
    } catch (error) {
      console.error('Logout error:', error);
    }
    setCurrentUser(null);
    setShowLogin(false);
  };

  // Show loading spinner while checking session
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-white flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Chargement...</p>
        </div>
      </div>
    );
  }

  if (currentUser) {
    return (
      <Router>
        <Routes>
          {currentUser.role === 'admin' ? (
            <>
              <Route 
                path="/admin/dashboard" 
                element={<AdminDashboard user={currentUser} onLogout={handleLogout} />} 
              />
              <Route 
                path="/admin/creations" 
                element={<CreationManagement user={currentUser} onLogout={handleLogout} />} 
              />
              <Route 
                path="/admin/demandes" 
                element={<Main user={currentUser} />} 
              />
              <Route 
                path="/admin/tools/redacteur" 
                element={<RedacteurTabs user={currentUser} onLogout={handleLogout} />} 
              />
              <Route 
                path="/admin/tools/redacteur/view/:id" 
                element={<ViewRedaction user={currentUser} onLogout={handleLogout} />} 
              />
              <Route 
                path="/admin/tools/redacteur/edit/:id" 
                element={<EditRedaction user={currentUser} onLogout={handleLogout} />} 
              />
              <Route 
                path="/admin/messagerie" 
                element={<AdminMessagingPage user={currentUser} onLogout={handleLogout} />} 
              />
              <Route 
                path="/admin/personnel" 
                element={<PersonnelManagement user={currentUser} onLogout={handleLogout} />} 
              />
              <Route 
                path="/admin/paiement" 
                element={<GestionPaiement user={currentUser} onLogout={handleLogout} />} 
              />
              <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
            </>
          ) : currentUser.role === 'Assistant' ? (
            <>
              <Route 
                path="/assistant/profile" 
                element={<Profile user={currentUser} onLogout={handleLogout} />} 
              />
              <Route 
                path="/assistant/dashboard" 
                element={<AssistantDashboard user={currentUser} onLogout={handleLogout} />} 
              />
              <Route 
                path="/assistant/demandes" 
                element={<Demandes user={currentUser} onLogout={handleLogout} />} 
              />
              <Route 
                path="/assistant/creation" 
                element={<Création user={currentUser} onLogout={handleLogout} />} 
              />
              <Route path="*" element={<Navigate to="/assistant/dashboard" replace />} />
            </>
          ) : (
            <>
              <Route 
                path="/dashboard" 
                element={<UserDashboard user={currentUser} onLogout={handleLogout} />} 
              />
              <Route 
                path="/dashboard/profile" 
                element={<ProfilePage user={currentUser} onLogout={handleLogout} />} 
              />
              <Route 
                path="/dashboard/demandes" 
                element={<UserDemandes user={currentUser} onLogout={handleLogout} />} 
              />
              <Route 
                path="/dashboard/creations" 
                element={<MesCreations user={currentUser} onLogout={handleLogout} />} 
              />
              <Route 
                path="/dashboard/messages" 
                element={<MessageriesPage user={currentUser} onLogout={handleLogout} />} 
              />
              <Route 
                path="/dashboard/payments" 
                element={<PaymentsPage user={currentUser} onLogout={handleLogout} />} 
              />
              {/* Payment Routes */}
              <Route 
                path="/payment/success" 
                element={<PaymentSuccess />} 
              />
              <Route 
                path="/payment/cancel" 
                element={<PaymentCancel />} 
              />
              <Route 
                path="/payment/status/:demandeId" 
                element={<PaymentStatusDashboard />} 
              />
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </>
          )}
        </Routes>
      </Router>
    );
  }
  
  // Auth pages and main app routing
  return (
    <Router>
      <Routes>
        {/* Auth callback routes - must be accessible without login */}
        <Route 
          path="/auth/callback" 
          element={<AuthCallback onLoginSuccess={handleLoginSuccess} />} 
        />
        <Route 
          path="/email-confirmed" 
          element={<EmailConfirmation />} 
        />
        <Route 
          path="/reset-password" 
          element={<PasswordReset />} 
        />
        
        {/* Main app routes */}
        <Route path="/*" element={
          <div className="min-h-screen">
            {showLogin ? (
              <div 
                className="min-h-screen relative overflow-hidden"
                style={{
                  backgroundImage: 'url(/images/Image1.svg)',
                  backgroundSize: '30%',
                  backgroundPosition: 'center',
                  backgroundRepeat: 'repeat'
                }}
              >
                <div className="relative z-10 min-h-screen flex flex-col items-center justify-center p-4">
                  <div className="w-full max-w-md mx-auto">
                    <div className="text-center mb-8">
                      <div className="flex flex-col items-center justify-center mb-4">
                        {/* Logo */}
                        <img 
                          src="/images/logo-02.png" 
                          alt="Wintime Logo" 
                          className="w-24 h-24 mb-3"
                        />
                      </div>
                      <h2 className="text-3xl font-bold text-gray-800 mb-2">Connexion</h2>
                      <p className="text-gray-600">Connectez-vous pour accéder à votre compte</p>
                    </div>
                    <LoginForm 
                      onBackToSignup={() => setShowLogin(false)}
                      onLoginSuccess={handleLoginSuccess}
                    />
                  </div>
                </div>
              </div>
            ) : (
              <SubscriptionPage onShowLogin={() => setShowLogin(true)} />
            )}
          </div>
        } />
      </Routes>
    </Router>
  );
};

export default App;