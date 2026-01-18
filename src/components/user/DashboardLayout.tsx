import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { User } from '../../utils/userService';
import { 
  UserCircle, 
  FileText, 
  PenTool, 
  MessageCircle, 
  LogOut,
  Upload,
  Bell,
  Settings,
  ChevronDown,
  User as UserIcon,
  Mail,
  CreditCard
} from 'lucide-react';
import { supabase } from '../../utils/supabaseClient';

interface DashboardLayoutProps {
  user: User;
  children: React.ReactNode;
  onLogout: () => void;
}

const DashboardLayout: React.FC<DashboardLayoutProps> = ({ user, children, onLogout }) => {
  const [profileImage, setProfileImage] = useState<string | null>(null);
  const [creationProgress, setCreationProgress] = useState<number>(0);
  const [showUserMenu, setShowUserMenu] = useState<boolean>(false);
  const [showNotifications, setShowNotifications] = useState<boolean>(false);
  const location = useLocation();

  // Fetch creation progress when component mounts
  useEffect(() => {
    const fetchCreationProgress = async () => {
      try {
        // Get the user's creation progress from demandes table
        const { data, error } = await supabase
          .from('demandes')
          .select('*')
          .eq('user_id', user.id)
          .single();
          
        if (error) {
          console.error('Error fetching creation progress:', error);
          return;
        }
        
        if (data) {
          // Calculate progress based on completed steps
          let completedSteps = 0;
          let totalSteps = 5; // Adjust based on your total steps
          
          if (data.denomination_completed) completedSteps++;
          if (data.documents_juridique_completed) completedSteps++;
          if (data.capital_completed) completedSteps++;
          if (data.fiscalite_completed) completedSteps++;
          if (data.finalisation_completed) completedSteps++;
          
          const progress = Math.round((completedSteps / totalSteps) * 100);
          setCreationProgress(progress);
        }
      } catch (err) {
        console.error('Failed to fetch creation progress:', err);
      }
    };
    
    fetchCreationProgress();
  }, [user.id]);

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setProfileImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const menuItems = [
    { icon: <UserCircle size={20} />, label: 'Profile', href: '/dashboard/profile' },
    { icon: <FileText size={20} />, label: 'Mes Demandes', href: '/dashboard/demandes' },
    { 
      icon: <PenTool size={20} />, 
      label: 'Mes créations', 
      href: '/dashboard/creations',
      progress: creationProgress
    },
    { icon: <CreditCard size={20} />, label: 'Paiement', href: '/dashboard/payments' },
    { icon: <MessageCircle size={20} />, label: 'Messageries', href: '/dashboard/messages' },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top Header */}
      <header className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-50">
        <div className="flex items-center justify-between px-6 py-4">
          {/* Logo Section - Left */}
          <div className="flex items-center">
            {/* Wintime Logo */}
            <div className="w-50 h-16 flex items-center justify-center">
              <img 
                src="https://wintime.ma/wp-content/uploads/2023/03/wintime-logo.svg" 
                alt="Wintime Logo" 
                className="w-full h-full object-contain"
              />
            </div>
          </div>

          {/* User Info & Options - Right */}
          <div className="flex items-center space-x-4">
            {/* Notifications */}
            <div className="relative">
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors relative"
              >
                <Bell size={20} />
                {/* Notification badge */}
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                  3
                </span>
              </button>
              
              {/* Notifications Dropdown */}
              {showNotifications && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-lg shadow-lg border border-gray-200 z-50">
                  <div className="p-4 border-b border-gray-200">
                    <h3 className="text-lg font-semibold text-gray-900">Notifications</h3>
                  </div>
                  <div className="max-h-64 overflow-y-auto">
                    <div className="p-3 hover:bg-gray-50 border-b border-gray-100">
                      <p className="text-sm font-medium text-gray-900">Nouvelle étape disponible</p>
                      <p className="text-xs text-gray-500">Votre demande est prête pour la prochaine étape</p>
                      <p className="text-xs text-gray-400 mt-1">Il y a 2 heures</p>
                    </div>
                    <div className="p-3 hover:bg-gray-50 border-b border-gray-100">
                      <p className="text-sm font-medium text-gray-900">Document approuvé</p>
                      <p className="text-xs text-gray-500">Vos statuts ont été validés</p>
                      <p className="text-xs text-gray-400 mt-1">Hier</p>
                    </div>
                    <div className="p-3 hover:bg-gray-50">
                      <p className="text-sm font-medium text-gray-900">Rappel de paiement</p>
                      <p className="text-xs text-gray-500">N'oubliez pas de finaliser votre paiement</p>
                      <p className="text-xs text-gray-400 mt-1">Il y a 3 jours</p>
                    </div>
                  </div>
                  <div className="p-3 border-t border-gray-200 text-center">
                    <button className="text-sm text-blue-600 hover:text-blue-700 font-medium">
                      Voir toutes les notifications
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Settings/Options */}
            <button className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors">
              <Settings size={20} />
            </button>

            {/* User Menu */}
            <div className="relative">
              <button
                onClick={() => setShowUserMenu(!showUserMenu)}
                className="flex items-center space-x-3 p-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 rounded-full overflow-hidden bg-gray-200">
                    {profileImage ? (
                      <img 
                        src={profileImage} 
                        alt="Profile" 
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <UserCircle className="w-full h-full text-gray-400" />
                    )}
                  </div>
                  <div className="hidden md:block text-left">
                    <p className="text-sm font-medium text-gray-900">{user.firstName} {user.lastName}</p>
                    <p className="text-xs text-gray-500">{user.email}</p>
                  </div>
                  <ChevronDown size={16} className={`transition-transform ${showUserMenu ? 'rotate-180' : ''}`} />
                </div>
              </button>

              {/* User Dropdown Menu */}
              {showUserMenu && (
                <div className="absolute right-0 mt-2 w-64 bg-white rounded-lg shadow-lg border border-gray-200 z-50">
                  <div className="p-4 border-b border-gray-200">
                    <div className="flex items-center space-x-3">
                      <div className="relative group">
                        <div className="w-12 h-12 rounded-full overflow-hidden bg-gray-200">
                          {profileImage ? (
                            <img 
                              src={profileImage} 
                              alt="Profile" 
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <UserCircle className="w-full h-full text-gray-400" />
                          )}
                        </div>
                        <label className="absolute bottom-0 right-0 bg-blue-600 rounded-full p-1 cursor-pointer group-hover:bg-blue-700 transition-colors">
                          <Upload size={10} className="text-white" />
                          <input
                            type="file"
                            className="hidden"
                            accept="image/*"
                            onChange={handleImageUpload}
                          />
                        </label>
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">{user.firstName} {user.lastName}</p>
                        <p className="text-sm text-gray-500">{user.email}</p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="p-2">
                    <Link
                      to="/dashboard/profile"
                      className="flex items-center space-x-3 px-3 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                      onClick={() => setShowUserMenu(false)}
                    >
                      <UserIcon size={16} />
                      <span className="text-sm">Mon Profil</span>
                    </Link>
                    <button
                      className="w-full flex items-center space-x-3 px-3 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                    >
                      <Mail size={16} />
                      <span className="text-sm">Mes Messages</span>
                    </button>
                    <button
                      className="w-full flex items-center space-x-3 px-3 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                    >
                      <Settings size={16} />
                      <span className="text-sm">Paramètres</span>
                    </button>
                  </div>
                  
                  <div className="border-t border-gray-200 p-2">
                    <button
                      onClick={onLogout}
                      className="w-full flex items-center space-x-3 px-3 py-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    >
                      <LogOut size={16} />
                      <span className="text-sm">Déconnexion</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <div className="flex">
        {/* Sidebar */}
        <div className="w-64 bg-white shadow-lg min-h-screen">
          <nav className="p-4">
            <ul className="space-y-2">
              {menuItems.map((item) => (
                <li key={item.label}>
                  <Link
                    to={item.href}
                    className={`flex items-center space-x-3 px-4 py-3 text-gray-600 hover:bg-blue-50 hover:text-blue-600 rounded-lg transition-colors ${
                      location.pathname === item.href ? 'bg-blue-50 text-blue-600' : ''
                    }`}
                  >
                    {item.icon}
                    <div className="flex-1">
                      <span>{item.label}</span>
                      {item.progress !== undefined && (
                        <div className="mt-1">
                          <div className="h-1.5 w-full bg-gray-200 rounded-full overflow-hidden">
                            <div 
                              className="h-full bg-blue-600 rounded-full" 
                              style={{ width: `${item.progress}%` }}
                            ></div>
                          </div>
                          <span className="text-xs text-gray-500 mt-1">{item.progress}% complété</span>
                        </div>
                      )}
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        {/* Main Content */}
        <div className="flex-1 p-8">
          {children}
        </div>
      </div>

      {/* Click outside to close dropdowns */}
      {(showUserMenu || showNotifications) && (
        <div 
          className="fixed inset-0 z-40" 
          onClick={() => {
            setShowUserMenu(false);
            setShowNotifications(false);
          }}
        />
      )}
    </div>
  );
};

export default DashboardLayout; 