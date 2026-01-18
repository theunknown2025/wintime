import React from 'react';
import { Link } from 'react-router-dom';
import { User } from '../../utils/userService';
import { 
  UserCircle, 
  FileText, 
  PenTool,
  LayoutDashboard,
  LogOut
} from 'lucide-react';

interface AssistantDashboardLayoutProps {
  user: User;
  children: React.ReactNode;
  onLogout: () => void;
}

const AssistantDashboardLayout: React.FC<AssistantDashboardLayoutProps> = ({ user, children, onLogout }) => {
  const menuItems = [
    { icon: <UserCircle size={20} />, label: 'Profile', href: '/assistant/profile', featured: false },
    { icon: <LayoutDashboard size={20} />, label: 'Dashboard', href: '/assistant/dashboard', featured: true },
    { icon: <FileText size={20} />, label: 'Demandes', href: '/assistant/demandes' },
    { icon: <PenTool size={20} />, label: 'Création', href: '/assistant/creation' },
  ];

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <div className="w-64 bg-white shadow-lg">
        <div className="p-6 flex flex-col items-center border-b">
          <div className="w-24 h-24 rounded-full overflow-hidden bg-gray-200 mb-4">
            <UserCircle className="w-full h-full text-gray-400" />
          </div>
          <h2 className="text-lg font-semibold text-gray-800">Assistant</h2>
          <p className="text-sm text-gray-500">{user.email}</p>
          <span className="mt-2 px-3 py-1 bg-green-100 text-green-700 rounded-full text-xs font-medium">
            Assistant
          </span>
        </div>
        
        <nav className="p-4">
          <ul className="space-y-2">
            {menuItems.map((item) => (
              <li key={item.label}>
                <Link
                  to={item.href}
                  className={`flex items-center space-x-3 px-4 py-3 text-gray-600 hover:bg-green-50 hover:text-green-600 rounded-lg transition-colors ${
                    item.featured 
                      ? 'bg-green-100 text-green-700 font-medium border-l-4 border-green-500' 
                      : ''
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </Link>
              </li>
            ))}
            
            {/* Separator */}
            <li className="pt-4">
              <hr className="border-gray-200" />
            </li>
            
            <li>
              <button
                onClick={onLogout}
                className="w-full flex items-center space-x-3 px-4 py-3 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
              >
                <LogOut size={20} />
                <span>Déconnexion</span>
              </button>
            </li>
          </ul>
        </nav>
      </div>

      {/* Main Content */}
      <div className="flex-1 p-8">
        {children}
      </div>
    </div>
  );
};

export default AssistantDashboardLayout;

