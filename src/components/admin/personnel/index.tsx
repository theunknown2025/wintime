import React, { useState, useEffect } from 'react';
import { Plus, Search, Filter, Users, UserPlus, Edit, Trash2 } from 'lucide-react';
import { supabase } from '../../../lib/supabaseClient';
import AdminDashboardLayout from '../DashboardLayout';
import SavePersonnel from './SavePersonnel';
import DisplayPersonnel from './DisplayPersonnel';
import EditPersonnel from './EditPersonnel';
import FetchPersonnel from './FetchPersonnel';

interface Personnel {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  address: string;
  role: 'admin' | 'user' | 'Assistant';
  created_at: string;
}

interface PersonnelManagementProps {
  user: any;
  onLogout: () => void;
}

const PersonnelManagement: React.FC<PersonnelManagementProps> = ({ user, onLogout }) => {
  const [personnel, setPersonnel] = useState<Personnel[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingPersonnel, setEditingPersonnel] = useState<Personnel | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterRole, setFilterRole] = useState<'all' | 'admin' | 'user' | 'Assistant'>('all');
  const [sortBy, setSortBy] = useState<'name' | 'email' | 'role' | 'date'>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  const fetchPersonnel = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setPersonnel(data || []);
    } catch (error) {
      console.error('Error fetching personnel:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPersonnel();
  }, []);

  const handleAddPersonnel = async (personnelData: Personnel) => {
    try {
      // User is already saved in the database by SavePersonnel component
      // Just update the UI with the returned data
      setPersonnel([personnelData, ...personnel]);
      setShowAddForm(false);
    } catch (error) {
      console.error('Error adding personnel:', error);
    }
  };

  const handleEditPersonnel = async (id: string, personnelData: Partial<Personnel>) => {
    try {
      const { data, error } = await supabase
        .from('users')
        .update(personnelData)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      
      setPersonnel(personnel.map(p => p.id === id ? data as Personnel : p));
      setEditingPersonnel(null);
    } catch (error) {
      console.error('Error updating personnel:', error);
    }
  };

  const handleDeletePersonnel = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce personnel ?')) return;
    
    try {
      const { error } = await supabase
        .from('users')
        .delete()
        .eq('id', id);

      if (error) throw error;
      
      setPersonnel(personnel.filter(p => p.id !== id));
    } catch (error) {
      console.error('Error deleting personnel:', error);
    }
  };

  const filteredPersonnel = personnel
    .filter(person => {
      const matchesSearch = 
        person.first_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        person.last_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        person.email.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesFilter = filterRole === 'all' || person.role === filterRole;
      
      return matchesSearch && matchesFilter;
    })
    .sort((a, b) => {
      let aValue: string | Date;
      let bValue: string | Date;
      
      switch (sortBy) {
        case 'name':
          aValue = `${a.first_name} ${a.last_name}`.toLowerCase();
          bValue = `${b.first_name} ${b.last_name}`.toLowerCase();
          break;
        case 'email':
          aValue = a.email.toLowerCase();
          bValue = b.email.toLowerCase();
          break;
        case 'role':
          aValue = a.role;
          bValue = b.role;
          break;
        case 'date':
        default:
          aValue = new Date(a.created_at);
          bValue = new Date(b.created_at);
          break;
      }
      
      if (sortOrder === 'asc') {
        return aValue < bValue ? -1 : aValue > bValue ? 1 : 0;
      } else {
        return aValue > bValue ? -1 : aValue < bValue ? 1 : 0;
      }
    });

  return (
    <AdminDashboardLayout user={user} onLogout={onLogout}>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Gestion du Personnel</h1>
            <p className="text-gray-600">Gérez les utilisateurs et administrateurs de la plateforme</p>
          </div>
          <button
            onClick={() => setShowAddForm(true)}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center space-x-2 transition-colors"
          >
            <UserPlus size={20} />
            <span>Ajouter Personnel</span>
          </button>
        </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-lg shadow">
          <div className="flex items-center">
            <Users className="text-blue-600" size={24} />
            <div className="ml-3">
              <p className="text-sm text-gray-600">Total Personnel</p>
              <p className="text-2xl font-bold">{personnel.length}</p>
            </div>
          </div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow">
          <div className="flex items-center">
            <UserPlus className="text-green-600" size={24} />
            <div className="ml-3">
              <p className="text-sm text-gray-600">Administrateurs</p>
              <p className="text-2xl font-bold">{personnel.filter(p => p.role === 'admin').length}</p>
            </div>
          </div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow">
          <div className="flex items-center">
            <Users className="text-orange-600" size={24} />
            <div className="ml-3">
              <p className="text-sm text-gray-600">Utilisateurs</p>
              <p className="text-2xl font-bold">{personnel.filter(p => p.role === 'user').length}</p>
            </div>
          </div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow">
          <div className="flex items-center">
            <Users className="text-purple-600" size={24} />
            <div className="ml-3">
              <p className="text-sm text-gray-600">Assistants</p>
              <p className="text-2xl font-bold">{personnel.filter(p => p.role === 'Assistant').length}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-6 rounded-lg shadow">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-medium text-gray-900">Filtres et Recherche</h3>
          <div className="flex items-center space-x-2">
            <span className="text-sm text-gray-500">
              {filteredPersonnel.length} résultat{filteredPersonnel.length !== 1 ? 's' : ''}
            </span>
          </div>
        </div>
        
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
          {/* Search */}
          <div className="lg:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Recherche
            </label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
              <input
                type="text"
                placeholder="Rechercher par nom, prénom ou email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
          
          {/* Role Filter */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Filtrer par rôle
            </label>
            <select
              value={filterRole}
              onChange={(e) => setFilterRole(e.target.value as 'all' | 'admin' | 'user' | 'Assistant')}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">Tous les rôles</option>
              <option value="admin">Administrateurs</option>
              <option value="user">Utilisateurs</option>
              <option value="Assistant">Assistants</option>
            </select>
          </div>
          
          {/* Sort Options */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Trier par
            </label>
            <div className="flex space-x-2">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'name' | 'email' | 'role' | 'date')}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
              >
                <option value="date">Date d'ajout</option>
                <option value="name">Nom</option>
                <option value="email">Email</option>
                <option value="role">Rôle</option>
              </select>
              <button
                onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
                className="px-3 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                title={sortOrder === 'asc' ? 'Ordre croissant' : 'Ordre décroissant'}
              >
                {sortOrder === 'asc' ? '↑' : '↓'}
              </button>
            </div>
          </div>
        </div>
        
        {/* Active Filters Display */}
        {(searchTerm || filterRole !== 'all' || sortBy !== 'date' || sortOrder !== 'desc') && (
          <div className="mt-4 flex flex-wrap gap-2">
            {searchTerm && (
              <span className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-blue-100 text-blue-800">
                Recherche: "{searchTerm}"
                <button
                  onClick={() => setSearchTerm('')}
                  className="ml-2 text-blue-600 hover:text-blue-800"
                >
                  ×
                </button>
              </span>
            )}
            {filterRole !== 'all' && (
              <span className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-green-100 text-green-800">
                Rôle: {filterRole === 'admin' ? 'Administrateurs' : filterRole === 'user' ? 'Utilisateurs' : 'Assistants'}
                <button
                  onClick={() => setFilterRole('all')}
                  className="ml-2 text-green-600 hover:text-green-800"
                >
                  ×
                </button>
              </span>
            )}
            {(sortBy !== 'date' || sortOrder !== 'desc') && (
              <span className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-purple-100 text-purple-800">
                Tri: {sortBy === 'name' ? 'Nom' : sortBy === 'email' ? 'Email' : sortBy === 'role' ? 'Rôle' : 'Date'} ({sortOrder === 'asc' ? 'A→Z' : 'Z→A'})
                <button
                  onClick={() => {
                    setSortBy('date');
                    setSortOrder('desc');
                  }}
                  className="ml-2 text-purple-600 hover:text-purple-800"
                >
                  ×
                </button>
              </span>
            )}
            {(searchTerm || filterRole !== 'all' || sortBy !== 'date' || sortOrder !== 'desc') && (
              <button
                onClick={() => {
                  setSearchTerm('');
                  setFilterRole('all');
                  setSortBy('date');
                  setSortOrder('desc');
                }}
                className="text-sm text-gray-500 hover:text-gray-700 underline"
              >
                Effacer tous les filtres
              </button>
            )}
          </div>
        )}
      </div>

      {/* Personnel List */}
      {loading ? (
        <div className="bg-white p-8 rounded-lg shadow text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Chargement du personnel...</p>
        </div>
      ) : (
        <DisplayPersonnel
          personnel={filteredPersonnel}
          onEdit={setEditingPersonnel}
          onDelete={handleDeletePersonnel}
        />
      )}

      {/* Add Personnel Modal */}
      {showAddForm && (
        <SavePersonnel
          onSave={handleAddPersonnel}
          onCancel={() => setShowAddForm(false)}
        />
      )}

      {/* Edit Personnel Modal */}
      {editingPersonnel && (
        <EditPersonnel
          personnel={editingPersonnel}
          onSave={(data) => handleEditPersonnel(editingPersonnel.id, data)}
          onCancel={() => setEditingPersonnel(null)}
        />
      )}
      </div>
    </AdminDashboardLayout>
  );
};

export default PersonnelManagement; 