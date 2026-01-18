import React from 'react';
import { Link } from 'react-router-dom';
import { User } from '../../utils/userService';
import { 
  UserCircle, 
  Users, 
  FileText, 
  PenTool, 
  Settings,
  Edit3,
  MessageCircle, 
  LayoutDashboard,
  LogOut,
  FileEdit,
  CreditCard
} from 'lucide-react';

interface AdminDashboardLayoutProps {
  user: User;
  children: React.ReactNode;
  onLogout: () => void;
}

const AdminDashboardLayout: React.FC<AdminDashboardLayoutProps> = ({ user, children, onLogout }) => {
  const menuItems = [
    { icon: <LayoutDashboard size={20} />, label: 'Dashboard Principal', href: '/admin/dashboard', featured: true },
    { icon: <FileText size={20} />, label: 'Gestion Demandes', href: '/admin/demandes' },
    { icon: <PenTool size={20} />, label: 'Gestion Créations', href: '/admin/creations' },
    { icon: <CreditCard size={20} />, label: 'Gestion paiment', href: '/admin/paiement' },
    { icon: <MessageCircle size={20} />, label: 'Messagerie', href: '/admin/messagerie' },
    { icon: <Users size={20} />, label: 'Gestion Personnel', href: '/admin/personnel' },
    { icon: <UserCircle size={20} />, label: 'Profile', href: '/admin/profile' },
    { 
      icon: <Settings size={20} />, 
      label: 'Outils', 
      href: '/admin/tools',
      subItems: [
        { icon: <FileEdit size={18} />, label: 'Rédacteur', href: '/admin/tools/redacteur' }
      ]
    },
  ];

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <div className="w-64 bg-white shadow-lg">
        <div className="p-6 flex flex-col items-center border-b">
          <div className="w-24 h-24 rounded-full overflow-hidden bg-gray-200 mb-4">
            <UserCircle className="w-full h-full text-gray-400" />
          </div>
          <h2 className="text-lg font-semibold text-gray-800">Admin</h2>
          <p className="text-sm text-gray-500">{user.email}</p>
          <span className="mt-2 px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-medium">
            Administrateur
          </span>
        </div>
        
        <nav className="p-4">
          <ul className="space-y-2">
            {menuItems.map((item) => (
              <li key={item.label}>
                <Link
                    to={item.href}
                    className={`flex items-center space-x-3 px-4 py-3 text-gray-600 hover:bg-blue-50 hover:text-blue-600 rounded-lg transition-colors ${
                      item.featured 
                        ? 'bg-blue-100 text-blue-700 font-medium border-l-4 border-blue-500' 
                        : ''
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </Link>
                  {item.subItems && (
                    <ul className="ml-8 mt-1 space-y-1">
                      {item.subItems.map((subItem) => (
                        <li key={subItem.label}>
                          <Link
                            to={subItem.href}
                            className="flex items-center space-x-3 px-4 py-2 text-sm text-gray-600 hover:bg-blue-50 hover:text-blue-600 rounded-lg transition-colors"
                          >
                            {subItem.icon}
                            <span>{subItem.label}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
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

export default AdminDashboardLayout; 